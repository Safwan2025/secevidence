import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, CornerDownLeft, Search, X, type LucideIcon } from 'lucide-react'
export type CommandItem={id:string;title:string;description:string;group:string;Icon:LucideIcon;run:()=>void}
export default function CommandPalette({open,items,onClose}:{open:boolean;items:CommandItem[];onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null)
 const [query,setQuery]=useState(''),[active,setActive]=useState(0)
 const results=useMemo(()=>{const q=query.trim().toLowerCase();return items.filter(item=>[item.title,item.description,item.group].join(' ').toLowerCase().includes(q)).slice(0,12)},[items,query])
 useEffect(()=>{const dialog=ref.current;if(open&&!dialog?.open){setQuery('');setActive(0);dialog?.showModal();input.current?.focus()}else if(!open&&dialog?.open)dialog.close()},[open])
 function choose(item:CommandItem){onClose();item.run()}
 return <dialog className="command-dialog" ref={ref} aria-labelledby="command-title" onCancel={e=>{e.preventDefault();onClose()}}>
  <h2 className="sr-only" id="command-title">Search workspace</h2>
  <div className="command-search"><Search size={23}/><input ref={input} aria-label="Search pages, cases and findings" placeholder="Find a page, case or finding…" value={query} onChange={e=>{setQuery(e.target.value);setActive(0)}} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setActive(i=>Math.max(0,Math.min(i+1,results.length-1)))}else if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(0,i-1))}else if(e.key==='Enter'&&results[active]){e.preventDefault();choose(results[active])}}}/><button className="icon-button" aria-label="Close search" onClick={onClose}><X size={18}/></button></div>
  <div className="command-results" aria-live="polite">
   {results.length?results.map((item,i)=><button type="button" className={'command-result '+(i===active?'highlighted':'')} key={item.id} onMouseEnter={()=>setActive(i)} onClick={()=>choose(item)}><span className="command-result-icon"><item.Icon size={19}/></span><span className="command-result-copy"><strong>{item.title}</strong><small>{item.description}</small></span><span className="command-result-group">{item.group}</span><ArrowRight size={16}/></button>):<div className="command-no-results"><Search size={24}/><strong>No matching items</strong><span>Try a page name or a case reference.</span></div>}
  </div><div className="command-footer"><span><kbd><ArrowUp size={12}/></kbd><kbd><ArrowDown size={12}/></kbd> Navigate</span><span><kbd><CornerDownLeft size={12}/></kbd> Open</span><span><kbd>Esc</kbd> Close</span></div>
 </dialog>
}
