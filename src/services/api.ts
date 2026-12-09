import type { Activity, CreatedOrganization, CurrentOrganization, OrganizationMembership, ReceivedInvitation, SentInvitation, InvitationCreated, ImportReport, Lead, Proposal, Rules, Store, Task, User } from "../types";
import { initial } from "../mocks/data";
import type { OrganizationMember, OrganizationMemberRoleUpdate, OrganizationMembersPage } from "../types";
export const isMock = import.meta.env.VITE_USE_MOCKS === "true";
const base = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
const key = "revenue-recovery-demo-v1";
let demoMembers: OrganizationMember[] = [
  { userId: "demo-user", name: "Ana Carolina", email: "ana@empresa.com.br", role: "OWNER", status: "active", joinedAt: "2025-01-08T12:00:00.000Z" },
  { userId: "demo-admin", name: "Marcos Lima", email: "marcos@empresa.com.br", role: "ADMIN", status: "active", joinedAt: "2025-02-14T12:00:00.000Z" },
  { userId: "demo-sales", name: "Juliana Costa", email: "juliana@empresa.com.br", role: "USER", status: "active", joinedAt: "2025-03-02T12:00:00.000Z" },
];
function read(): Store { try { return JSON.parse(localStorage.getItem(key) || "null") as Store || structuredClone(initial); } catch { return structuredClone(initial); } }
function write(s: Store) { localStorage.setItem(key, JSON.stringify(s)); }
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); this.name = "ApiError"; } }
const messages: Record<number,string> = {400:"Dados inválidos. Confira as informações enviadas.",401:"Sessão ou credenciais inválidas. Entre novamente.",403:"Acesso negado. Verifique suas permissões e o vínculo com a organização.",404:"Registro ou serviço não encontrado.",409:"Há um conflito nos vínculos da conta. A seleção entre organizações ainda não está disponível.",413:"O limite de registros ou de tamanho do arquivo foi excedido.",429:"Muitas tentativas. Aguarde e tente novamente.",503:"Serviço temporariamente indisponível. Tente novamente mais tarde."};
async function request<T>(path:string, options:RequestInit={}):Promise<T> {
  let response:Response;
  try { response = await fetch(`${base}${path}`, {...options, credentials:"include", headers:options.body instanceof FormData ? options.headers : {"Content-Type":"application/json",...options.headers}}); }
  catch { throw new ApiError(0,"Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."); }
  if (!response.ok) {
    let detail="";
    try { const body=await response.json() as {message?:unknown;error?:unknown;details?:unknown}; detail=[body.message,body.error,body.details].filter((v):v is string=>typeof v==="string" && !!v).join(" · "); } catch { /* resposta sem JSON */ }
    if(response.status===401 && path!=="/auth/login" && path!=="/auth/me") window.dispatchEvent(new Event("rr-session-expired"));
    throw new ApiError(response.status,[messages[response.status] || `Erro ${response.status}.`,detail].filter(Boolean).join(" "));
  }
  if(response.status===204) return undefined as T;
  return response.json() as Promise<T>;
}
const json=(method:string,data:unknown):RequestInit=>({method,body:JSON.stringify(data)});
export const api={
 register:async(input:{name:string;email:string;password:string;passwordConfirmation:string}):Promise<User>=>{if(isMock)throw new ApiError(501,"Cadastro disponível somente com a API.");return request<User>("/auth/create",json("POST",input));}, login:async(email:string,password:string):Promise<User>=>isMock?{id:"demo-user",name:"Ana Carolina",email}:request<User>("/auth/login",json("POST",{email,password})),
 me:async():Promise<User>=>isMock?{id:"demo-user",name:"Ana Carolina",email:"ana@empresa.com.br"}:request<User>("/auth/me"),
 logout:async()=>{if(!isMock) await request("/auth/logout",{method:"POST"});},
 createOrganization:async(name:string):Promise<CreatedOrganization>=>{
  const trimmed=name.trim();
  if (!trimmed || trimmed.length>120) throw new ApiError(400,"Informe um nome de 1 a 120 caracteres.");
  if (isMock) throw new ApiError(409,"A organiza\u00e7\u00e3o de demonstra\u00e7\u00e3o j\u00e1 est\u00e1 dispon\u00edvel.");
  return request<CreatedOrganization>("/organizations",json("POST",{name:trimmed}));
 },
 organizations:async():Promise<OrganizationMembership[]>=>isMock?[{id:"demo-org",name:"Organiza\u00e7\u00e3o de demonstra\u00e7\u00e3o",role:"OWNER",membershipStatus:"active",organizationStatus:"active"}]:request<OrganizationMembership[]>("/organizations"),
 currentOrganization:async():Promise<CurrentOrganization>=>isMock?{id:"demo-org",name:"Organiza\u00e7\u00e3o de demonstra\u00e7\u00e3o",role:"OWNER",organizationStatus:"active"}:request<CurrentOrganization>("/organizations/current"), receivedInvitations:async():Promise<ReceivedInvitation[]>=>isMock?[]:request<ReceivedInvitation[]>("/organizations/invitations"),
 organizationMembers:async(page=1,pageSize=50):Promise<OrganizationMembersPage>=>{
  const safePage=Math.max(1,Math.floor(page)),safeSize=Math.min(100,Math.max(1,Math.floor(pageSize)));
  if(isMock){const activeCount=demoMembers.filter(member=>member.status.toLowerCase()==="active").length;return {total:demoMembers.length,activeCount,page:safePage,pageSize:safeSize,members:structuredClone(demoMembers.slice((safePage-1)*safeSize,safePage*safeSize))};}
  return request<OrganizationMembersPage>(`/organizations/current/members?page=${safePage}&pageSize=${safeSize}`);
 },
 updateOrganizationMemberRole:async(userId:string,role:"ADMIN"|"USER"):Promise<OrganizationMemberRoleUpdate>=>{
  if(isMock){const member=demoMembers.find(item=>item.userId===userId&&item.status.toLowerCase()==="active");if(!member)throw new ApiError(404,"Vínculo ativo não encontrado.");if(member.role==="OWNER")throw new ApiError(403,"Ação não permitida para este perfil ou membro.");member.role=role;return {userId,role,status:member.status};}
  return request<OrganizationMemberRoleUpdate>(`/organizations/current/members/${encodeURIComponent(userId)}/role`,json("PATCH",{role}));
 },
 removeOrganizationMember:async(userId:string):Promise<void>=>{
  if(isMock){const member=demoMembers.find(item=>item.userId===userId&&item.status.toLowerCase()==="active");if(!member)throw new ApiError(404,"Vínculo ativo não encontrado.");if(member.role==="OWNER")throw new ApiError(403,"Ação não permitida para este perfil ou membro.");member.status="inactive";return;}
  return request<void>(`/organizations/current/members/${encodeURIComponent(userId)}`,{method:"DELETE"});
 },
 acceptInvitation:async(id:string)=>{if(isMock)throw new ApiError(501,"Convites não são simulados no modo demonstração.");return request<{organization_id:string;organization_name:string;role:string}>(`/organizations/invitations/${encodeURIComponent(id)}/accept`,{method:"POST"});},
 declineInvitation:async(id:string)=>{if(isMock)throw new ApiError(501,"Convites não são simulados no modo demonstração.");return request<void>(`/organizations/invitations/${encodeURIComponent(id)}/decline`,{method:"POST"});},
 sentInvitations:async():Promise<SentInvitation[]>=>isMock?[]:request<SentInvitation[]>("/organizations/current/invitations"),
 createInvitation:async(email:string,role:"USER"|"ADMIN"):Promise<InvitationCreated>=>{if(isMock)throw new ApiError(501,"Convites não são simulados no modo demonstração.");return request<InvitationCreated>("/organizations/current/invitations",json("POST",{email:email.trim(),role}));},
 cancelInvitation:async(id:string)=>{if(isMock)throw new ApiError(501,"Convites não são simulados no modo demonstração.");return request<void>(`/organizations/current/invitations/${encodeURIComponent(id)}`,{method:"DELETE"});},
 getLead:async(id:string):Promise<Lead>=>{if(!isMock)return request<Lead>(`/leads/${id}`);const item=read().leads.find(x=>x.id===id);if(!item)throw new ApiError(404,"Lead n\u00e3o encontrado.");return item;},
 getTask:async(id:string):Promise<Task>=>{if(!isMock)return request<Task>(`/tasks/${id}`);const item=read().tasks.find(x=>x.id===id);if(!item)throw new ApiError(404,"Tarefa n\u00e3o encontrada.");return item;},
 getProposal:async(id:string):Promise<Proposal>=>{if(!isMock)return request<Proposal>(`/proposals/${id}`);const item=read().proposals.find(x=>x.id===id);if(!item)throw new ApiError(404,"Proposta n\u00e3o encontrada.");return item;},
 deleteLead:async(id:string)=>{if(!isMock)return request<void>(`/leads/${id}`,{method:"DELETE"});const s=read();if(!s.leads.some(x=>x.id===id))throw new ApiError(404,"Lead n\u00e3o encontrado.");s.leads=s.leads.filter(x=>x.id!==id);s.tasks=s.tasks.filter(x=>x.leadId!==id);s.proposals=s.proposals.filter(x=>x.leadId!==id);s.activities=s.activities.filter(x=>x.leadId!==id);write(s);},
 deleteTask:async(id:string)=>{if(!isMock)return request<void>(`/tasks/${id}`,{method:"DELETE"});const s=read();if(!s.tasks.some(x=>x.id===id))throw new ApiError(404,"Tarefa n\u00e3o encontrada.");s.tasks=s.tasks.filter(x=>x.id!==id);write(s);},
 deleteProposal:async(id:string)=>{if(!isMock)return request<void>(`/proposals/${id}`,{method:"DELETE"});const s=read();if(!s.proposals.some(x=>x.id===id))throw new ApiError(404,"Proposta n\u00e3o encontrada.");s.proposals=s.proposals.filter(x=>x.id!==id);write(s);},
 load:async():Promise<Store>=>{if(isMock)return read(); const [leads,tasks,proposals,rules]=await Promise.all([request<Lead[]>("/leads"),request<Task[]>("/tasks"),request<Proposal[]>("/proposals"),request<Rules>("/settings/recovery-rules")]); return {leads,tasks,proposals,rules,activities:[]};},
 lead:async(lead:Lead,existing:boolean)=>{if(isMock){const s=read();s.leads=existing?s.leads.map(x=>x.id===lead.id?lead:x):[lead,...s.leads];write(s);}else{const {id,lastActivity,...payload}=lead;await request(existing?`/leads/${id}`:"/leads",json(existing?"PATCH":"POST",payload));}},
 task:async(task:Task,existing:boolean)=>{if(isMock){const s=read();s.tasks=existing?s.tasks.map(x=>x.id===task.id?task:x):[task,...s.tasks];write(s);}else{const {id,...payload}=task;await request(existing?`/tasks/${id}`:"/tasks",json(existing?"PATCH":"POST",payload));}},
 proposal:async(p:Proposal,existing:boolean)=>{if(isMock){const s=read();s.proposals=existing?s.proposals.map(x=>x.id===p.id?p:x):[p,...s.proposals];write(s);}else{const payload=existing?{leadId:p.leadId,value:p.value,status:p.status,sentAt:p.sentAt}:{value:p.value,status:p.status,sentAt:p.sentAt};await request(existing?`/proposals/${p.id}`:`/leads/${p.leadId}/proposals`,json(existing?"PATCH":"POST",payload));}},
 activity:async(a:Activity)=>{if(isMock){const s=read();s.activities=[a,...s.activities];write(s);}else await request(`/leads/${a.leadId}/activities`,json("POST",{type:a.type,text:a.text}));},
 activities:async(id:string)=>isMock?read().activities.filter(a=>a.leadId===id):request<Activity[]>(`/leads/${id}/activities`),
 rules:async(r:Rules)=>{if(isMock){const s=read();s.rules=r;write(s);}else await request("/settings/recovery-rules",json("PUT",r));},
 import:async(file:File):Promise<ImportReport>=>{
  if(!isMock){const data=new FormData();data.append("file",file);return request<ImportReport>("/leads/import",{method:"POST",body:data});}
  const text=await file.text();const lines=text.split(/\r?\n/).filter(Boolean);const headers=lines.shift()?.split(",").map(x=>x.trim().toLowerCase())||[];if(!headers.includes("nome"))throw new Error("O CSV precisa conter a coluna nome.");
  const s=read();const report:ImportReport={total:lines.length,imported:0,duplicates:0,errors:0,details:[]};
  for(const [index,line] of lines.entries()){const fields=line.split(",");const get=(name:string)=>fields[headers.indexOf(name)]?.trim()||"";if(get("nome")){s.leads.unshift({id:crypto.randomUUID(),name:get("nome"),company:get("empresa"),phone:get("telefone"),email:get("email"),source:"csv",stage:"new",value:Number(get("valor"))||0,owner:get("responsavel")||"Não atribuído",lastActivity:new Date().toISOString().slice(0,10),priority:"medium",interest:"",description:""});report.imported++;}else{report.errors++;report.details.push({line:index+2,message:"Nome obrigatório"});}}
  write(s);return report;
 }
};


