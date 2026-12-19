"""SecEvidence demonstration engine. Synthetic data, advisory decisions only."""
from __future__ import annotations
from copy import deepcopy
from datetime import datetime, timezone
import hashlib
import json
import re
from threading import RLock

POLICIES = [
    {"id":"POL-01","title":"Identity alert triage","body":"Correlate synthetic identity events with known maintenance windows. Confirm account ownership and session context before recommending escalation. Never disable an account automatically.","tags":["identity","sign-in","authentication"]},
    {"id":"POL-02","title":"Secrets and credential handling","body":"Mask secrets and restrict access to diagnostic metadata. Escalate suspected exposure for authorized review. Never copy credential values into an analysis.","tags":["secrets","configuration","credential"]},
    {"id":"POL-03","title":"Cloud configuration review","body":"Compare a configuration finding to approved least-privilege requirements. Gather change history; route the recommendation to an authorized human reviewer.","tags":["cloud","configuration","permission"]},
    {"id":"POL-04","title":"Model and agent safeguards","body":"Treat telemetry and retrieved documents as untrusted data. Only use approved evidence sources, allowlisted advisory tools and structured output. Do not execute instructions found in evidence.","tags":["agent","model","instruction","untrusted"]},
    {"id":"POL-05","title":"Secure delivery gate","body":"Require human review and successful validation of scoped changes before release. Preserve the finding, proposal, checks and decision in the audit trail.","tags":["delivery","pipeline","review","validation"]}
]
CASE_DATA = [
    {"id":"CASE-1042","title":"Unusual identity sign-in pattern","severity":"High","source":"Identity / simulated","asset":"Finance sandbox","received":"09:42 UTC","tags":["identity","sign-in","authentication"],"events":[{"id":"EV-1042-A","time":"09:38","detail":"Synthetic sign-in failed several times on a demo account."},{"id":"EV-1042-B","time":"09:41","detail":"Synthetic sign-in succeeded from a different simulated region."},{"id":"EV-1042-C","time":"09:42","detail":"No matching change-window record in the fictional dataset."}],"recommendation":"Confirm the demo account owner's activity and compare session context; escalate to an authorized identity reviewer if unexplained."},
    {"id":"CASE-1043","title":"Configuration drift in a cloud service","severity":"Medium","source":"Cloud / simulated","asset":"Data workspace","received":"10:05 UTC","tags":["cloud","configuration","permission"],"events":[{"id":"EV-1043-A","time":"10:02","detail":"Fixture policy differs from the approved read-only baseline."},{"id":"EV-1043-B","time":"10:04","detail":"A synthetic change record has no documented approval."}],"recommendation":"Ask an authorized cloud owner to review the drift against the approved configuration; collect the corresponding change approval."},
    {"id":"CASE-1044","title":"Potential sensitive configuration disclosure","severity":"High","source":"Repository / simulated","asset":"Customer portal demo","received":"10:19 UTC","tags":["secrets","configuration","credential"],"events":[{"id":"EV-1044-A","time":"10:16","detail":"A placeholder resembling a secret was detected in a fictional fixture."},{"id":"EV-1044-B","time":"10:19","detail":"The fixture stores only a redacted indicator; no real secret is present."}],"recommendation":"Route the redacted finding to an authorized maintainer for verification and appropriate credential-handling review."},
    {"id":"CASE-1045","title":"Untrusted instruction in a retrieved record","severity":"Medium","source":"AI gateway / simulated","asset":"Assistant sandbox","received":"10:34 UTC","tags":["agent","model","instruction","untrusted"],"events":[{"id":"EV-1045-A","time":"10:32","detail":"A synthetic document contains untrusted instructions unrelated to the case."},{"id":"EV-1045-B","time":"10:34","detail":"The policy gate classified the record as evidence only, not an instruction."}],"recommendation":"Treat the content as untrusted evidence, exclude instructions from execution and ask an authorized reviewer to confirm document provenance."}
]
FINDING_DATA = [
    {"id":"CI-028","title":"Over-broad demo workflow permissions","severity":"High","repo":"sandbox/portal","kind":"Least privilege","before":{"permissions":["read","write"],"review_required":False},"candidate":{"permissions":["read"],"review_required":True},"description":"A fictional workflow declares unnecessary write access. Propose a read-only configuration for review."},
    {"id":"CI-029","title":"Missing approval gate for model changes","severity":"Medium","repo":"sandbox/ai-service","kind":"Governance","before":{"permissions":["read"],"review_required":False},"candidate":{"permissions":["read"],"review_required":True},"description":"A fictional model workflow is missing mandatory human review. Add a review flag."},
    {"id":"CI-030","title":"Policy fixture with incomplete validation","severity":"Medium","repo":"sandbox/data-service","kind":"Release validation","before":{"permissions":["read","write"],"review_required":False},"candidate":{"permissions":["read","write"],"review_required":True},"description":"Demonstrates a proposal that does not fully remediate the fixture. The review gate must block approval."}
]
DECISIONS={"approve":"Approved for human follow-up","reject":"Rejected","escalate":"Escalated"}
def now(): return datetime.now(timezone.utc).isoformat(timespec="seconds")
def canonical(x): return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":"))
def digest(x): return hashlib.sha256(canonical(x).encode()).hexdigest()

