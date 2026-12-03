import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CircleDollarSign,
  Clock3,
  FileText,
  Plus,
  Target,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from "recharts";
import { useData } from "../components/context";
import { Badge, Empty, Modal, PageHead } from "../components/ui";
import { LeadForm, TaskForm, ProposalForm } from "../components/forms";
import { DeleteResource } from "../components/DeleteResource";
import { api } from "../services/api";
import { date, money, priorities, sources, stages } from "../utils";
import type { ImportReport, Lead, Proposal, Stage, Task } from "../types";
const statusLabels: Record<Proposal["status"], string> = {
  draft: "Rascunho",
  sent: "Enviada",
  accepted: "Aceita",
  rejected: "Recusada",
  expired: "Expirada",
};
export function Dashboard() {
  const { data } = useData();
  const leads = data.leads;
  const active = leads.filter((l) => !["won", "lost"].includes(l.stage));
  const attention = active.filter((l) => l.priority === "high");
  const won = leads.filter((l) => l.stage === "won");
  const metrics = [
    ["Total de leads", String(leads.length), "Contatos na base", Users],
    ["Em andamento", String(active.length), "Oportunidades abertas", Target],
    [
      "Propostas enviadas",
      String(data.proposals.filter((p) => p.status === "sent").length),
      "Aguardando resposta",
      FileText,
    ],
    [
      "Precisam de atenção",
      String(attention.length),
      "Alta prioridade",
      Clock3,
    ],
    [
      "Oportunidades em aberto",
      money(active.reduce((s, l) => s + l.value, 0)),
      "Valor das oportunidades",
      CircleDollarSign,
    ],
    [
      "Potencial de recuperação",
      "—",
      "Dados de recuperação indisponíveis",
      ArrowUpRight,
    ],
    [
      "Receita recuperada",
      "—",
      "Dados de recuperação indisponíveis",
      ArrowDownRight,
    ],
  ] as const;
  const chart = Object.entries(stages).map(([key, name]) => ({
    name: name.split(" ")[0],
    total: leads.filter((l) => l.stage === key).length,
  }));
  return (
    <>
      <PageHead
        eyebrow="PAINEL EXECUTIVO"
        title="Visão geral"
        description="Acompanhe suas oportunidades e mantenha o ritmo comercial."
        action={<span className="badge">Filtro por período indisponível</span>}
      />
      <div className="dashboard-intro">
        <div>
          <span className="dot" /> SEU RESUMO COMERCIAL
        </div>
        <span>
          Dados atuais acessíveis à sua conta · sem filtro por período
        </span>
      </div>
      <div className="metrics">
        {metrics.map(([label, value, caption, Icon], i) => (
          <div className={`metric ${i === 5 ? "featured" : ""}`} key={label}>
            <div className="metric-top">
              <span>{label}</span>
              <Icon size={17} />
            </div>
            <strong>{value}</strong>
            <small>{caption}</small>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h2>Visão do pipeline</h2>
              <p>Distribuição atual das oportunidades por estágio</p>
            </div>
            <Badge>Atual</Badge>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart}>
                <defs>
                  <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4e8d86" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#4e8d86" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#edf0f2" vertical={false} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#82909a" }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#82909a" }}
                />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Oportunidades"
                  stroke="#398278"
                  strokeWidth={2}
                  fill="url(#fill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Leads por origem</h2>
              <p>De onde vêm seus contatos</p>
            </div>
          </div>
          <div className="source-list">
            {Object.entries(sources)
              .map(([key, label]) => ({
                label,
                count: leads.filter((l) => l.source === key).length,
              }))
              .filter((x) => x.count > 0)
              .sort((a, b) => b.count - a.count)
              .map((x, i) => (
                <div key={x.label}>
                  <div className="source-line">
                    <span>
                      <i
                        style={{
                          background: [
                            "#3e8e83",
                            "#91b9b2",
                            "#c3d5ce",
                            "#d7b984",
                          ][i % 4],
                        }}
                      />
                      {x.label}
                    </span>
                    <b>{x.count}</b>
                  </div>
                  <div className="bar">
                    <span
                      style={{
                        width: `${(x.count / Math.max(leads.length, 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Oportunidades prioritárias</h2>
              <p>Negócios que merecem sua atenção</p>
            </div>
            <Link to="/leads">
              Ver todos <ArrowRight size={14} />
            </Link>
          </div>
          {attention.length ? (
            attention.slice(0, 4).map((l) => (
              <Link className="list-row" to={`/leads/${l.id}`} key={l.id}>
                <span className="avatar">
                  {l.name
                    .split(" ")
                    .map((x) => x[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <span className="grow">
                  <b>{l.name}</b>
                  <small>
                    {l.company} · {stages[l.stage]}
                  </small>
                </span>
                <span className="row-end">
                  <b>{money(l.value)}</b>
                  <small>Alta prioridade</small>
                </span>
              </Link>
            ))
          ) : (
            <Empty text="Nenhuma oportunidade prioritária." />
          )}
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Próximas tarefas</h2>
              <p>Seus próximos acompanhamentos</p>
            </div>
            <Link to="/tasks">
              Ver todas <ArrowRight size={14} />
            </Link>
          </div>
          {data.tasks
            .filter((t) => !t.completed)
            .slice(0, 4)
            .map((t) => (
              <div className="list-row" key={t.id}>
                <span className="task-circle" />
                <span className="grow">
                  <b>{t.title}</b>
                  <small>
                    {data.leads.find((l) => l.id === t.leadId)?.name ||
                      "Lead não encontrado"}
                  </small>
                </span>
                <span className="row-end">
                  <small>{date(t.dueDate)}</small>
                </span>
              </div>
            ))}
        </section>
      </div>
    </>
  );
}
export function Leads() {
  const { data, refresh, notify } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") || "";
  const setSearch = (value: string) => setSearchParams(value ? {q:value} : {});
  const [report, setReport] = useState<ImportReport | null>(null);
  const [importError, setImportError] = useState("");
  const [importing, setImporting] = useState(false);
  const [source, setSource] = useState("");
  const [stage, setStage] = useState("");
  const [priority, setPriority] = useState("");
  const [owner, setOwner] = useState("");
  const [sort, setSort] = useState("date");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const filtered = data.leads
    .filter(
      (l) =>
        `${l.name} ${l.company} ${l.phone}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (!source || l.source === source) &&
        (!stage || l.stage === stage) &&
        (!priority || l.priority === priority) &&
        (!owner || l.owner === owner),
    )
    .sort((a, b) =>
      sort === "value"
        ? b.value - a.value
        : b.lastActivity.localeCompare(a.lastActivity),
    );
  const shown = filtered.slice((page - 1) * 8, page * 8);
  return (
    <>
      <PageHead
        eyebrow="RELACIONAMENTO"
        title="Leads"
        description="Todos os seus contatos e oportunidades em um só lugar."
        action={
          <div className="actions">
            <label className="btn upload">
              {importing ? "Importando..." : "Importar CSV"}
              <input
                disabled={importing}
                type="file"
                accept=".csv,text/csv"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setImporting(true); setImportError("");
                    try {
                      const result = await api.import(f);
                      setReport(result);
                      await refresh();
                    } catch (err) {
                      setImportError(`${err instanceof Error ? err.message : "Erro ao importar"} Parte dos dados pode ter sido salva. Confira a lista antes de tentar novamente.`);
                    } finally { setImporting(false); e.target.value = ""; }
                  }
                }}
              />
            </label>
            <button className="btn primary" onClick={() => setAdding(true)}>
              <Plus size={16} />
              Adicionar lead
            </button>
          </div>
        }
      />
      {importError && <div className="panel import-error" role="alert">{importError}</div>}
      {report && <Modal title="Resultado da importação" onClose={() => setReport(null)}><div className="import-report" role="status"><p>Total de linhas: <b>{report.total}</b></p><p>Importadas: <b>{report.imported}</b></p><p>Duplicadas: <b>{report.duplicates}</b></p><p>Inválidas ou com erro: <b>{report.errors}</b></p>{report.details.length > 0 && <ul>{report.details.map((detail,index) => <li key={index}>Linha {detail.line}: {detail.message}</li>)}</ul>}</div><div className="form-actions"><button className="btn primary" onClick={() => setReport(null)}>Fechar</button></div></Modal>}
      <section className="panel">
        <div className="table-toolbar">
          <input
            className="search"
            placeholder="Buscar por nome, telefone ou empresa..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todas as origens</option>
            {Object.entries(sources).map(([v, l]) => (
              <option value={v} key={v}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={stage}
            onChange={(e) => {
              setStage(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos os estágios</option>
            {Object.entries(stages).map(([v, l]) => (
              <option value={v} key={v}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Prioridade</option>
            {Object.entries(priorities).map(([v, l]) => (
              <option value={v} key={v}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={owner}
            onChange={(e) => {
              setOwner(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Responsável</option>
            {[...new Set(data.leads.map((l) => l.owner))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="date">Atividade mais recente</option>
            <option value="value">Maior valor</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>LEAD</th>
                <th>CONTATO</th>
                <th>ORIGEM</th>
                <th>ESTÁGIO</th>
                <th>VALOR</th>
                <th>RESPONSÁVEL</th>
                <th>ÚLTIMA ATIVIDADE</th>
                <th>PRIORIDADE</th>
                <th>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.id}>
                  <td>
                    <Link className="lead-link" to={`/leads/${l.id}`}>
                      {l.name}
                    </Link>
                    <small>{l.company}</small>
                  </td>
                  <td>
                    {l.phone}
                    <small>{l.email}</small>
                  </td>
                  <td>{sources[l.source]}</td>
                  <td>
                    <Badge>{stages[l.stage]}</Badge>
                  </td>
                  <td className="strong">{money(l.value)}</td>
                  <td>{l.owner || "—"}</td>
                  <td>{date(l.lastActivity)}</td>
                  <td>
                    <Badge tone={l.priority}>{priorities[l.priority]}</Badge>
                  </td>
                  <td><DeleteResource kind="lead" id={l.id} name={l.name} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!shown.length && (
            <Empty text="Nenhum lead encontrado para os filtros selecionados." />
          )}
        </div>
        <div className="pagination">
          <span>{filtered.length} leads encontrados</span>
          <div>
            <button
              className="btn"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Anterior
            </button>
            <span>
              Página {page} de {Math.max(1, Math.ceil(filtered.length / 8))}
            </span>
            <button
              className="btn"
              disabled={page * 8 >= filtered.length}
              onClick={() => setPage(page + 1)}
            >
              Próxima
            </button>
          </div>
        </div>
      </section>
      {adding && <LeadForm onClose={() => setAdding(false)} />}
    </>
  );
}
export function Pipeline() {
  const { data, refresh, notify } = useData();
  async function move(l: Lead, stage: Stage) {
    try {
      await api.lead({ ...l, stage }, true);
      await refresh();
      notify("Estágio atualizado.");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Erro ao atualizar");
    }
  }
  return (
    <>
      <PageHead
        eyebrow="PROCESSO COMERCIAL"
        title="Oportunidades"
        description="Acompanhe e movimente seus negócios pelo funil."
      />
      <div className="kanban">
        {Object.entries(stages).map(([key, label]) => {
          const list = data.leads.filter((l) => l.stage === key);
          return (
            <section className="kanban-column" key={key}>
              <div className="kanban-title">
                <b>{label}</b>
                <span>{list.length}</span>
              </div>
              <div className="kanban-total">
                {money(list.reduce((s, l) => s + l.value, 0))}
              </div>
              {list.map((l) => (
                <article className="kanban-card" key={l.id}>
                  <Link to={`/leads/${l.id}`}>
                    <b>{l.name}</b>
                    <small>{l.company}</small>
                  </Link>
                  <strong>{money(l.value)}</strong>
                  <div className="kanban-meta">
                    {l.owner || "Não atribuído"} · {sources[l.source]}
                  </div>
                  <div className="kanban-meta">
                    Última atividade: {date(l.lastActivity)}
                  </div>
                  <div className="kanban-bottom">
                    <Badge tone={l.priority}>{priorities[l.priority]}</Badge>
                    <select
                      aria-label={`Mover ${l.name}`}
                      value={l.stage}
                      onChange={(e) => move(l, e.target.value as Stage)}
                    >
                      {Object.entries(stages).map(([v, n]) => (
                        <option value={v} key={v}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}
export function Tasks() {
  const { data, refresh, notify } = useData();
  const [edit, setEdit] = useState<Task | null>(null);
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState("pending");
  const today = new Date().toISOString().slice(0, 10);
  const list = data.tasks.filter((t) =>
    filter === "completed"
      ? t.completed
      : filter === "overdue"
        ? !t.completed && t.dueDate < today
        : !t.completed,
  );
  async function toggle(t: Task) {
    try {
      await api.task({ ...t, completed: !t.completed }, true);
      await refresh();
      notify("Tarefa atualizada.");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Erro ao atualizar");
    }
  }
  return (
    <>
      <PageHead
        eyebrow="ACOMPANHAMENTO"
        title="Tarefas"
        description="Organize seus próximos passos e não perca o momento de agir."
        action={
          <button className="btn primary" onClick={() => setAdding(true)}>
            <Plus size={16} />
            Nova tarefa
          </button>
        }
      />
      <section className="panel">
        <div className="tabs">
          {[
            ["pending", "Pendentes"],
            ["overdue", "Atrasadas"],
            ["completed", "Concluídas"],
          ].map(([v, l]) => (
            <button
              className={filter === v ? "active" : ""}
              onClick={() => setFilter(v)}
              key={v}
            >
              {l}
            </button>
          ))}
        </div>
        {list.length ? (
          list.map((t) => (
            <div className="task-row" key={t.id}>
              <input
                type="checkbox"
                aria-label={`Concluir ${t.title}`}
                checked={t.completed}
                onChange={() => toggle(t)}
              />
              <div className="grow">
                <b>{t.title}</b>
                <small>
                  {data.leads.find((l) => l.id === t.leadId)?.name ||
                    "Lead não encontrado"}{" "}
                  · {t.owner || "Não atribuído"}
                </small>
              </div>
              <Badge tone={t.priority}>{priorities[t.priority]}</Badge>
              <span
                className={t.dueDate < today && !t.completed ? "overdue" : ""}
              >
                {date(t.dueDate)}
              </span>
              <button className="btn" onClick={() => setEdit(t)}>
                Editar
              </button>
              <DeleteResource kind="task" id={t.id} name={t.title} />
            </div>
          ))
        ) : (
          <Empty text="Nenhuma tarefa nesta lista." />
        )}
      </section>
      {(adding || edit) && (
        <TaskForm
          task={edit || undefined}
          onClose={() => {
            setAdding(false);
            setEdit(null);
          }}
        />
      )}
    </>
  );
}
export function Proposals() {
  const { data } = useData();
  const [edit, setEdit] = useState<Proposal | null>(null);
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHead
        eyebrow="GESTÃO COMERCIAL"
        title="Propostas"
        description="Acompanhe o andamento das suas propostas comerciais."
        action={
          <button className="btn primary" onClick={() => setAdding(true)}>
            <Plus size={16} />
            Nova proposta
          </button>
        }
      />
      <section className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>PROPOSTA</th>
              <th>CLIENTE</th>
              <th>VALOR</th>
              <th>CRIAÇÃO</th>
              <th>ENVIO</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.proposals.map((p) => (
              <tr key={p.id}>
                <td className="strong">{p.number}</td>
                <td>
                  <Link className="lead-link" to={`/leads/${p.leadId}`}>
                    {data.leads.find((l) => l.id === p.leadId)?.name ||
                      "Lead não encontrado"}
                  </Link>
                </td>
                <td>{money(p.value)}</td>
                <td>{date(p.createdAt)}</td>
                <td>{date(p.sentAt)}</td>
                <td>
                  <Badge
                    tone={
                      p.status === "accepted"
                        ? "low"
                        : p.status === "sent"
                          ? "medium"
                          : "neutral"
                    }
                  >
                    {statusLabels[p.status]}
                  </Badge>
                </td>
                <td>
                  <button className="btn" onClick={() => setEdit(p)}>
                    Editar
                  </button>
                  <DeleteResource kind="proposal" id={p.id} name={p.number} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.proposals.length && (
          <Empty text="Nenhuma proposta cadastrada." />
        )}
      </section>
      {(adding || edit) && (
        <ProposalForm
          proposal={edit || undefined}
          onClose={() => {
            setAdding(false);
            setEdit(null);
          }}
        />
      )}
    </>
  );
}
export function Analytics() {
  const { data } = useData();
  const won = data.leads.filter((l) => l.stage === "won");
  const chart = Object.entries(sources)
    .map(([key, name]) => ({
      name,
      total: data.leads.filter((l) => l.source === key).length,
    }))
    .filter((x) => x.total);
  return (
    <>
      <PageHead
        eyebrow="INTELIGÊNCIA COMERCIAL"
        title="Relatórios"
        description="Entenda seus resultados e encontre novas oportunidades."
        action={<span className="badge">Filtro por período indisponível</span>}
      />
      <div className="metrics four">
        <div className="metric">
          <span>Taxa de conversão</span>
          <strong>
            {data.leads.length
              ? Math.round((won.length / data.leads.length) * 100)
              : 0}
            %
          </strong>
          <small>Leads ganhos / total de leads</small>
        </div>
        <div className="metric">
          <span>Potencial prioritário</span>
          <strong>
            {money(
              data.leads
                .filter(
                  (l) =>
                    l.priority === "high" && !["won", "lost"].includes(l.stage),
                )
                .reduce((s, l) => s + l.value, 0),
            )}
          </strong>
          <small>Valor ainda em aberto</small>
        </div>
        <div className="metric">
          <span>Receita confirmada após recuperação</span>
          <strong>—</strong>
          <small>Dados de recuperação indisponíveis</small>
        </div>
        <div className="metric">
          <span>Taxa de recuperação</span>
          <strong>—</strong>
          <small>Depende de dados de recuperação</small>
        </div>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Leads por origem</h2>
              <p>Distribuição da base atual</p>
            </div>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid stroke="#edf0f2" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar
                  dataKey="total"
                  name="Leads"
                  fill="#50958a"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Distribuição por responsável informado</h2>
              <p>Texto informado nos leads; não representa atribuição de acesso</p>
            </div>
          </div>
          {[...new Set(data.leads.map((l) => l.owner))].map((owner) => (
            <div className="list-row" key={owner}>
              <span className="avatar">{owner.slice(0, 2).toUpperCase()}</span>
              <span className="grow">
                <b>{owner || "Não atribuído"}</b>
                <small>
                  {data.leads.filter((l) => l.owner === owner).length} leads
                </small>
              </span>
              <b>
                {
                  data.leads.filter(
                    (l) => l.owner === owner && l.stage === "won",
                  ).length
                }{" "}
                ganhos
              </b>
            </div>
          ))}
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Indicadores adicionais</h2>
              <p>Dados que exigem histórico de recuperação</p>
            </div>
          </div>
          <div className="list-row">
            <span className="grow">Tempo médio de fechamento</span>
            <b>—</b>
          </div>
          <div className="list-row">
            <span className="grow">Motivos de perda</span>
            <b>—</b>
          </div>
          <div className="list-row">
            <span className="grow">Valor recuperado</span>
            <b>—</b>
          </div>
        </section>
      </div>
    </>
  );
}
