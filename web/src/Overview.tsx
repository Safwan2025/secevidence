import { useState } from 'react'
import { Activity, ArrowRight, ArrowUpRight, CheckCircle2, ChevronRight, ClipboardCheck, Clock3, FileSearch, GitPullRequest, Globe2, Layers3, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react'
import { Badge, HelpTip, Panel, Severity, StatusBadge } from './components'
import type { View, Workspace } from './types'

type Props={state:Workspace;go:(view:View)=>void;openCase:(id:string)=>void;openFinding:(id:string)=>void}
export default function Overview({state,go,openCase,openFinding}:Props){
 const [filter,setFilter]=useState('All')
 const work=[...state.cases,...state.findings],total=work.length
 const stages=[
  {label:'Not started',count:work.filter(i=>!i.review&&i.status==='Open').length,color:'#8d8aee'},
  {label:'Awaiting review',count:work.filter(i=>!i.review&&i.status==='Awaiting review').length,color:'#f7c47c'},
  {label:'Gate blocked',count:work.filter(i=>!i.review&&i.status==='Gate blocked').length,color:'#f3899c'},
  {label:'Decision recorded',count:work.filter(i=>!!i.review).length,color:'#58dcc1'}
 ]
 const reviewed=stages[3].count, pct=total?Math.round(reviewed/total*100):0
 let offset=0
 const segments=stages.map(s=>{const start=offset;offset+=total?s.count/total*100:0;return s.color+' '+start+'% '+offset+'%'})
 const cases=state.cases.filter(c=>filter==='All'||filter==='High'&&c.severity==='High'||filter==='Review'&&c.status==='Awaiting review')
 const stats=[
  {label:'Investigation cases',value:state.cases.length,info:'Synthetic security cases',Icon:FileSearch,tone:'violet',target:'investigations'},
  {label:'High severity',value:state.cases.filter(c=>c.severity==='High').length,info:'Investigation priorities',Icon:ShieldAlert,tone:'rose',target:'investigations'},
  {label:'Awaiting review',value:stages[1].count,info:'Across all work items',Icon:Clock3,tone:'amber',target:'investigations'},
  {label:'Audit events',value:state.audit.length,info:state.audit_valid?'Integrity verified':'Integrity unverified',Icon:ClipboardCheck,tone:'teal',target:'audit'}
 ] as const
 const latest=[...state.audit].reverse().slice(0,4)
 return <div className="studio-dashboard">
  <header className="dashboard-heading">
   <div><div className="dashboard-eyebrow"><span className="dashboard-dot"/> Security engineering workspace</div><h1>Security operations<span>.</span></h1><p>Evidence, secure delivery and human decisions in one workspace.</p></div>
   <div className="dashboard-header-actions"><Badge><Layers3 size={14}/> Synthetic sandbox</Badge><button className="button primary" onClick={()=>openCase(state.cases[0].id)}>Start investigation <ArrowRight size={17}/></button></div>
  </header>
  <div className="dashboard-feature-grid">
   <section className="workflow-feature" aria-label="Workflow completion">
    <div className="feature-top"><div><div className="feature-kicker"><Activity size={17}/> WORKFLOW STATUS</div><h2>Every decision,<br/>accountable.</h2><p>Follow each work item from initial evidence through a recorded human decision.</p></div><HelpTip label="Workflow completion">The chart reflects exclusively the current synthetic cases and delivery findings, not real customer telemetry.</HelpTip></div>
    <div className="feature-chart"><div className="workflow-ring" role="img" aria-label={reviewed+' of '+total+' decisions recorded'} style={{background:'conic-gradient('+segments.join(',')+')'}}><div><strong>{pct}<small>%</small></strong><span>reviewed</span><em>{reviewed} of {total} items</em></div></div><div className="workflow-legend">{stages.map(s=><div key={s.label}><i style={{background:s.color}}/><span>{s.label}</span><strong>{s.count}</strong></div>)}</div></div>
    <div className="feature-footer"><span><ShieldCheck size={17}/> Human-in-the-loop by design</span><button onClick={()=>go('audit')}>View audit trail <ArrowUpRight size={16}/></button></div>
   </section>
   <section className="live-feature">
    <div className="live-feature-label"><span><Globe2 size={21}/></span><Badge tone="info">Public intelligence</Badge></div>
    <h2>Beyond the sandbox.</h2><p>Explore official CISA KEV records, a source-grounded real-model briefing, and the engineering evidence behind the API.</p>
    <div className="live-feature-flow" aria-label="Intelligence integration"><div><Globe2 size={21}/><span>Public<br/>data</span></div><span className="flow-line"/><div><Sparkles size={21}/><span>Real<br/>LLM</span></div><span className="flow-line"/><div><ShieldCheck size={21}/><span>Verified<br/>sources</span></div></div>
    <button className="live-feature-button" onClick={()=>go('live')}>Open live intelligence <ArrowUpRight size={18}/></button>
   </section>
  </div>
  <div className="dashboard-stat-grid">{stats.map(({label,value,info,Icon,tone,target})=><button key={label} className={'dashboard-stat '+tone} onClick={()=>go(target)}><span className="dashboard-stat-top"><span className="stat-icon"><Icon size={20}/></span><ArrowUpRight size={16}/></span><span className="stat-value">{value}</span><strong>{label}</strong><small>{info}</small></button>)}</div>
  <div className="dashboard-content-grid">
   <Panel title="Investigation queue" help="Select a synthetic case to inspect its observations, associated policy and a human-reviewed recommendation." extra={<button className="text-button" onClick={()=>go('investigations')}>View all <ChevronRight size={16}/></button>} className="dashboard-queue">
    <div className="dashboard-filter" aria-label="Filter investigations">{['All','High','Review'].map(f=><button key={f} aria-pressed={filter===f} className={filter===f?'selected':''} onClick={()=>setFilter(f)}>{f==='All'?'All cases':f==='High'?'High severity':'Awaiting review'}</button>)}</div>
    <div className="dashboard-case-list">{cases.length?cases.map(c=><button className="dashboard-case" key={c.id} onClick={()=>openCase(c.id)}><span className={'case-symbol '+c.severity.toLowerCase()}><ShieldAlert size={20}/></span><span className="dashboard-case-copy"><strong>{c.title}</strong><small>{c.id} · {c.source}</small></span><span className="dashboard-case-status"><Severity level={c.severity}/><StatusBadge status={c.status}/></span><ChevronRight className="case-chevron" size={18}/></button>):<div className="dashboard-empty"><CheckCircle2 size={24}/><span>No cases match this filter.</span></div>}</div>
   </Panel>
   <Panel title="Severity breakdown" help="Counts are based on the synthetic investigation queue." className="dashboard-severity">
    <div className="severity-chart"><div className="severity-total"><strong>{state.cases.length}</strong><span>Total cases</span></div>{(['High','Medium','Low'] as const).map(s=>{const n=state.cases.filter(c=>c.severity===s).length;return <div key={s} className="severity-row"><span><i className={'severity-dot '+s.toLowerCase()}/>{s}</span><div className="severity-track"><div className={s.toLowerCase()} style={{width:state.cases.length?n/state.cases.length*100+'%':'0%'}}/></div><strong>{n}</strong></div>})}</div>
    <div className="severity-footer"><ShieldAlert size={18}/><span>Prioritize high-severity investigations, then verify the source evidence.</span></div>
   </Panel>
   <Panel title="Secure delivery" help="Review fictional configuration changes and validation checks without writing to a real repository." extra={<button className="text-button" onClick={()=>go('delivery')}>View queue <ChevronRight size={16}/></button>} className="dashboard-delivery">
    <div className="dashboard-finding-grid">{state.findings.map(f=><button key={f.id} onClick={()=>openFinding(f.id)} className="dashboard-finding"><div><span className="finding-icon"><GitPullRequest size={20}/></span><Severity level={f.severity}/></div><small>{f.id} · {f.repo}</small><strong>{f.title}</strong><div><StatusBadge status={f.status}/><ArrowRight size={16}/></div></button>)}</div>
   </Panel>
   <Panel title="Recent activity" extra={<button className="text-button" onClick={()=>go('audit')}>Audit trail <ChevronRight size={16}/></button>} className="dashboard-activity"><div className="activity-feed">{latest.length?latest.map(a=><div key={a.sequence}><span className="activity-icon"><Activity size={17}/></span><span><strong>{a.action}</strong><small>{a.reference} · {a.detail}</small></span></div>):<p>No audit events yet.</p>}</div><div className="audit-integrity"><ShieldCheck size={19}/>{state.audit_valid?'Audit chain verified':'Audit chain requires verification'}</div></Panel>
  </div>
 </div>
}
