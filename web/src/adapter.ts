import { analyzeCase,freshWorkspace,loadLocal,proposeChange,reviewItem,saveLocal } from './engine'
import type { Decision,Kind,Workspace } from './types'
const remote=import.meta.env.VITE_USE_API==='1'
let operatorToken=''
export function setOperatorToken(token:string){operatorToken=remote?token:''}
export function operatorHeaders():Record<string,string>{return operatorToken?{Authorization:'Bearer '+operatorToken}:{}}
async function request(path:string,body?:unknown):Promise<Workspace>{
 const res=await fetch('/api/'+path,body===undefined?{headers:operatorHeaders()}:{method:'POST',headers:{'Content-Type':'application/json',...operatorHeaders()},body:JSON.stringify(body)})
 if(!res.ok){const err=await res.json().catch(()=>({detail:'API request failed.'}));throw Error(typeof err.detail==='string'?err.detail:'API request failed.')}
 return res.json()
}
export const isApi=remote
export async function getWorkspace(){return remote?request('workspace'):loadLocal()}
export async function analyze(s:Workspace,id:string){if(remote){await request('cases/'+id+'/analyze',{});return request('workspace')}return analyzeCase(s,id)}
export async function propose(s:Workspace,id:string){if(remote){await request('findings/'+id+'/propose',{});return request('workspace')}return proposeChange(s,id)}
export async function review(s:Workspace,kind:Kind,id:string,decision:Decision,reason:string,revision:number){if(remote){await request('review/'+kind+'/'+id,{decision,reason,revision});return request('workspace')}return reviewItem(s,kind,id,decision,reason,revision)}
export async function reset(){if(remote)throw Error('Restart the local FastAPI process to reset backend mode.');return freshWorkspace()}
export function persist(s:Workspace){if(!remote)saveLocal(s)}
