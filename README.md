# SecEvidence
**Governed security investigation and secure delivery workbench**  
Independent full-stack engineering portfolio by **Safwan Kher Allah**.

[**Launch interactive demo**](https://safwan2025.github.io/secevidence/) · [International CV & portfolio hub](https://safwan2025.github.io/full-stack-product-engineering-portfolio/ai/cv/#portfolios) · [German interactive CV](https://interactive-cv-de.vercel.app/)

SecEvidence demonstrates analyst-facing security workflows, evidence-grounded recommendations, secure software delivery and human-in-the-loop AI governance. It uses fictional evidence, an explicit deterministic baseline and an original responsive interface. No credentials, real security events, model API keys or customer infrastructure are required.

## Explore in three minutes

1. **Start the optional guided tour** (or skip it). Replay anytime from the toolbar or Help & documentation.
2. **Investigations:** choose CASE-1042, inspect observations, run evidence analysis, follow source IDs and policy references, and record a reasoned human decision.
3. **Secure delivery:** prepare CI-028 and inspect the proposed configuration and three policy checks. Compare with CI-030, where approval is blocked. Escalate or reject instead.
4. **Audit trail:** verify the SHA-256 linked event chain, filter by case ID, expand hashes and export JSON.
5. Explore policy search, contextual help, dark theme and mobile navigation. Reset restores the synthetic browser session.

## Engineering architecture

```mermaid
flowchart LR
  UI[React + TypeScript UI] --> Adapter[Typed workspace adapter]
  Adapter --> Local[Browser sandbox]
  Adapter --> API[FastAPI local REST API]
  Local --> Engine[Deterministic evidence and release gates]
  API --> Python[Python engine]
  Engine --> Audit[SHA-256 linked audit events]
  Python --> Audit2[In-memory audit events]
  UI --> Review[Human decision and reason]
```

| Layer | Implementation |
|---|---|
| Product UX | React, TypeScript, Vite, Lucide, original responsive design, semantic controls, guided tour, tooltips, search/filter, dark mode, feedback and keyboard navigation |
| API / state | FastAPI, Pydantic validation, revision checks, typed client, local browser isolation, optional server adapter |
| Evidence | Four case fixtures, five policies, deterministic tag retrieval, stable source IDs, structured recommendation |
| Secure development | Three CI configuration fixtures, actual schema/permission/review gate checks, blocked approval invariant |
| Governance | Explicit reason, approve/escalate/reject, advisory-only outputs, hash-linked local audit |
| Delivery | Docker multi-stage build; GitHub Actions quality checks and Pages deployment |

## Run locally

Requires Node.js 24 and Python 3.12. Public demo uses browser-local state so each visitor can safely experiment without sharing decisions.

```bash
cd web
npm ci
npm run dev
```

To run the **real FastAPI-backed** interface, use two terminals from the repository root:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --port 8000
```

```bash
cd web
npm ci
VITE_USE_API=1 npm run dev
```

The Vite development proxy routes to FastAPI. Interactive API docs: http://localhost:8000/docs. API mode is process-local, unauthenticated and intended for local use only. Restart the backend for a fresh session.

Alternatively, build the full-stack Docker image:

```bash
docker build -t secevidence .
docker run --rm -p 8000:8000 secevidence
```

## Verification

```bash
pip install -r requirements.txt
python -m unittest discover -s tests -v
cd web
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Tests cover evidence IDs, untrusted records, schema gates, stale revisions, input validation, isolated snapshots and tamper detection. Browser tests exercise onboarding, contextual help, decision recording, persistence, audit export, blocked approval and responsive layout.

- [Architecture and threat boundaries](docs/ARCHITECTURE.md)
- [Role alignment and public research](docs/ROLE_ALIGNMENT.md)

## Honest scope and roadmap

This is **not a production SOC, live LLM, real vulnerability scanner or automated remediation system**. The baseline intentionally uses deterministic retrieval and pre-authored configuration fixtures. Review records have no real execution authority; hash chains are neither signed nor immutable. The live browser demo stores synthetic data locally and does not send review decisions to a server. Real model integration, protected tool execution, identity/RBAC, PostgreSQL, production telemetry and Kubernetes deployment are follow-on work, not claimed capabilities.

No affiliation with or reproduction of any employer's proprietary software. All evidence is fictional.
