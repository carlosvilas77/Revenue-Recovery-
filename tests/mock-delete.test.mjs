import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
process.env.VITE_USE_MOCKS='true';
const server=await createServer({server:{middlewareMode:true},appType:'custom',logLevel:'silent'});
const {api}=await server.ssrLoadModule('/src/services/api.ts');
const {initial}=await server.ssrLoadModule('/src/mocks/data.ts');
const memory=new Map();globalThis.localStorage={getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value)};
test.after(async()=>server.close());
test('mock lead deletion cascades only related records', async()=>{
 const seed=structuredClone(initial); seed.tasks.push({id:'other',title:'Other',leadId:'other-lead',owner:'',dueDate:'2026-01-01',priority:'low',completed:false});
 memory.set('revenue-recovery-demo-v1',JSON.stringify(seed));
 const id=seed.leads[0].id;await api.deleteLead(id);const result=await api.load();
 assert.equal(result.leads.some(x=>x.id===id),false);assert.equal(result.tasks.some(x=>x.leadId===id),false);assert.equal(result.proposals.some(x=>x.leadId===id),false);assert.equal(result.activities.some(x=>x.leadId===id),false);assert.equal(result.tasks.some(x=>x.id==='other'),true);
});
