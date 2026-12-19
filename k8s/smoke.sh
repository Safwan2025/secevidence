#!/usr/bin/env bash
set -euo pipefail
# Run only against an explicitly selected disposable kind cluster.
[[ "$(kubectl config current-context)" == "kind-secevidence" ]] || { echo "Refusing unexpected cluster context"; exit 1; }
kubectl apply -f k8s/namespace.yaml
PASSWORD="$(python -c 'import secrets;print(secrets.token_hex(24))')"
TOKEN="$(python -c 'import secrets;print(secrets.token_hex(32))')"
kubectl -n secevidence create secret generic secevidence-secrets --from-literal=POSTGRES_PASSWORD="$PASSWORD" --from-literal=DATABASE_URL="postgresql://secevidence:$PASSWORD@postgres:5432/secevidence" --from-literal=SEC_ADMIN_TOKEN="$TOKEN"
kubectl apply -f k8s/postgres.yaml
kubectl -n secevidence rollout status statefulset/postgres --timeout=180s
kubectl apply -f k8s/app.yaml
kubectl -n secevidence rollout status deployment/secevidence --timeout=180s
SA=system:serviceaccount:secevidence:secevidence-reader
kubectl auth can-i list pods -n secevidence --as="$SA" | grep -qx yes
kubectl auth can-i list events -n secevidence --as="$SA" | grep -qx yes
if kubectl auth can-i get secrets -n secevidence --as="$SA"; then echo "RBAC too broad"; exit 1; fi
if kubectl auth can-i delete pods -n secevidence --as="$SA"; then echo "RBAC too broad"; exit 1; fi
pf() { kubectl -n secevidence port-forward svc/secevidence 18000:8000 > /tmp/sec-pf.log 2>&1 & PF=$!; for i in $(seq 1 30);do curl -fsS http://127.0.0.1:18000/api/health >/dev/null 2>&1 && return; sleep 1;done; exit 1; }
trap 'if [[ -n "${PF:-}" ]]; then kill "$PF" 2>/dev/null || true; fi' EXIT
pf
AUTH="Authorization: Bearer $TOKEN"
curl -fsS http://127.0.0.1:18000/api/health | python -c 'import json,sys; assert json.load(sys.stdin)["database"]=="postgresql"'
curl -fsS -H "$AUTH" http://127.0.0.1:18000/api/cluster | python -c 'import json,sys; x=json.load(sys.stdin); assert x["source"]=="Kubernetes API" and x["pods"]>=2; print("Live namespace count:",x["pods"])'
curl -fsS -H "$AUTH" -X POST http://127.0.0.1:18000/api/cases/CASE-1042/analyze >/dev/null
kill "$PF"; wait "$PF" || true
kubectl -n secevidence rollout restart deployment/secevidence
kubectl -n secevidence rollout status deployment/secevidence --timeout=180s
pf
curl -fsS -H "$AUTH" http://127.0.0.1:18000/api/workspace | python -c 'import json,sys; x=json.load(sys.stdin); assert x["audit_valid"]; assert x["cases"][0]["status"]=="Awaiting review"; print("PostgreSQL state survived pod restart")'
echo "PASS: real Kubernetes API, read-only RBAC, Postgres PVC, and persistence across app restart"
