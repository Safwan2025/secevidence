"""SecEvidence API. Public intelligence is isolated from operator workspaces."""
from pathlib import Path
from typing import Literal
import hmac
import os
from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from engine import Workbench
from storage import Store
from intelligence import catalog, brief, generate_brief, model_config
from cluster import inspect_cluster

app = FastAPI(title="SecEvidence API", version="0.3.0", description="Live public threat intelligence, guarded LLM briefings, durable review workspace and read-only Kubernetes observations.")
_store=None
def get_store():
    global _store
    if _store is None:
        if os.getenv("SECEVIDENCE_MODE")=="cloud" and not os.getenv("DATABASE_URL"):
            raise HTTPException(503,"Durable database configuration missing")
        _store=Store()
    return _store

app.add_middleware(CORSMiddleware,allow_origins=["https://safwan2025.github.io"],allow_methods=["GET","POST"],allow_headers=["Content-Type"])

@app.middleware("http")
async def demo_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response

def operator(request:Request):
    # Local mode deliberately intended for loopback/private Docker use, not public hosting.
    token=os.getenv("SEC_ADMIN_TOKEN")
    cloud=os.getenv("SECEVIDENCE_MODE")=="cloud" or bool(os.getenv("VERCEL"))
    if cloud or token:
        if not token:raise HTTPException(403,"Operator workspace disabled on this deployment")
        if not hmac.compare_digest(request.headers.get("Authorization",""),"Bearer "+token):
            raise HTTPException(401,"Operator authorization required")
    return "Authorized local operator" if not token else "Authenticated demo operator"

class Review(BaseModel):
    decision: Literal["approve","reject","escalate"]
    reason: str = Field(min_length=3,max_length=240)
    revision: int = Field(ge=0)

def workspace_op(fn=None,role=None,store=None):
    store=store or get_store()
    def apply(snapshot):
        w=Workbench()
        w.cases={c["id"]:c for c in snapshot["cases"]}
        w.findings={f["id"]:f for f in snapshot["findings"]}
        w.audit=snapshot["audit"]
        if not w.audit_valid():raise ValueError("Audit chain invalid")
        result=fn(w) if fn else None
        if role and result and result.get("review"):
            item=(w.cases.get(result["id"]) or w.findings.get(result["id"]))
            item["review"]["role"]=role
            result["review"]["role"]=role
        snap=w.snapshot();snap["mode"]="durable operator workspace ("+store.kind+")"
        return snap,result if fn else snap
    try:return store.edit("operator_workspace",lambda:Workbench().snapshot(),apply)
    except KeyError:raise HTTPException(404,"Unknown item")
    except ValueError as exc:raise HTTPException(409,str(exc))

@app.get("/api/health")
def health():
    return {"ok":True,"version":"0.3.0","mode":"public intelligence + private operator","database":get_store().kind,"model_provider":model_config()[0],"kubernetes_enabled":os.getenv("SEC_KUBE_MODE","disabled")!="disabled"}

@app.get("/api/workspace")
def workspace(_:str=Depends(operator)):return workspace_op()

@app.post("/api/cases/{case_id}/analyze")
def analyze(case_id:str,_:str=Depends(operator)):return workspace_op(lambda w:w.analyze(case_id))

@app.post("/api/findings/{finding_id}/propose")
def propose(finding_id:str,_:str=Depends(operator)):return workspace_op(lambda w:w.propose(finding_id))

@app.post("/api/review/{kind}/{item_id}")
def review(kind:Literal["case","finding"],item_id:str,body:Review,role:str=Depends(operator)):
    return workspace_op(lambda w:w.review(kind,item_id,body.decision,body.reason,body.revision),role)

@app.get("/api/public/intelligence")
def public_intelligence():
    try:
        s=get_store();data=catalog(s);previous=s.read("brief:"+data["digest"])
        return {"catalog":data,"brief":previous,"model_provider":model_config()[0],
                "requests_used":s.used("llm_lifetime"),"request_limit":8}
    except RuntimeError as err:raise HTTPException(503,str(err))

@app.post("/api/public/intelligence/brief")
def public_brief(request:Request):
    try:
        s=get_store();data=catalog(s)
        # Vercel supplies a per-deployment signed token to the runtime; never expose or store it.
        oidc=os.getenv("VERCEL_OIDC_TOKEN") or (request.headers.get("x-vercel-oidc-token") if os.getenv("VERCEL") else None)
        return brief(s,data,generator=lambda d:generate_brief(d,token_override=oidc))
    except RuntimeError as err:raise HTTPException(503,str(err))

@app.get("/api/cluster")
def cluster(_:str=Depends(operator)):
    try:
        result=inspect_cluster()
        get_store().write("cluster_latest",result)
        return result
    except Exception:raise HTTPException(503,"Read-only Kubernetes connector is unavailable or not authorized")

root=Path(__file__).parent
react_build=root/"web"/"dist"
if os.getenv("SECEVIDENCE_MODE")=="cloud" or os.getenv("VERCEL"):
    @app.get("/")
    def root_api():return {"name":"SecEvidence live intelligence API","version":"0.3.0","intelligence":"/api/public/intelligence","docs":"/docs"}
else:
    app.mount("/",StaticFiles(directory=str(react_build if (react_build/"index.html").exists() else root/"static"),html=True),name="web")
