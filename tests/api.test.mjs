import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

process.env.VITE_USE_MOCKS = 'false';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
const { api, ApiError, isMock } = await server.ssrLoadModule('/src/services/api.ts');
globalThis.window = new EventTarget();
const calls = [];
let handler;
globalThis.fetch = async (url, options) => { calls.push({url, options}); return handler(url, options); };
const ok = value => new Response(JSON.stringify(value), {status:200, headers:{'Content-Type':'application/json'}});
test.after(async () => { await server.close(); });
test('real mode requires explicit mock configuration', () => { assert.equal(isMock, false); });
test('login uses cookies and the documented JSON body', async () => {
 calls.length=0; handler=()=>ok({id:'u1', name:'Ana', email:'ana@example.com'});
 assert.equal((await api.login('ana@example.com','secret')).id,'u1');
 assert.equal(calls[0].options.credentials,'include');
 assert.deepEqual(JSON.parse(calls[0].options.body),{email:'ana@example.com',password:'secret'});
});
test('proposal creation excludes client-generated fields', async () => {
 calls.length=0; handler=()=>ok({id:'server'});
 await api.proposal({id:'local',number:'local',leadId:'lead-1',createdAt:'2026-01-01',value:2.5,status:'draft',sentAt:''},false);
 assert.match(calls[0].url,/\/leads\/lead-1\/proposals$/);
 assert.deepEqual(JSON.parse(calls[0].options.body),{value:2.5,status:'draft',sentAt:''});
});
test('CSV uses FormData without forcing Content-Type and returns report', async () => {
 calls.length=0; const report={total:2,imported:1,duplicates:0,errors:1,details:[{line:3,message:'invalid'}]}; handler=()=>ok(report);
 const file=new File(['nome\nAna'], 'leads.csv',{type:'text/csv'});
 assert.deepEqual(await api.import(file), report);
 assert.equal(calls[0].options.credentials,'include');
 assert.equal(calls[0].options.headers,undefined);
 assert.equal(calls[0].options.body.get('file').name,'leads.csv');
});
test('401 on a protected request expires session; 503 does not', async () => {
 let expired=0; const listener=()=>expired++; window.addEventListener('rr-session-expired',listener);
 handler=()=>new Response('{}',{status:401});
 await assert.rejects(api.activities('lead-1'), error=>error instanceof ApiError && error.status===401);
 assert.equal(expired,1);
 handler=()=>new Response('{}',{status:503});
 await assert.rejects(api.activities('lead-1'), error=>error instanceof ApiError && error.status===503);
 assert.equal(expired,1); window.removeEventListener('rr-session-expired',listener);
});
test('list failures are propagated and do not return partial totals', async () => {
 handler=url=>url.endsWith('/leads') ? new Response('{}',{status:413}) : ok([]);
 await assert.rejects(api.load(),error=>error instanceof ApiError && error.status===413);
});

test('organization creation sends only trimmed name with cookie credentials', async () => {
 calls.length=0;
 const organization={id:'org-1',name:'Minha empresa',role:'OWNER'};
 handler=()=>new Response(JSON.stringify(organization),{status:201,headers:{'Content-Type':'application/json'}});
 assert.deepEqual(await api.createOrganization('  Minha empresa  '),organization);
 assert.match(calls[0].url,/\/organizations$/);
 assert.equal(calls[0].options.method,'POST');
 assert.equal(calls[0].options.credentials,'include');
 assert.deepEqual(JSON.parse(calls[0].options.body),{name:'Minha empresa'});
});
test('organization name validation blocks empty and oversized names locally', async () => {
 calls.length=0;
 await assert.rejects(api.createOrganization('   '), error=>error instanceof ApiError && error.status===400);
 await assert.rejects(api.createOrganization('x'.repeat(121)), error=>error instanceof ApiError && error.status===400);
 assert.equal(calls.length,0);
});
test('organization creation preserves API error statuses and expires session only on 401', async () => {
 let expired=0; const listener=()=>expired++; window.addEventListener('rr-session-expired',listener);
 for (const status of [400,403,409,429,503,401]) {
   handler=()=>new Response(JSON.stringify({message:'backend message'}),{status});
   await assert.rejects(api.createOrganization('Minha empresa'),error=>error instanceof ApiError && error.status===status && error.message.includes('backend message'));
 }
 assert.equal(expired,1); window.removeEventListener('rr-session-expired',listener);
});

test('individual reads use authenticated resource endpoints', async () => {
 for (const [method, path] of [['getLead','leads'],['getTask','tasks'],['getProposal','proposals']]) {
  calls.length=0; handler=()=>ok({id:'item'});
  assert.deepEqual(await api[method]('item'),{id:'item'});
  assert.match(calls[0].url,new RegExp(`/${path}/item$`));
  assert.equal(calls[0].options.credentials,'include');
 }
});
test('DELETE accepts empty 204 and propagates inaccessible and invalid resources', async () => {
 for (const [method,path] of [['deleteLead','leads'],['deleteTask','tasks'],['deleteProposal','proposals']]) {
  calls.length=0; handler=()=>new Response(null,{status:204});
  assert.equal(await api[method]('item'),undefined);
  assert.match(calls[0].url,new RegExp(`/${path}/item$`)); assert.equal(calls[0].options.method,'DELETE'); assert.equal(calls[0].options.credentials,'include');
  for(const status of [400,404]) {handler=()=>new Response('{}',{status});await assert.rejects(api[method]('item'),e=>e instanceof ApiError && e.status===status);}
 }
});
test('individual lead read propagates network error', async () => {
 handler=()=>{throw new TypeError('network');};
 await assert.rejects(api.getLead('item'),e=>e instanceof ApiError && e.status===0);
});
test('organization listing and current read use distinct endpoints and preserve inactive statuses', async () => {
 const inactive={id:'org-1',name:'Org',role:'MEMBER',membershipStatus:'inactive',organizationStatus:'active'};
 calls.length=0;handler=()=>ok([inactive]);assert.deepEqual(await api.organizations(),[inactive]);assert.match(calls[0].url,/\/organizations$/);
 const current={id:'org-2',name:'Org 2',role:'OWNER',organizationStatus:'active'};
 calls.length=0;handler=()=>ok(current);assert.deepEqual(await api.currentOrganization(),current);assert.match(calls[0].url,/\/organizations\/current$/);
 for(const status of [403,409,503]) {handler=()=>new Response('{}',{status});await assert.rejects(api.currentOrganization(),e=>e instanceof ApiError && e.status===status);}
});
test('deletion confirmation explicitly explains cascade and disables actions while pending', async () => {
 const React=await import('react');const {renderToStaticMarkup}=await import('react-dom/server');
 const {DeleteConfirmation}=await server.ssrLoadModule('/src/components/DeleteResource.tsx');
 const html=renderToStaticMarkup(React.createElement(DeleteConfirmation,{kind:'lead',name:'Teste',busy:true,error:'',onCancel:()=>{},onConfirm:()=>{}}));
 assert.match(html,/tarefas, propostas e atividades/);assert.match(html,/permanentemente/);assert.match(html,/Excluindo/);assert.equal((html.match(/disabled=""/g)||[]).length,2);
});