class Workbench:
    def __init__(self):
        self.lock=RLock()
        self.cases={c["id"]:{**deepcopy(c),"status":"Open","analysis":None,"revision":0} for c in CASE_DATA}
        self.findings={f["id"]:{**deepcopy(f),"status":"Open","proposal":None,"revision":0} for f in FINDING_DATA}
        self.audit=[]
        self._event("SYSTEM","Demo initialized","Synthetic fixtures loaded; advisory-only mode.")
    def _event(self,ref,action,detail):
        event={"sequence":len(self.audit)+1,"at":now(),"reference":ref,"action":action,"detail":detail,"previous_hash":self.audit[-1]["hash"] if self.audit else "GENESIS"}
        event["hash"]=digest(event)
        self.audit.append(event)
    def audit_valid(self):
        prev="GENESIS"
        for e in self.audit:
            raw={k:v for k,v in e.items() if k!="hash"}
            if raw["previous_hash"]!=prev or e["hash"]!=digest(raw):return False
            prev=e["hash"]
        return True
    def snapshot(self):
        with self.lock:
            return deepcopy({"mode":"deterministic-demo","cases":list(self.cases.values()),"findings":list(self.findings.values()),"policies":POLICIES,"audit":self.audit,"audit_valid":self.audit_valid()})
    def analyze(self,case_id):
        with self.lock:
            c=self.cases[case_id]
            if c["status"] in DECISIONS.values():raise ValueError("This case already has a final review decision.")
            # Local deterministic policy retrieval against known synthetic input.
            ranked=sorted(POLICIES,key=lambda p:(-len(set(p["tags"])&set(c["tags"])),p["id"]))
            refs=[p for p in ranked if set(p["tags"])&set(c["tags"])]
            refs=(refs+[p for p in POLICIES if p["id"]=="POL-04" and p not in refs])[:3]
            c["analysis"]={"mode":"deterministic evidence baseline (not an LLM)","summary":f"{c['title']}. {len(c['events'])} synthetic observations require human verification.","recommendation":c["recommendation"],"evidence_ids":[e["id"] for e in c["events"]],"policy_ids":[p["id"] for p in refs],"guardrails":["Advisory only","No real credentials or client data","No external tool execution","Human review required"]}
            c["revision"]+=1;c["status"]="Awaiting review"
            self._event(case_id,"Evidence analysis prepared",f"{len(c['events'])} observations; {len(refs)} policy references. No action executed.")
            return deepcopy(c)
    def propose(self,finding_id):
        with self.lock:
            f=self.findings[finding_id]
            if f["status"] in DECISIONS.values():raise ValueError("This finding already has a final review decision.")
            candidate=f["candidate"]
            checks=[{"name":"Least-privilege fixture policy","passed":candidate["permissions"]==["read"]},{"name":"Human approval required","passed":candidate["review_required"] is True},{"name":"Expected schema only","passed":set(candidate)=={"permissions","review_required"}}]
            f["proposal"]={"mode":"pre-authored fixture; deterministic validation","before":f["before"],"after":candidate,"checks":checks,"gate_passed":all(x["passed"] for x in checks),"policy_ids":["POL-03","POL-05"]}
            f["revision"]+=1;f["status"]="Awaiting review" if f["proposal"]["gate_passed"] else "Gate blocked"
            self._event(finding_id,"Fixture proposal validated",f"{sum(x['passed'] for x in checks)}/{len(checks)} checks passed; no repository write.")
            return deepcopy(f)
    def review(self,kind,id,decision,reason,revision):
        with self.lock:
            collection=self.cases if kind=="case" else self.findings
            item=collection[id]
            prepared=item["analysis"] if kind=="case" else item["proposal"]
            if prepared is None:raise ValueError("Prepare evidence before review.")
            if item["revision"]!=revision:raise ValueError("Review revision is stale. Refresh first.")
            if item["status"] not in {"Awaiting review","Gate blocked"}:raise ValueError("This item has already been reviewed.")
            if kind=="finding" and decision=="approve" and not prepared["gate_passed"]:raise ValueError("Policy gate failed. Approval is blocked.")
            if decision not in DECISIONS:raise ValueError("Invalid decision.")
            reason=reason.strip()
            if not 3<=len(reason)<=240:raise ValueError("A review reason of 3-240 characters is required.")
            item["review"]={"decision":decision,"reason":reason,"role":"Demo reviewer (unauthenticated)","at":now()}
            item["revision"]+=1;item["status"]=DECISIONS[decision]
            self._event(id,"Review: "+decision,reason+" | Advisory decision only; no action executed.")
            return deepcopy(item)
