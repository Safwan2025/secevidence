"use strict";
const root=document.querySelector("#view"), toast=document.querySelector("#toast");
const pages={overview:"Overview",investigations:"Investigations",delivery:"Secure delivery",audit:"Audit trail",help:"Help & scope"};
let state=null,view="overview",selectedCase="CASE-1042",selectedFinding="CI-028",busy=false,timer;
const esc=(x)=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function pill(t,cls=""){return `<span class="pill ${esc(cls)}">${esc(t)}</span>`}
function status(s){return pill(s, s==="Gate blocked"?"block":s==="Awaiting review"?"pending":s.startsWith("Approved")?"ok":"")}
function severity(s){return pill(s,s.toLowerCase())}
function heading(t,desc,extra=""){return `<div class="page-heading"><div><h1>${esc(t)}</h1><p>${esc(desc)}</p></div>${extra}</div>`}
function panel(t,body,extra="",className=""){return `<section class="panel ${className}"><div class="panel-heading"><h2>${esc(t)}</h2>${extra}</div><div class="panel-body">${body}</div></section>`}
function button(t,action,cls=""){return `<button class="btn ${cls}" data-action="${action}" ${busy?"disabled":""}>${esc(t)}</button>`}
function notify(msg,error=false){clearTimeout(timer);toast.textContent=msg;toast.style.display="block";toast.className=error?"error":"";timer=setTimeout(()=>toast.style.display="none",4500)}
async function api(url,body){let res=await fetch(url,body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});let val=await res.json();if(!res.ok)throw Error(typeof val.detail==="string"?val.detail:"Request failed.");return val}
async function load(){state=await api("/api/workspace");render()}
function go(p){if(!pages[p])p="overview";view=p;if(location.hash!=="#"+p)location.hash=p;render()}
function render(){
 if(!state)return;
 document.querySelector("#crumb").textContent=pages[view];
 document.querySelectorAll("nav button").forEach(b=>{b.classList.toggle("active",b.dataset.view===view);if(b.dataset.view===view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 root.innerHTML=({overview,investigations,delivery,audit,help})[view]();
}
function metric(label,n,desc){return `<div class="metric"><small>${esc(label)}</small><strong>${esc(n)}</strong><p>${esc(desc)}</p></div>`}
function overview(){
 let cases=state.cases, findings=state.findings, pending=[...cases,...findings].filter(i=>i.status==="Awaiting review").length;
 return heading("Security workspace","Review synthetic security observations, validate proposed changes and keep decisions traceable.",pill("Advisory only","cyan"))+
 `<div class="stats">${metric("Security cases",cases.length,"Synthetic identity, cloud and AI events")}${metric("High severity",cases.filter(c=>c.severity==="High").length,"Requires analyst attention")}${metric("Pending review",pending,"Evidence prepared for a human")}${metric("Delivery findings",findings.length,"Local configuration fixtures")}</div>
 <div class="overview-grid">
 ${panel("Recent security cases",`<div class="table-wrap"><table class="table"><thead><tr><th>Case</th><th>Severity</th><th>Status</th></tr></thead><tbody>${cases.map(c=>`<tr><td><button data-case="${esc(c.id)}">${esc(c.title)}</button><div class="small">${esc(c.id)} · ${esc(c.source)}</div></td><td>${severity(c.severity)}</td><td>${status(c.status)}</td></tr>`).join("")}</tbody></table></div>`,button("Open cases","go-investigations","small-btn ghost"))}
 ${panel("Secure delivery queue",`<div class="data-list">${findings.map(f=>`<button data-finding="${esc(f.id)}" class="case-button"><div class="case-top"><span class="small">${esc(f.id)}</span>${severity(f.severity)}</div><strong>${esc(f.title)}</strong><small>${esc(f.repo)} · ${esc(f.status)}</small></button>`).join("")}</div>`,button("Open queue","go-delivery","small-btn ghost"))}
 ${panel("Governance and safety",`<div class="callout"><b>Independent demonstration.</b> All records are fictional. The current analysis is deterministic evidence retrieval, not a live LLM. No changes are executed or merged.</div><div class="actions">${button("Review audit trail","go-audit","ghost")}${button("Read methodology","go-help","ghost")}</div>`,pill(state.audit_valid?"Audit chain verified":"Audit verification failed",state.audit_valid?"ok":"block"),"wide")}</div>`;
}
function itemSelect(items,id,type){return `<div class="list">${items.map(c=>`<button class="case-button ${c.id===id?"active":""}" ${c.id===id?'aria-pressed="true"':'aria-pressed="false"'} data-${type}="${esc(c.id)}"><div class="case-top"><span class="small">${esc(c.id)}</span>${severity(c.severity)}</div><strong>${esc(c.title)}</strong><small>${esc(c.status)}</small></button>`).join("")}</div>`}
function policies(ids){return ids.map(id=>{let p=state.policies.find(p=>p.id===id);return p?`<div class="policy-row"><strong>${esc(p.id)} · ${esc(p.title)}</strong><p>${esc(p.body)}</p></div>`:""}).join("")}
function reviewForm(item,kind,blocked=false){
 if(item.review)return `<div class="review"><h3>Recorded decision</h3>${status(item.status)}<p>${esc(item.review.reason)}</p><p class="small">Demo reviewer · ${esc(item.review.at)} · no action executed</p></div>`;
 return `<form class="review" id="review-form" data-kind="${kind}" data-id="${esc(item.id)}" data-revision="${item.revision}"><label for="reason">Human review reason</label><textarea id="reason" name="reason" required minlength="3" maxlength="240" placeholder="Document your evidence-based decision…"></textarea><div class="actions"><button type="submit" class="btn primary" name="decision" value="approve" ${blocked?"disabled title='Policy gate failed'":""}>Approve for follow-up</button><button type="submit" class="btn" name="decision" value="escalate">Escalate</button><button type="submit" class="btn danger" name="decision" value="reject">Reject</button></div><p class="small">Review records a decision only. No account, infrastructure or repository is changed.</p></form>`;
}
function investigations(){
 let c=state.cases.find(x=>x.id===selectedCase)||state.cases[0], a=c.analysis;
 return heading("Investigations","Select a case, inspect observations, retrieve applicable policy evidence and record an advisory decision.")+
 `<div class="detail-grid">${panel("Case queue",itemSelect(state.cases,c.id,"case"),pill(state.cases.length+" cases"))}<div class="case-detail">
 ${panel("Case detail",`<div class="detail-heading"><div><span class="small">${esc(c.id)} · ${esc(c.received)}</span><h2>${esc(c.title)}</h2><p class="sub">${esc(c.asset)} · ${esc(c.source)}</p></div>${severity(c.severity)}</div><div class="meta">${status(c.status)}${pill("Synthetic evidence")}</div><h3 style="margin-top:19px">Event timeline</h3><ul class="event-list">${c.events.map(e=>`<li><strong>${esc(e.time)} UTC · ${esc(e.id)}</strong><p>${esc(e.detail)}</p></li>`).join("")}</ul>`)}
 ${panel("Evidence assistant",`<div class="workflow"><span class="done">1. Collect observations</span><span class="${a?"done":""}">2. Retrieve policies</span><span class="${c.review?"done":""}">3. Human decision</span></div>${a?`<div class="small">${esc(a.mode)}</div><h3>Summary</h3><p>${esc(a.summary)}</p><h3>Advisory recommendation</h3><div class="advice">${esc(a.recommendation)}</div><h3 style="margin-top:15px">Evidence references</h3><div class="chipset">${a.evidence_ids.map(i=>`<span class="ref">${esc(i)}</span>`).join("")}</div><h3>Retrieved policies</h3>${policies(a.policy_ids)}<div class="chipset">${a.guardrails.map(s=>pill(s,"cyan")).join("")}</div>${reviewForm(c,"case")}`:`<div class="empty">Run a local, deterministic analysis to generate a structured recommendation with evidence and policy citations.</div><div class="actions">${button("Run evidence analysis","analyze","primary")}</div>`}`,pill("Read-only","cyan"))}
 </div></div>`;
}
function delivery(){
 let f=state.findings.find(x=>x.id===selectedFinding)||state.findings[0], p=f.proposal;
 return heading("Secure delivery","Review a pre-authored configuration proposal, validate it against local policy checks and decide whether to approve or escalate.")+
 `<div class="detail-grid">${panel("Finding queue",itemSelect(state.findings,f.id,"finding"),pill(state.findings.length+" findings"))}<div class="case-detail">
 ${panel("Finding detail",`<div class="detail-heading"><div><span class="small">${esc(f.id)} · ${esc(f.repo)}</span><h2>${esc(f.title)}</h2><p class="sub">${esc(f.kind)}</p></div>${severity(f.severity)}</div><div class="meta">${status(f.status)}${pill("Synthetic CI fixture")}</div><p>${esc(f.description)}</p><div class="callout">This is a fictional local configuration. The demo does not connect to GitHub or run a real security scanner.</div>`)}
 ${panel("Proposal & policy gate",`<div class="workflow"><span class="done">1. Finding</span><span class="${p?"done":""}">2. Validate proposal</span><span class="${f.review?"done":""}">3. Human decision</span></div>${p?`<p class="small">${esc(p.mode)}</p><div class="diffs"><div><h3>Current fixture</h3><pre class="code">${esc(JSON.stringify(p.before,null,2))}</pre></div><div><h3>Proposed fixture</h3><pre class="code">${esc(JSON.stringify(p.after,null,2))}</pre></div></div><h3>Deterministic policy checks</h3>${p.checks.map(k=>`<div class="checkline"><span>${esc(k.name)}</span>${pill(k.passed?"PASS":"BLOCK",k.passed?"ok":"block")}</div>`).join("")}<div class="actions">${pill(p.gate_passed?"Approval eligible":"Approval blocked",p.gate_passed?"ok":"block")}</div><h3 style="margin-top:15px">Applicable policies</h3>${policies(p.policy_ids)}${reviewForm(f,"finding",!p.gate_passed)}`:`<div class="empty">Prepare the pre-authored proposal and evaluate its configuration against the three local policy checks.</div><div class="actions">${button("Prepare & validate proposal","propose","primary")}</div>`}`,pill("No repository writes","cyan"))}
 </div></div>`;
}
function audit(){
 return heading("Audit trail","Inspect the session's evidence preparation and review events, with a verifiable local hash chain.",pill(state.audit_valid?"Chain verified":"Chain invalid",state.audit_valid?"ok":"block"))+
 panel("Recorded events",`<div class="callout"><b>Scope:</b> the hash chain detects local event edits but is not immutable storage, a signed forensic record or a production compliance guarantee. All state resets when the server restarts.</div>${[...state.audit].reverse().map(e=>`<div class="audit-row"><span class="seq">${e.sequence}</span><div><strong>${esc(e.action)} · ${esc(e.reference)}</strong><p>${esc(e.detail)}</p><p>${esc(e.at)}</p><div class="hash">SHA-256 ${esc(e.hash)}</div></div></div>`).join("")}`);
}
function help(){
 return heading("Help & scope","SecEvidence is an independent engineering portfolio workbench. It is not a commercial SOC, an employer's product or a live AI-security platform.")+
 `<div class="overview-grid">${panel("Try the demonstration",`<ol class="scope-list"><li>Open Investigations and choose CASE-1042.</li><li>Run evidence analysis; inspect linked observations and policies.</li><li>Enter a review reason and decide on human follow-up.</li><li>In Secure delivery, validate CI-028 and CI-030. Observe the pass and blocked states.</li><li>Inspect the Audit trail and verify the chain status.</li></ol><div class="actions">${button("Start investigation","go-investigations","primary")}</div>`)}${panel("Scope and limitations",`<ul class="scope-list"><li>Fictional alerts and comparison fixtures only.</li><li>Deterministic policy retrieval and validation, not live LLM reasoning.</li><li>No real identity, repository or infrastructure connection.</li><li>Review is an unauthenticated demo role; no production authorization.</li><li>Audit entries are in memory. No real-time SOC or scanner integrations.</li></ul>`)}${panel("Engineering roadmap",`<ul class="scope-list"><li>React/TypeScript application and typed APIs.</li><li>PostgreSQL evidence ledger and isolated tenant authorization.</li><li>Optional self-hosted model gateway with grounded structured outputs and evaluation.</li><li>Approved read-only connectors and CI-integrated security validation on sandbox fixtures.</li><li>Docker/Kubernetes, observability and CI evidence.</li></ul>`,"","wide")}</div>`;
}
async function action(url,body,msg){if(busy)return;busy=true;render();try{await api(url,body);await load();notify(msg)}catch(e){notify(e.message,true)}finally{busy=false;render()}}
document.addEventListener("click",e=>{let b=e.target.closest("button");if(!b)return;
 if(b.dataset.view)return go(b.dataset.view);
 if(b.dataset.case){selectedCase=b.dataset.case;return go("investigations")}
 if(b.dataset.finding){selectedFinding=b.dataset.finding;return go("delivery")}
 if(b.dataset.action?.startsWith("go-"))return go(b.dataset.action.slice(3));
 if(b.dataset.action==="analyze")return action("/api/cases/"+selectedCase+"/analyze",{},"Evidence analysis prepared.");
 if(b.dataset.action==="propose")return action("/api/findings/"+selectedFinding+"/propose",{},"Fixture proposal validated.");
});
document.addEventListener("submit",e=>{if(e.target.id!=="review-form")return;e.preventDefault();let f=e.target;let reason=f.elements.reason.value,decision=e.submitter?.value;if(!decision)return;action("/api/review/"+f.dataset.kind+"/"+f.dataset.id,{decision,reason,revision:Number(f.dataset.revision)},"Review decision recorded.")});
window.addEventListener("hashchange",()=>{let p=location.hash.slice(1);view=pages[p]?p:"overview";render()});
view=pages[location.hash.slice(1)]?location.hash.slice(1):"overview";
load().catch(e=>{root.innerHTML=`<div class="callout">Unable to connect to the demo API. Start the server and reload. ${esc(e.message)}</div>`});
