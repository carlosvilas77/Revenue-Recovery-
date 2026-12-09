import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus } from "lucide-react";
import { useData } from "../components/context";
import { Badge, Empty, Modal, PageHead } from "../components/ui";
import { LeadForm, ProposalForm, TaskForm } from "../components/forms";
import { DeleteResource } from "../components/DeleteResource";
import { OrganizationList } from "../components/OrganizationList";
import { OrganizationMembers } from "../components/OrganizationMembers";
import { api, ApiError } from "../services/api";
import { date, money, priorities, sources, stages, uid } from "../utils";
import type { Activity, CurrentOrganization, Lead, Rules } from "../types";
export function LeadDetail() {
  const { id = "" } = useParams();
  const { data, refresh, notify } = useData();
  const navigate = useNavigate();
  const [lead, setLead] = useState<Lead | null>(null);
  const [leadLoading, setLeadLoading] = useState(true);
  const [leadError, setLeadError] = useState("");
  const [leadAttempt, setLeadAttempt] = useState(0);
  useEffect(() => {
    let live = true; setLead(null); setLeadLoading(true); setLeadError("");
    api.getLead(id).then(value => {if (live) setLead(value);}).catch((e: unknown) => {if (live) setLeadError(e instanceof Error ? e.message : "Erro ao carregar o lead.");}).finally(() => {if (live) setLeadLoading(false);});
    return () => {live = false;};
  }, [id, data.leads, leadAttempt]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [mode, setMode] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activityError, setActivityError] = useState("");
  function loadActivities() {
    setActivitiesLoading(true); setActivityError("");
    return api.activities(id).then(setActivities).catch((e: unknown) => { setActivityError(e instanceof Error ? e.message : "Erro ao carregar atividades"); }).finally(() => setActivitiesLoading(false));
  }
  useEffect(() => { void loadActivities(); }, [id]);
  async function add(e: FormEvent) {
    e.preventDefault();
    try {
      const a = {
        id: uid(),
        leadId: id,
        type: mode,
        text,
        date: new Date().toISOString(),
      };
      await api.activity(a);
      setActivities(await api.activities(id));
      await refresh();
      setText("");
      setMode("");
      notify("Atividade registrada.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao salvar");
    }
  }
  if (leadLoading) return <Empty text="Carregando lead..." />;
  if (leadError || !lead) return <div className="panel error-panel" role="alert"><h2>Não foi possível carregar o lead</h2><p>{leadError || "Lead indisponível."}</p><button className="btn" onClick={() => setLeadAttempt(n => n + 1)}>Tentar novamente</button> <Link className="btn" to="/leads">Voltar para leads</Link></div>;
  return (
    <>
      <Link className="back" to="/leads">
        <ArrowLeft size={16} /> Voltar para leads
      </Link>
      <PageHead
        eyebrow="DETALHES DO LEAD"
        title={lead.name}
        description={`${lead.company || "Empresa não informada"} · ${sources[lead.source]}`}
        action={
          <div className="actions"><button className="btn" onClick={() => setMode("edit")}>Editar informações</button><DeleteResource kind="lead" id={lead.id} name={lead.name} onDeleted={() => navigate("/leads")} /></div>
        }
      />
      <div className="detail-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Informações do contato</h2>
              <p>Dados e contexto comercial</p>
            </div>
            <Badge tone={lead.priority}>{priorities[lead.priority]}</Badge>
          </div>
          <div className="details">
            <span>Estágio</span>
            <b>{stages[lead.stage]}</b>
            <span>Valor estimado</span>
            <b>{money(lead.value)}</b>
            <span>Responsável</span>
            <b>{lead.owner || "—"}</b>
            <span>Telefone</span>
            <b>{lead.phone || "—"}</b>
            <span>E-mail</span>
            <b>{lead.email || "—"}</b>
            <span>Interesse</span>
            <b>{lead.interest || "—"}</b>
            <span>Descrição</span>
            <b>{lead.description || "—"}</b>
          </div>
          <div className="detail-actions">
            <button className="btn" onClick={() => setMode("task")}>
              <Plus size={15} /> Tarefa
            </button>
            <button className="btn" onClick={() => setMode("proposal")}>
              <Plus size={15} /> Proposta
            </button>
          </div>
        </section>
        <div>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Atividades</h2>
                <p>Histórico de interações com o lead</p>
              </div>
            </div>
            <div className="action-chips">
              {["Anotação", "Ligação", "Reunião", "Interação"].map((x) => (
                <button className="btn" key={x} onClick={() => setMode(x)}>
                  {x}
                </button>
              ))}
            </div>
            {error && <p className="error">{error}</p>}
            {activitiesLoading ? <div className="empty">Carregando atividades...</div> : activityError ? <div className="empty" role="alert">{activityError}<div><button className="btn" onClick={() => void loadActivities()}>Tentar novamente</button></div></div> : activities.length ? (
              [...activities]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((a) => (
                  <div className="timeline" key={a.id}>
                    <span className="timeline-dot" />
                    <div>
                      <b>{a.type}</b>
                      <small>{date(a.date)}</small>
                      <p>{a.text}</p>
                    </div>
                  </div>
                ))
            ) : (
              <Empty text="Nenhuma atividade registrada." />
            )}
          </section>
          <section className="panel space-top">
            <div className="panel-head">
              <div>
                <h2>Propostas e tarefas</h2>
                <p>Itens relacionados a este lead</p>
              </div>
            </div>
            {data.proposals
              .filter((p) => p.leadId === id)
              .map((p) => (
                <div className="list-row" key={p.id}>
                  <span className="grow">Proposta {p.number}</span>
                  <b>{money(p.value)}</b>
                </div>
              ))}
            {data.tasks
              .filter((t) => t.leadId === id)
              .map((t) => (
                <div className="list-row" key={t.id}>
                  <span className="grow">{t.title}</span>
                  <small>{t.completed ? "Concluída" : date(t.dueDate)}</small>
                </div>
              ))}
            {!data.tasks.some((t) => t.leadId === id) &&
              !data.proposals.some((p) => p.leadId === id) && (
                <Empty text="Nenhuma tarefa ou proposta relacionada." />
              )}
          </section>
        </div>
      </div>
      {mode === "edit" && <LeadForm lead={lead} onClose={() => setMode("")} />}
      {mode === "task" && <TaskForm leadId={id} onClose={() => setMode("")} />}
      {mode === "proposal" && (
        <ProposalForm leadId={id} onClose={() => setMode("")} />
      )}
      {["Anotação", "Ligação", "Reunião", "Interação"].includes(mode) && (
        <Modal
          title={`Registrar ${mode.toLowerCase()}`}
          onClose={() => setMode("")}
        >
          <form onSubmit={add}>
            <label>
              Detalhes
              <textarea
                required
                maxLength={5000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="form-actions">
              <button className="btn primary">Registrar</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
const integrations = [
  ["WhatsApp Business", "Receba e acompanhe conversas comerciais."],
  ["HubSpot", "Centralize seus contatos e oportunidades."],
  ["Pipedrive", "Conecte seu pipeline de vendas."],
  ["RD Station", "Traga leads das suas campanhas."],
  ["Importação CSV", "Importe contatos a partir de uma planilha."],
  ["API externa", "Conecte suas aplicações ao Revenue Recovery."],
  ["Webhooks", "Receba eventos da sua operação."],
];
export function Integrations() {
  return (
    <>
      <PageHead
        eyebrow="CONECTIVIDADE"
        title="Integrações"
        description="Conecte suas ferramentas e centralize sua operação comercial."
      />
      <div className="integration-grid">
        {integrations.map(([name, desc], i) => (
          <section className="panel integration" key={name}>
            <div className={`integration-icon color-${i % 4}`}>
              {name.slice(0, 2).toUpperCase()}
            </div>
            <h2>{name}</h2>
            <p>{desc}</p>
            {name === "Importação CSV" ? (
              <Link className="text-link" to="/leads">
                Importar na página de leads →
              </Link>
            ) : (
              <Badge>Disponível futuramente</Badge>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
export function Settings({ organization, organizationLoading, organizationError, retryOrganization, currentRole, userId }: { organization: CurrentOrganization | null; organizationLoading: boolean; organizationError: string; retryOrganization: () => void; currentRole: string; userId: string }) {
  const { data, refresh, notify } = useData();
  const [tab, setTab] = useState("Regras de recuperação");
  const [rules, setRules] = useState<Rules>(data.rules);
  const [error, setError] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api.rules(rules);
      await refresh();
      notify("Regras salvas.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao salvar");
    }
  }
  return (
    <>
      <PageHead
        eyebrow="ADMINISTRAÇÃO"
        title="Configurações"
        description="Gerencie as preferências da sua operação."
      />
      <div className="settings-layout">
        <div className="settings-nav">
          {[
            "Perfil da empresa",
            "Organizações",
            "Usuários",
            "Preferências",
            "Regras de recuperação",
            "Notificações",
          ].map((x) => (
            <button
              className={tab === x ? "active" : ""}
              onClick={() => setTab(x)}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
        <section className="panel settings-panel">
          <div className="panel-head">
            <div>
              <h2>{tab}</h2>
              <p>
                {tab === "Regras de recuperação"
                  ? "Defina quando uma oportunidade precisa de atenção."
                  : tab === "Usuários"
                    ? "Acompanhe os acessos à organização e seus perfis."
                    : tab === "Organizações"
                      ? "Consulte seus vínculos com organizações."
                      : tab === "Perfil da empresa"
                      ? "Informações da organização vinculada à sua conta."
                  : "Configuração disponível futuramente."}
              </p>
            </div>
          </div>
          {tab === "Regras de recuperação" ? (
            <form onSubmit={save} className="rules">
              <label>
                Proposta sem resposta após{" "}
                <span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={rules.proposalDays}
                    onChange={(e) =>
                      setRules({
                        ...rules,
                        proposalDays: Number(e.target.value),
                      })
                    }
                  />{" "}
                  dias
                </span>
              </label>
              <label>
                Lead novo sem atendimento após{" "}
                <span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={rules.newLeadHours}
                    onChange={(e) =>
                      setRules({
                        ...rules,
                        newLeadHours: Number(e.target.value),
                      })
                    }
                  />{" "}
                  horas
                </span>
              </label>
              <label>
                Negociação sem atividade após{" "}
                <span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={rules.inactiveDays}
                    onChange={(e) =>
                      setRules({
                        ...rules,
                        inactiveDays: Number(e.target.value),
                      })
                    }
                  />{" "}
                  dias
                </span>
              </label>
              <label>
                Prioridade alta a partir de{" "}
                <span>
                  R${" "}
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={rules.highValue}
                    onChange={(e) =>
                      setRules({ ...rules, highValue: Number(e.target.value) })
                    }
                  />
                </span>
              </label>
              {error && <p className="error">{error}</p>}
              <div className="form-actions">
                <button className="btn primary">Salvar regras</button>
              </div>
            </form>
          ) : tab === "Organizações" ? (
            <OrganizationList />
          ) : tab === "Usuários" ? (
            <div className="user-management-sections">
              <OrganizationMembers role={currentRole} userId={userId} />
              <InvitationManagement role={currentRole} />
            </div>
          ) : tab === "Perfil da empresa" ? (
            <div className="organization-settings">{organizationLoading ? <p>Carregando organização...</p> : organizationError ? <div role="alert"><p className="error">{organizationError}</p><button className="btn" onClick={retryOrganization}>Tentar novamente</button></div> : organization ? <div className="organization-notice"><strong>{organization.name}</strong><p>Perfil: {organization.role} · Situação: {organization.organizationStatus}</p></div> : <p>Organização não disponível.</p>}</div>
          ) : (
            <Empty text="Esta seção será habilitada quando o backend estiver disponível." />
          )}
        </section>
      </div>
    </>
  );
}

function InvitationManagement({role}:{role:string}) {
 const [email,setEmail]=useState("");const [inviteRole,setInviteRole]=useState<"USER"|"ADMIN">("USER");const [items,setItems]=useState<import("../types").SentInvitation[]|null>(null);const [error,setError]=useState("");const [busy,setBusy]=useState(false);const allowed=["OWNER","ADMIN"].includes(role.toUpperCase());
 function message(error:unknown, action:"create"|"cancel"|"load"){if(error instanceof ApiError){if(error.status===401)return "Sua sessão expirou. Entre novamente para gerenciar convites.";if(error.status===403)return "Seu papel ou vínculo atual não permite gerenciar convites.";if(error.status===404)return action==="cancel"?"Este convite já expirou, foi respondido ou não está mais disponível.":error.message;if(error.status===409&&action==="create")return "Já existe um vínculo ou convite pendente para este e-mail.";if(error.status===429)return "Muitas tentativas. Aguarde antes de enviar outro convite.";if(error.status===503||error.status===0)return "Serviço indisponível no momento. Tente novamente.";}return error instanceof Error?error.message:"Não foi possível concluir a operação.";}
 async function load(){try{setError("");setItems(await api.sentInvitations())}catch(e){setItems(null);setError(message(e,"load"))}}
 useEffect(()=>{if(allowed)void load()},[allowed]);
 async function create(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError("");try{await api.createInvitation(email,inviteRole);setEmail("");await load()}catch(e){setError(message(e,"create"))}finally{setBusy(false)}}
 async function cancel(id:string){if(busy||!window.confirm("Cancelar este convite pendente? A pessoa não poderá mais aceitá-lo."))return;setBusy(true);setError("");try{await api.cancelInvitation(id);await load()}catch(e){const feedback=message(e,"cancel");if(e instanceof ApiError&&e.status===404){await load();setError(feedback)}else setError(feedback)}finally{setBusy(false)}}
 if(!allowed)return <div className="organization-settings"><p>Somente OWNER ou ADMIN pode gerenciar convites da organização.</p></div>;
 return <div className="organization-settings"><form className="invite-form" onSubmit={create}><h3>Convidar colaborador</h3><label>E-mail<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Perfil<select value={inviteRole} onChange={e=>setInviteRole(e.target.value as "USER"|"ADMIN")}><option value="USER">Usuário</option><option value="ADMIN">Administrador</option></select></label><button className="btn primary" disabled={busy}>{busy?"Enviando...":"Criar convite"}</button><small>O convidado acessa o convite na plataforma após entrar com este e-mail. Não há envio de e-mail ou link.</small></form>{error&&<p className="error" role="alert">{error}<button className="btn" type="button" onClick={()=>void load()}>Tentar novamente</button></p>}<h3>Convites enviados</h3>{items===null&&!error?<p>Carregando convites...</p>:items?.length?items.map(item=><div className="invitation-row" key={item.id}><span className="grow"><b>{item.email}</b><small>{item.role === "ADMIN" ? "Administrador" : "Usuário"} · Enviado {date(item.createdAt)} · Expira {date(item.expiresAt)}</small></span><button className="btn" disabled={busy} onClick={()=>void cancel(item.id)}>Cancelar convite</button></div>):!error?<p>Nenhum convite pendente.</p>:null}</div>;
}


