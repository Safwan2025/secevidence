# SecEvidence
**Governed security investigation and secure delivery workbench**  
Independent full-stack engineering portfolio by **Safwan Kher Allah**.

[**Launch interactive demo**](https://safwan2025.github.io/secevidence/) · [International CV & portfolio hub](https://safwan2025.github.io/full-stack-product-engineering-portfolio/ai/cv/#portfolios) · [German interactive CV](https://interactive-cv-de.vercel.app/)

SecEvidence demonstrates analyst-facing security workflows, evidence-grounded recommendations, secure software delivery and human-in-the-loop AI governance. It uses fictional evidence, an explicit deterministic baseline and an original responsive interface. No credentials or customer infrastructure are required for the synthetic workflow. The separate v0.3 live intelligence page uses the public CISA source and a configured real model.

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

The Vite development proxy routes to FastAPI. Interactive API docs: http://localhost:8000/docs. The private operator API uses durable SQLite or PostgreSQL. Bind local development to loopback; configure an operator token for private network deployments.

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

This is **not a production SOC, real vulnerability scanner or automated remediation system**. The investigation sandbox itself does not use a live LLM; the separate Live intelligence workflow does. The baseline intentionally uses deterministic retrieval and pre-authored configuration fixtures. Review records have no real execution authority; hash chains are neither signed nor immutable. The public browser investigation demo stores synthetic review decisions locally; the separate Live intelligence page uses the actual hosted backend. The original v0.2 investigation sandbox remains deterministic. v0.3 now adds a separate live public intelligence path, real optional model, durable storage and a namespace-scoped Kubernetes connector; production SOC integration, enterprise identity and operational remediation remain outside scope.

No affiliation with or reproduction of any employer's proprietary software. Investigation and delivery evidence is fictional; public KEV intelligence is sourced from CISA.

## v0.3 — Real security intelligence, model inference, PostgreSQL and Kubernetes

**Live API:** [secevidence-live.vercel.app/api/health](https://secevidence-live.vercel.app/api/health). Open **Live intelligence** in the React demo to read the public CISA KEV catalog and request a source-validated real model briefing. The investigation/delivery sandbox remains synthetic; the distinction is explicit.

- **Actual security source:** CISA KEV official JSON and official CISA GitHub mirror. Only CVE IDs, vendor/product, catalog dates and public ransomware classification are accepted. Fetched data is stored with provenance, version, SHA-256 digest and retrieval time; on errors, previously fetched data is marked stale, not fabricated.
- **Real model:** OpenAI-compatible Vercel AI Gateway or operator-configured local Ollama. Only six public metadata records are sent, with structured output validation and strict citation-ID checks. No shell, tool calls, raw secrets, cluster data, or user-controlled prompt. The cloud project has a nonrenewing $1 trial budget (provider soft cap) and an additional persistent allowance of eight attempts including failed requests. Existing results are reused for unchanged catalog records. The public briefing makes no claim that a specific asset is affected.
- **Persistent database:** Neon PostgreSQL for cloud intelligence; operator workspace is private. Local SQLite provides durable fallback; Docker Compose uses actual PostgreSQL. Database transactions serialize workspace mutations and enforce stale-revision review gates. No ephemeral process-only cloud database.
- **Kubernetes:** namespace-scoped read-only Pods/Events connector. The API returns aggregates only, with timestamps and truncation status. ServiceAccount RBAC prohibits Secrets, writes and other namespaces. Included StatefulSet/PVC, ClusterIP, app Deployment, health probes and ephemeral kind integration workflow. No public/external Cluster is automatically modified.
- **Access:** local mode must bind to loopback/private trusted infrastructure. Set a random `SEC_ADMIN_TOKEN` for private deployments, then enter it into the local React application; cloud operator endpoints are disabled without an explicit configured token. Public intelligence endpoints never expose the operator database state.

### Verified execution — 2026-12-19

- [Public Live intelligence](https://safwan2025.github.io/secevidence/#live): CISA KEV version 2026.12.18, 1,861 published entries, retrieved and persisted in Neon PostgreSQL.
- Actual AI Gateway generation: `openai/gpt-4o-mini`, 635 tokens, 2,721 ms, six validated source references. Generation ID `gen_01MA6VJB15W9T5B3GQ0210VCR0`. The output is stored and reused.
- [Quality and Pages deployment](https://github.com/Safwan2025/secevidence/actions/runs/50473019723): successful.
- [Kubernetes integration](https://github.com/Safwan2025/secevidence/actions/runs/50473019766): successful; real API, read-only RBAC, PostgreSQL PVC and restart persistence checked in a disposable private kind cluster. The public Vercel deployment does not attach to this cluster.

### Local setup (durable Postgres + React)

```bash
cp .env.example .env
# set POSTGRES_PASSWORD in .env to a random hex string (not committed)
docker compose up --build
# http://127.0.0.1:8000
```

Set `SEC_LLM_PROVIDER=gateway`, `SEC_LLM_MODEL=openai/gpt-4o-mini` and your own budget-scoped `AI_GATEWAY_API_KEY` securely in the environment. Alternatively use `SEC_LLM_PROVIDER=ollama`, `SEC_LLM_MODEL` and a trusted local OpenAI-compatible Ollama endpoint reachable by the API. Without credentials, the actual CISA catalog remains accessible, but model inference reports disabled/unavailable. No fake live result is returned. The allowed cloud provider only receives public metadata; cluster observation is deliberately excluded.

### Kubernetes integration (disposable owned test environment only)

```bash
kind create cluster --name secevidence
docker build -t secevidence:ci .
kind load docker-image secevidence:ci --name secevidence
bash k8s/smoke.sh
```

The smoke script checks explicit cluster context, credentials generated at runtime, RBAC restrictions, actual API pod/event reads, PostgreSQL and restart persistence. The service is ClusterIP only. To run a lasting deployment, use an authorized cluster, a trusted pinned image, existing Secret management and PostgreSQL backup/restore procedures. The local test cluster is not a permanent public production cluster.

### API routes

| Route | Access | Purpose |
|---|---|---|
| GET /api/health | Public | Version, database kind, model mode |
| GET /api/public/intelligence | Public | Actual CISA catalog and stored briefing |
| POST /api/public/intelligence/brief | Public, bounded lifetime | Source-validated generated briefing (no input accepted) |
| GET /api/cluster | Private operator | Actual read-only namespace aggregates |
| /api/workspace and review routes | Private operator | Durable synthetic investigation/review states |

The public backend is a portfolio service, not a production SOC. No active scanning, attack simulation, automated remediation or customer environment access is enabled. Tests with mocked LLM transport are not live-model evidence; deployment logs, saved generation IDs and actual API results provide that separate evidence.
