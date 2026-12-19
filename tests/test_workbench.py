import unittest
from engine import Workbench, POLICIES
from fastapi.testclient import TestClient
import main

class WorkbenchTests(unittest.TestCase):
    def setUp(self):self.w=Workbench()
    def test_seed(self):
        s=self.w.snapshot()
        self.assertEqual(len(s["cases"]),4);self.assertEqual(len(s["findings"]),3)
        self.assertTrue(s["audit_valid"])
    def test_grounded(self):
        c=self.w.analyze("CASE-1042")
        self.assertEqual(c["status"],"Awaiting review")
        self.assertEqual(set(c["analysis"]["evidence_ids"]),set(e["id"] for e in c["events"]))
        self.assertTrue(set(c["analysis"]["policy_ids"])<=set(p["id"] for p in POLICIES))
        self.assertIn("not an LLM",c["analysis"]["mode"])
    def test_untrusted_record(self):
        c=self.w.analyze("CASE-1045")
        self.assertIn("POL-04",c["analysis"]["policy_ids"])
        self.assertIn("No external tool execution",c["analysis"]["guardrails"])
    def test_review_requires_preparation(self):
        with self.assertRaises(ValueError):self.w.review("case","CASE-1042","approve","Verified context",0)
    def test_valid_review(self):
        c=self.w.analyze("CASE-1042")
        out=self.w.review("case",c["id"],"approve","Human follow-up",c["revision"])
        self.assertEqual(out["status"],"Approved for human follow-up")
        self.assertTrue(self.w.audit_valid())
    def test_stale_review(self):
        c=self.w.analyze("CASE-1042");self.w.analyze(c["id"])
        with self.assertRaises(ValueError):self.w.review("case",c["id"],"approve","Human follow-up",c["revision"])
    def test_review_closed(self):
        c=self.w.analyze("CASE-1043");self.w.review("case",c["id"],"reject","Not supported",c["revision"])
        with self.assertRaises(ValueError):self.w.analyze(c["id"])
    def test_delivery_green(self):
        f=self.w.propose("CI-028")
        self.assertTrue(f["proposal"]["gate_passed"])
        self.assertEqual(f["proposal"]["after"]["permissions"],["read"])
    def test_delivery_block(self):
        f=self.w.propose("CI-030")
        self.assertFalse(f["proposal"]["gate_passed"])
        with self.assertRaises(ValueError):self.w.review("finding",f["id"],"approve","Attempted review",f["revision"])
        self.assertEqual(self.w.review("finding",f["id"],"escalate","Requires additional fix",f["revision"])["status"],"Escalated")
    def test_audit_tamper(self):
        self.w.analyze("CASE-1042")
        self.w.audit[0]["detail"]="edited"
        self.assertFalse(self.w.audit_valid())
    def test_snapshot_isolation(self):
        s=self.w.snapshot();s["cases"][0]["status"]="tampered"
        self.assertEqual(self.w.snapshot()["cases"][0]["status"],"Open")

class ApiTests(unittest.TestCase):
    def setUp(self):
        import tempfile
        from storage import Store
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        main._store=Store(url="",path=self.temp.name+"/workspace.sqlite3")
        self.client=TestClient(main.app)
    def test_workspace_and_health(self):
        self.assertTrue(self.client.get("/api/health").json()["ok"])
        self.assertEqual(len(self.client.get("/api/workspace").json()["findings"]),3)
    def test_static_assets_and_headers(self):
        page=self.client.get("/")
        self.assertEqual(page.status_code,200);self.assertIn("SecEvidence",page.text)
        self.assertEqual(page.headers["X-Frame-Options"],"DENY")
        import re
        assets = re.findall(r'(?:src|href)="([^"]+\.(?:js|css))"', page.text)
        self.assertGreaterEqual(len(assets), 2)
        for asset in assets:
            self.assertEqual(self.client.get("/" + asset.lstrip("./")).status_code, 200)
        self.assertEqual(self.client.get("/api/workspace").headers["Cache-Control"],"no-store")
    def test_unknown_item_and_bad_decision(self):
        self.assertEqual(self.client.post("/api/cases/notfound/analyze").status_code,404)
        self.assertEqual(self.client.post("/api/review/case/CASE-1042",json={"decision":"execute","reason":"invalid","revision":0}).status_code,422)
    def test_blocked_api(self):
        f=self.client.post("/api/findings/CI-030/propose").json()
        self.assertEqual(self.client.post("/api/review/finding/CI-030",json={"decision":"approve","reason":"try to approve","revision":f["revision"]}).status_code,409)
    def test_case_api(self):
        c=self.client.post("/api/cases/CASE-1042/analyze").json()
        self.assertEqual(self.client.post("/api/review/case/CASE-1042",json={"decision":"approve","reason":"Follow up with owner","revision":c["revision"]}).status_code,200)
        self.assertTrue(self.client.get("/api/workspace").json()["audit_valid"])

if __name__=="__main__":unittest.main()
