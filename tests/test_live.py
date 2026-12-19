import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace as NS
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from storage import Store
from intelligence import normalize_feed,catalog,brief,generate_brief
from cluster import inspect_cluster
import main

BODY={"catalogVersion":"2026.1","dateReleased":"2026-01-03","vulnerabilities":[
 {"cveID":"CVE-2025-12345","vendorProject":"Demo Vendor","product":"Example","dateAdded":"2026-01-03","dueDate":"2026-02-01","knownRansomwareCampaignUse":"Unknown","shortDescription":"ignored raw field", "requiredAction":"ignored by model"},
 {"cveID":"invalid","vendorProject":"invalid","dateAdded":"2026-01-02"}]}
def sample():return normalize_feed(BODY,"test://catalog")

class LiveTests(unittest.TestCase):
 def setUp(self):
    self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
    self.store=Store(url="",path=self.tmp.name+"/test.db")
 def test_catalog_allowlist(self):
    x=sample();self.assertEqual(x["catalog_count"],1);self.assertEqual(x["records"][0]["cve"],"CVE-2025-12345");self.assertNotIn("shortDescription",x["records"][0]);self.assertEqual(len(x["digest"]),64)
 def test_cache_and_stale_real_data(self):
    self.assertEqual(catalog(self.store,fetch=sample)["status"],"live")
    self.assertEqual(catalog(self.store,fetch=lambda:None)["status"],"cached")
    def fail():raise RuntimeError("offline")
    self.assertEqual(catalog(self.store,fetch=fail,force=True)["status"],"stale")
 def test_no_fake_catalog(self):
    with self.assertRaises(RuntimeError):catalog(self.store,fetch=lambda:(_ for _ in ()).throw(RuntimeError("offline")))
 def test_persistence_restart(self):
    main.workspace_op(lambda w:w.analyze("CASE-1042"),store=self.store)
    new=Store(url="",path=self.store.path)
    x=main.workspace_op(store=new)
    self.assertEqual(x["cases"][0]["status"],"Awaiting review");self.assertTrue(x["audit_valid"])
 def test_concurrent_quota(self):
    with ThreadPoolExecutor(max_workers=10) as ex: results=list(ex.map(lambda _:self.store.reserve("trial",3),range(12)))
    self.assertEqual(sum(r is not None for r in results),3)
 def test_model_request_and_evidence_validation(self):
    def send(request):
        import json
        body=json.loads(request.content)
        self.assertNotIn("ignored raw field",str(body));self.assertNotIn("tools",body);self.assertEqual(body["model"],"test/model")
        return httpx.Response(200,json={"id":"gen-test","model":"test/model","usage":{"total_tokens":25},"choices":[{"message":{"content":json.dumps({"summary":"Review applicability and vendor updates.","priorities":["Verify asset inventory."],"citations":["CVE-2025-12345"],"limitations":"No affected inventory has been established."})}}]})
    with patch.dict(os.environ,{"SEC_LLM_PROVIDER":"gateway","SEC_LLM_MODEL":"test/model","AI_GATEWAY_API_KEY":"test"}):
        with httpx.Client(transport=httpx.MockTransport(send)) as c:
            b=generate_brief(sample(),client=c)
        self.assertEqual(b["mode"],"live-llm");self.assertEqual(b["usage"]["total_tokens"],25)
        b1=brief(self.store,sample(),generator=lambda _:b,max_requests=1)
        b2=brief(self.store,sample(),generator=lambda _:self.fail("cache missed"),max_requests=1)
        self.assertFalse(b1["cached"]);self.assertTrue(b2["cached"])
 def test_reject_invented_citation(self):
    def send(request):
        return httpx.Response(200,json={"choices":[{"message":{"content":'{"summary":"Review applicability promptly.","priorities":["Verify inventory."],"citations":["CVE-2025-99999"],"limitations":"No asset inventory verified."}'}}]})
    with patch.dict(os.environ,{"SEC_LLM_PROVIDER":"gateway","SEC_LLM_MODEL":"test/model","AI_GATEWAY_API_KEY":"test"}):
        with httpx.Client(transport=httpx.MockTransport(send)) as c:
            with self.assertRaises(RuntimeError):generate_brief(sample(),client=c)
 def test_model_no_fake_on_failure(self):
    with patch.dict(os.environ,{"SEC_LLM_PROVIDER":"gateway","SEC_LLM_MODEL":"test/model","AI_GATEWAY_API_KEY":"test"}):
        with self.assertRaises(RuntimeError):brief(self.store,sample(),generator=lambda _:(_ for _ in ()).throw(RuntimeError("offline")),max_requests=1)
        self.assertEqual(self.store.used("llm_lifetime"),1)
        with self.assertRaises(RuntimeError):brief(self.store,sample(),max_requests=1)
 def test_cluster_aggregate_and_namespace_scope(self):
    class API:
        def list_namespaced_pod(self,**kw):
            assert kw["namespace"]=="demo";return NS(items=[NS(status=NS(phase="Running"),metadata=NS(name="secret-name"))],metadata=NS(_continue=None))
        def list_namespaced_event(self,**kw):
            assert kw["namespace"]=="demo";return NS(items=[NS(type="Warning",message="sensitive raw data")],metadata=NS(_continue=None))
    r=inspect_cluster("demo",API());self.assertEqual(r["warning_events"],1);self.assertEqual(r["pods"],1);self.assertNotIn("secret-name",str(r));self.assertNotIn("sensitive raw data",str(r))
 def test_private_cloud_route_auth(self):
    with patch.dict(os.environ,{"SECEVIDENCE_MODE":"cloud","SEC_ADMIN_TOKEN":""}):
        with TestClient(main.app) as c:
            self.assertEqual(c.get("/api/workspace").status_code,403)
            self.assertEqual(c.get("/api/cluster").status_code,403)
 def test_private_local_token(self):
    with patch.dict(os.environ,{"SEC_ADMIN_TOKEN":"token123"}):
        with TestClient(main.app) as c:
            self.assertEqual(c.get("/api/workspace").status_code,401)
            with patch.object(main,"_store",self.store):
                self.assertEqual(c.get("/api/workspace",headers={"Authorization":"Bearer token123"}).status_code,200)
