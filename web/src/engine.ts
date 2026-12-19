import fixtures from './fixtures.json'
import type { Analysis, Audit, Case, Decision, Finding, Kind, Policy, Status, Workspace } from './types'
export const SESSION_KEY='secevidence.session.v2'
export const decisions:Record<Decision,Status>={approve:'Approved for human follow-up',reject:'Rejected',escalate:'Escalated'}
const now=()=>new Date().toISOString()
const clone=<T>(value:T):T=>structuredClone(value)
export const canonical=(x:unknown):string=>x===null?'null':Array.isArray(x)?'['+x.map(canonical).join(',')+']':typeof x==='object'?'{' + Object.keys(x as Record<string,unknown>).sort().map(k=>JSON.stringify(k)+':'+canonical((x as Record<string,unknown>)[k])).join(',')+'}':JSON.stringify(x)
export async function digest(x:unknown){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(x)));return [...new Uint8Array(b)].map(n=>n.toString(16).padStart(2,'0')).join('')}
export async function verifyLedger(audit:Audit[]){let prev='GENESIS';for(let i=0;i<audit.length;i++){const {hash,...event}=audit[i];if(event.previous_hash!==prev||event.sequence!==i+1||await digest(event)!==hash)return false;prev=hash}return true}
async function addEvent(s:Workspace,reference:string,action:string,detail:string){
 if(!await verifyLedger(s.audit))throw Error('Local audit verification failed; reset the sandbox.')
 const event={sequence:s.audit.length+1,at:now(),reference,action,detail,previous_hash:s.audit.at(-1)?.hash||'GENESIS'}
 s.audit.push({...event,hash:await digest(event)});s.audit_valid=true;return s
}
export async function freshWorkspace():Promise<Workspace>{
 const s:Workspace={mode:'browser-local deterministic sandbox',cases:fixtures.cases.map(c=>({...c,severity:c.severity as Case['severity'],status:'Open',analysis:null,revision:0})),findings:fixtures.findings.map(f=>({...f,severity:f.severity as Finding['severity'],status:'Open',proposal:null,revision:0})),policies:clone(fixtures.policies),audit:[],audit_valid:true}
 return addEvent(s,'SYSTEM','Sandbox initialized','Synthetic fixtures loaded. Advisory-only, local session.')
}
function checkOpen(status:Status){if(['Approved for human follow-up','Rejected','Escalated'].includes(status))throw Error('This item already has a final review decision.')}
function retrieve(policies:Policy[],tags:string[]){
 const hits=policies.map(p=>({p,score:p.tags.filter(t=>tags.includes(t)).length})).filter(x=>x.score).sort((a,b)=>b.score-a.score||a.p.id.localeCompare(b.p.id)).map(x=>x.p)
 return [...hits,...policies.filter(p=>p.id==='POL-04'&&!hits.some(h=>h.id===p.id))].slice(0,3)
}
export async function analyzeCase(state:Workspace,id:string){
 const s=clone(state),c=s.cases.find(x=>x.id===id);if(!c)throw Error('Unknown case.');checkOpen(c.status)
 const references=retrieve(s.policies,c.tags)
 const analysis:Analysis={mode:'Deterministic evidence baseline · no live LLM',summary:c.title+'. '+c.events.length+' synthetic observations require human verification.',recommendation:c.recommendation,evidence_ids:c.events.map(e=>e.id),policy_ids:references.map(p=>p.id),guardrails:['Read-only recommendation','Synthetic data only','No external tool execution','Human review required']}
 c.analysis=analysis;c.status='Awaiting review';c.revision++
 return addEvent(s,id,'Evidence analysis prepared',c.events.length+' observations · '+references.length+' policy references · no action executed.')
}
export async function proposeChange(state:Workspace,id:string){
 const s=clone(state),f=s.findings.find(x=>x.id===id);if(!f)throw Error('Unknown finding.');checkOpen(f.status)
 const candidate=f.candidate
 const checks=[{name:'Least-privilege fixture policy',passed:candidate.permissions.length===1&&candidate.permissions[0]==='read'},{name:'Human approval required',passed:candidate.review_required===true},{name:'Expected schema only',passed:Object.keys(candidate).sort().join(',')==='permissions,review_required'}]
 const gate=checks.every(c=>c.passed)
 f.proposal={mode:'Pre-authored fixture · deterministic validation',before:f.before,after:candidate,checks,gate_passed:gate,policy_ids:['POL-03','POL-05']}
 f.status=gate?'Awaiting review':'Gate blocked';f.revision++
 return addEvent(s,id,'Fixture proposal validated',checks.filter(c=>c.passed).length+'/'+checks.length+' checks passed · no repository write.')
}
export async function reviewItem(state:Workspace,kind:Kind,id:string,decision:Decision,reason:string,revision:number){
 const s=clone(state),item=kind==='case'?s.cases.find(x=>x.id===id):s.findings.find(x=>x.id===id)
 if(!item)throw Error('Unknown item.')
 const prepared='events' in item?item.analysis:item.proposal
 if(!prepared)throw Error('Prepare evidence or validate a proposal before review.')
 if(item.revision!==revision)throw Error('Review revision is stale. Refresh first.')
 if(item.status!=='Awaiting review'&&item.status!=='Gate blocked')throw Error('This item has already been reviewed.')
 if(decision==='approve'&&'gate_passed' in prepared&&!prepared.gate_passed)throw Error('Policy gate failed. Approval is blocked.')
 if(!(decision in decisions))throw Error('Invalid decision.')
 const note=reason.trim();if(note.length<3||note.length>240)throw Error('Enter a review reason of 3–240 characters.')
 item.review={decision,reason:note,role:'Demo reviewer (unauthenticated)',at:now()};item.status=decisions[decision];item.revision++
 return addEvent(s,id,'Review: '+decision,note+' | Advisory decision only; no action executed.')
}
export function metrics(s:Workspace){
 const items=[...s.cases,...s.findings]
 return {open:s.cases.filter(c=>c.status==='Open').length,high:s.cases.filter(c=>c.severity==='High').length,pending:items.filter(i=>i.status==='Awaiting review').length,blocked:s.findings.filter(f=>f.status==='Gate blocked').length,reviewed:items.filter(i=>Boolean(i.review)).length}
}
export async function loadLocal():Promise<Workspace>{
 try{const raw=localStorage.getItem(SESSION_KEY);if(raw){const state=JSON.parse(raw) as Workspace
 if(Array.isArray(state.cases)&&state.cases.length===fixtures.cases.length&&Array.isArray(state.findings)&&state.findings.length===fixtures.findings.length&&Array.isArray(state.policies)&&Array.isArray(state.audit)&&await verifyLedger(state.audit))return {...state,audit_valid:true}}}catch{/* storage unavailable or malformed */}
 return freshWorkspace()
}
export function saveLocal(s:Workspace){try{localStorage.setItem(SESSION_KEY,JSON.stringify(s))}catch{/* private mode; session continues in memory */}}
