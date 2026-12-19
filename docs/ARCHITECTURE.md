# Architecture and staged implementation

## v0.2: product web
React/TypeScript product interface with typed workspace and two interchangeable adapters. GitHub Pages runs a deterministic browser-local engine with per-browser storage and Web Crypto SHA-256. Local development or Docker can use a real FastAPI backend instead. The two engines share the same synthetic fixtures and governance invariants. Guided tour, keyboard dismissal, contextual help, queue filters, policy references, review rationale, audit JSON export and theme preference are implemented. The public demo never calls a backend or a model.

### Trust boundaries
Evidence is untrusted data, not instruction. Both adapters enforce revision validation and approval gates. The demo reviewer is unauthenticated; browser and process-local state cannot establish identity or durable forensic integrity. Do not deploy the local API to a public network without authentication, persistence and security review. No external tools execute and no real repositories or customer systems are mutated.

## v0.1: implemented
```mermaid
flowchart LR
  A[Local browser] --> B[FastAPI endpoints]
  B --> C[Synthetic case fixtures]
  B --> D[Deterministic policy retrieval]
  D --> E[Evidence-linked advisory result]
  B --> F[Fixture change proposal]
  F --> G[Policy checks]
  E --> H[Demo reviewer]
  G --> H
  H --> I[In-memory hash-linked audit ledger]
```
The platform never runs arbitrary commands, executes evidence instructions, changes real accounts or writes real repositories. The review endpoint uses a revision check and denies approval when a delivery validation fails. Logs and user inputs are synthetic and local. The unsigned hash chain detects an isolated edit but cannot prevent someone with full process access from rebuilding it; it is not immutable or an evidentiary compliance record.

## Target architecture (not implemented)
- **Web:** Optional localization beyond the implemented English React UI and further accessibility testing.
- **Platform/API:** FastAPI and Node.js integration service where justified by the integration boundary. PostgreSQL for cases, reviews and immutable-by-policy audit records; role and tenant authorization via OIDC with explicit review separation. Redis only if needed for queue and job coordination.
- **Ingestion:** allowlisted simulated telemetry (identity/cloud/endpoint/CI scanner event schemas) with data classification, redaction and schema verification. No live customer data in a portfolio environment.
- **Evidence and model gateway:** local open-weight model option, scoped retrieval index, structured output validation, source-ID checks, timeouts, fallback and evaluation. Retrieved content is untrusted. No shell or network action authority.
- **Secure delivery:** read-only access to isolated synthetic repo artifacts, scanner output and tests. Generate a scoped proposed diff. Validate it in a constrained sandbox against acceptance and security checks. Explicit reviewer approval is required; any demo merge remains disabled.
- **DevSecOps:** CI pipeline with least privilege, unit/integration and browser tests, dependency and secret scanning, SBOM, documented threat model, Docker and Kubernetes test deployment, observability using OpenTelemetry.
- **Evidence & governance:** trace ID, model/provider and prompt version, policy and evidence identifiers, decision metadata, review roles, evaluation logs, reproducible release evidence. No claim of certified compliance.
- **Deployment:** self-hostable environment, test deployment and no model access to classified data. Controlled local model demo first, public synthetic sandbox only after review.

## Milestones
| Stage | Acceptance criteria |
|---|---|
| 0.1 Baseline | FastAPI + working browser source; synthetic scenarios, deterministic retrieval, policy gate, reasoned review, traceable audit. 16 local tests pass. |
| 0.2 Product web | React/TypeScript, stable route navigation, typed schema, tour and contextual help. PostgreSQL and role model are follow-on work. |
| 0.3 Model evidence | Optional local LLM, real structured inference on safe synthetic data, citation validation, fallback; publish exact benchmark results and failure examples. |
| 0.4 Secure delivery agent | Isolated toy repo, real scanner/test outputs, spec-driven changes, protected execution and no automated approval; publish CI evidence. |
| 0.5 Enterprise demo | Docker and Kubernetes deployment, observability, architecture ADRs, documented threat model, final live demo and International CV integration. |

Do not silently conflate a deterministic fixture with a live model, a simulated finding with a real detection, or a proposed control with an implemented and validated one.

## v0.3 live intelligence trust boundaries

Public flow: CISA official JSON (official mirror fallback) → fixed schema and metadata allowlist → transactionally persisted catalog → six latest public records → fixed constrained LLM prompt → validated output with source IDs → persisted briefing. Failed fetch/model calls return explicit unavailable/stale states. No model or remote source can invoke an action. Cloud data is public only. A durable counter bounds lifetime inference attempts, while a project-specific nonrenewing budget provides a second cost control.

Private flow: authenticated operator or loopback-only workbench → transactional state document → evidence review and revision validation. Kubernetes ServiceAccount may get/list Pods and Events only in the selected namespace; responses contain aggregate health counts (not names, manifests, env, secrets or raw event messages), and no private data can enter hosted inference. Postgres supports concurrent serialized review writes. The ledger remains unsigned and is not a certified forensic archive.

Deployment: GitHub Pages serves the browser-local workflow and Live intelligence UI. Vercel serves the public FastAPI intelligence routes; Neon stores the public cache and generated records. The Kubernetes deployment uses a private ClusterIP, local PostgreSQL StatefulSet with PVC and restricted ServiceAccount. The GitHub kind workflow creates a short-lived real cluster for verification; it is not an always-on production cluster.
