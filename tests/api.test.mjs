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
test('invitation inbox and organization invitation management use documented cookie endpoints', async () => {
 const received=[{id:'invite-1',organization_id:'org-1',organization_name:'Empresa Exemplo',role:'USER',created_at:'2026-12-01T12:00:00Z',expires_at:'2026-12-08T12:00:00Z'}];
 calls.length=0;handler=()=>ok(received);assert.deepEqual(await api.receivedInvitations(),received);assert.match(calls[0].url,/\/organizations\/invitations$/);assert.equal(calls[0].options.credentials,'include');
 calls.length=0;handler=()=>ok({organization_id:'org-1',organization_name:'Empresa Exemplo',role:'USER'});await api.acceptInvitation('invite-1');assert.match(calls[0].url,/\/organizations\/invitations\/invite-1\/accept$/);assert.equal(calls[0].options.method,'POST');assert.equal(calls[0].options.body,undefined);assert.equal(calls[0].options.credentials,'include');
 calls.length=0;handler=()=>new Response(null,{status:204});assert.equal(await api.declineInvitation('invite-1'),undefined);assert.match(calls[0].url,/\/organizations\/invitations\/invite-1\/decline$/);
 calls.length=0;handler=()=>ok([{id:'invite-2',email:'pessoa@example.com',role:'ADMIN',invitedBy:'Admin',createdAt:'2026-12-01T12:00:00Z',expiresAt:'2026-12-08T12:00:00Z'}]);assert.equal((await api.sentInvitations()).length,1);assert.match(calls[0].url,/\/organizations\/current\/invitations$/);
 calls.length=0;handler=()=>new Response(JSON.stringify({id:'invite-3',email:'pessoa@example.com',role:'USER',expiresAt:'2026-12-08T12:00:00Z',status:'pending'}),{status:201});await api.createInvitation(' pessoa@example.com ','USER');assert.deepEqual(JSON.parse(calls[0].options.body),{email:'pessoa@example.com',role:'USER'});assert.equal(calls[0].options.credentials,'include');
 calls.length=0;handler=()=>new Response(null,{status:204});assert.equal(await api.cancelInvitation('invite-3'),undefined);assert.match(calls[0].url,/\/organizations\/current\/invitations\/invite-3$/);assert.equal(calls[0].options.method,'DELETE');
});
test('invitation API keeps actionable HTTP statuses and handles 204 without parsing JSON', async () => {
 for(const [operation,status] of [[()=>api.acceptInvitation('id'),409],[()=>api.createInvitation('a@example.com','USER'),409],[()=>api.cancelInvitation('id'),403],[()=>api.receivedInvitations(),503]]) {handler=()=>new Response(JSON.stringify({message:'backend detail'}),{status});await assert.rejects(operation(),error=>error instanceof ApiError&&error.status===status&&error.message.includes('backend detail'));}
 handler=()=>new Response(null,{status:204});assert.equal(await api.declineInvitation('id'),undefined);
});
test('organization member endpoints paginate, send only role, and accept a 204 removal', async () => {
 const page={total:60,activeCount:58,page:2,pageSize:50,members:[{userId:'member-1',name:'Ana Silva',email:'ana@example.com',role:'USER',status:'active',joinedAt:'2026-12-01T12:00:00Z'}]};
 calls.length=0;handler=()=>ok(page);assert.deepEqual(await api.organizationMembers(2,50),page);assert.match(calls[0].url,/\/organizations\/current\/members\?page=2&pageSize=50$/);assert.equal(calls[0].options.credentials,'include');
 calls.length=0;handler=()=>ok({userId:'member-1',role:'ADMIN',status:'active'});await api.updateOrganizationMemberRole('member-1','ADMIN');assert.match(calls[0].url,/\/organizations\/current\/members\/member-1\/role$/);assert.equal(calls[0].options.method,'PATCH');assert.deepEqual(JSON.parse(calls[0].options.body),{role:'ADMIN'});assert.equal(calls[0].options.credentials,'include');
 calls.length=0;handler=()=>new Response(null,{status:204});assert.equal(await api.removeOrganizationMember('member-1'),undefined);assert.match(calls[0].url,/\/organizations\/current\/members\/member-1$/);assert.equal(calls[0].options.method,'DELETE');assert.equal(calls[0].options.credentials,'include');
});
test('member mutation preserves permission, missing-link, and service errors', async () => {
 for(const status of [401,403,404,429,503]) {handler=()=>new Response(JSON.stringify({message:'member operation error'}),{status});await assert.rejects(api.updateOrganizationMemberRole('member-1','USER'),error=>error instanceof ApiError&&error.status===status&&error.message.includes('member operation error'));}
});
test('deletion confirmation explicitly explains cascade and disables actions while pending', async () => {
 const React=await import('react');const {renderToStaticMarkup}=await import('react-dom/server');
 const {DeleteConfirmation}=await server.ssrLoadModule('/src/components/DeleteResource.tsx');
 const html=renderToStaticMarkup(React.createElement(DeleteConfirmation,{kind:'lead',name:'Teste',busy:true,error:'',onCancel:()=>{},onConfirm:()=>{}}));
 assert.match(html,/tarefas, propostas e atividades/);assert.match(html,/permanentemente/);assert.match(html,/Excluindo/);assert.equal((html.match(/disabled=""/g)||[]).length,2);
});
