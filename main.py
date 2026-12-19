from pathlib import Path
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from engine import Workbench

app = FastAPI(title="SecEvidence Demo API", version="0.2.0", description="Synthetic defensive security reference workbench, no automatic execution.")
workbench=Workbench()

@app.middleware("http")
async def demo_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response

class Review(BaseModel):
    decision: Literal["approve","reject","escalate"]
    reason: str = Field(min_length=3,max_length=240)
    revision: int = Field(ge=0)

@app.get("/api/health")
def health():return {"ok":True,"version":"0.2.0","mode":"deterministic-demo"}

@app.get("/api/workspace")
def workspace():return workbench.snapshot()

def perform(func,*args):
    try:return func(*args)
    except KeyError:raise HTTPException(404,"Unknown synthetic item.")
    except ValueError as exc:raise HTTPException(409,str(exc))

@app.post("/api/cases/{case_id}/analyze")
def analyze(case_id:str):return perform(workbench.analyze,case_id)

@app.post("/api/findings/{finding_id}/propose")
def propose(finding_id:str):return perform(workbench.propose,finding_id)

@app.post("/api/review/{kind}/{item_id}")
def review(kind:Literal["case","finding"],item_id:str,body:Review):
    return perform(workbench.review,kind,item_id,body.decision,body.reason,body.revision)

root = Path(__file__).parent
react_build = root / "web" / "dist"
app.mount("/", StaticFiles(directory=str(react_build if (react_build / "index.html").exists() else root / "static"), html=True), name="web")
