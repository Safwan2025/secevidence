"""Read-only, namespace-scoped Kubernetes health observations.
Never collect Secret objects, container logs, pod environment variables, or event messages.
Only aggregate health information is returned. Never forward cluster evidence to a hosted model.
"""
from datetime import datetime, timezone
import os
from collections import Counter

def summarize(pods,events,namespace):
    phases=Counter(str(p.status.phase or "Unknown") for p in pods)
    warning_count=sum(e.type=="Warning" for e in events)
    return {"source":"Kubernetes API","namespace":namespace,"observed_at":datetime.now(timezone.utc).isoformat(),
        "pods":len(pods),"phases":dict(phases),"warning_events":warning_count,"event_count":len(events),
        "truncated":False,"access":"read-only namespace summary","data_class":"private; never submitted to cloud LLM"}

def inspect_cluster(namespace=None,api=None):
    namespace=namespace or os.getenv("SEC_KUBE_NAMESPACE","")
    if not namespace:raise RuntimeError("Set SEC_KUBE_NAMESPACE explicitly")
    if api is None:
        from kubernetes import client,config
        mode=os.getenv("SEC_KUBE_MODE","disabled")
        if mode=="incluster":config.load_incluster_config()
        elif mode=="kubeconfig":config.load_kube_config(context=os.getenv("SEC_KUBE_CONTEXT") or None)
        else:raise RuntimeError("Kubernetes connector disabled")
        api=client.CoreV1Api()
    pods=api.list_namespaced_pod(namespace=namespace,limit=250,_request_timeout=8)
    events=api.list_namespaced_event(namespace=namespace,limit=250,_request_timeout=8)
    summary=summarize(pods.items,events.items,namespace)
    summary["truncated"]=bool(getattr(pods.metadata,"_continue",None) or getattr(events.metadata,"_continue",None))
    return summary
