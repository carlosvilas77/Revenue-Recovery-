import { useState, type FormEvent } from "react";
import type { Lead, Proposal, Task } from "../types";
import { api } from "../services/api";
import { useData } from "./context";
import { Modal } from "./ui";
import { priorities, sources, stages, uid } from "../utils";
const today = () => new Date().toISOString().slice(0, 10);
export function LeadForm({
  lead,
  onClose,
}: {
  lead?: Lead;
  onClose: () => void;
}) {
  const { refresh, notify } = useData();
  const [form, set] = useState<Lead>(
    lead || {
      id: uid(),
      name: "",
      company: "",
      phone: "",
      email: "",
      source: "manual",
      stage: "new",
      value: 0,
      owner: "",
      lastActivity: today(),
      priority: "medium",
      interest: "",
      description: "",
    },
  );
  const [error, setError] = useState("");
  const field = (key: keyof Lead, value: string | number) =>
    set({ ...form, [key]: value });
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.lead(form, !!lead);
      await refresh();
      notify(lead ? "Lead atualizado." : "Lead cadastrado.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar.");
    }
  }
  return (
    <Modal title={lead ? "Editar lead" : "Adicionar lead"} onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <label>
          Nome *
          <input
            required
            value={form.name}
            onChange={(e) => field("name", e.target.value)}
          />
        </label>
        <label>
          Empresa
          <input
            value={form.company}
            onChange={(e) => field("company", e.target.value)}
          />
        </label>
        <label>
          Telefone
          <input
            value={form.phone}
            onChange={(e) => field("phone", e.target.value)}
          />
        </label>
        <label>
          E-mail
          <input
            type="email"
            value={form.email}
            onChange={(e) => field("email", e.target.value)}
          />
        </label>
        <label>
          Origem
          <select
            value={form.source}
            onChange={(e) => field("source", e.target.value)}
          >
            {Object.entries(sources).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Estágio
          <select
            value={form.stage}
            onChange={(e) => field("stage", e.target.value)}
          >
            {Object.entries(stages).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Valor estimado (R$)
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.value}
            onChange={(e) => field("value", Number(e.target.value))}
          />
        </label>
        <label>
          Responsável (texto informativo; não altera acesso)
          <input
            value={form.owner}
            onChange={(e) => field("owner", e.target.value)}
          />
        </label>
        <label>
          Interesse
          <input
            value={form.interest}
            onChange={(e) => field("interest", e.target.value)}
          />
        </label>
        <label>
          Prioridade
          <select
            value={form.priority}
            onChange={(e) => field("priority", e.target.value)}
          >
            {Object.entries(priorities).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="full">
          Descrição
          <textarea
            value={form.description}
            onChange={(e) => field("description", e.target.value)}
          />
        </label>
        {error && <p className="error full">{error}</p>}
        <div className="form-actions full">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn primary">Salvar lead</button>
        </div>
      </form>
    </Modal>
  );
}
export function TaskForm({
  task,
  leadId,
  onClose,
}: {
  task?: Task;
  leadId?: string;
  onClose: () => void;
}) {
  const { data, refresh, notify } = useData();
  const [form, set] = useState<Task>(
    task || {
      id: uid(),
      title: "",
      leadId: leadId || data.leads[0]?.id || "",
      owner: "",
      dueDate: today(),
      priority: "medium",
      completed: false,
    },
  );
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.task(form, !!task);
      await refresh();
      notify("Tarefa salva.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar");
    }
  }
  return (
    <Modal title={task ? "Editar tarefa" : "Nova tarefa"} onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <label className="full">
          Título *
          <input
            required
            value={form.title}
            onChange={(e) => set({ ...form, title: e.target.value })}
          />
        </label>
        <label>
          Lead
          <select
            required
            value={form.leadId}
            onChange={(e) => set({ ...form, leadId: e.target.value })}
          >
            <option value="">Selecione</option>
            {data.leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Responsável (texto informativo; não altera acesso)
          <input
            value={form.owner}
            onChange={(e) => set({ ...form, owner: e.target.value })}
          />
        </label>
        <label>
          Vencimento
          <input
            required
            type="date"
            value={form.dueDate}
            onChange={(e) => set({ ...form, dueDate: e.target.value })}
          />
        </label>
        <label>
          Prioridade
          <select
            value={form.priority}
            onChange={(e) =>
              set({ ...form, priority: e.target.value as Task["priority"] })
            }
          >
            {Object.entries(priorities).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="error full">{error}</p>}
        <div className="form-actions full">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn primary">Salvar tarefa</button>
        </div>
      </form>
    </Modal>
  );
}
export function ProposalForm({
  proposal,
  leadId,
  onClose,
}: {
  proposal?: Proposal;
  leadId?: string;
  onClose: () => void;
}) {
  const { data, refresh, notify } = useData();
  const [form, set] = useState<Proposal>(
    proposal || {
      id: uid(),
      number: `PROP-${Date.now().toString().slice(-6)}`,
      leadId: leadId || data.leads[0]?.id || "",
      value: 0,
      createdAt: today(),
      sentAt: "",
      status: "draft",
    },
  );
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.proposal(form, !!proposal);
      await refresh();
      notify("Proposta salva.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar");
    }
  }
  return (
    <Modal
      title={proposal ? "Editar proposta" : "Nova proposta"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="form-grid">
        <label>
          Número da proposta
          <input value={proposal?.number || "Gerado ao salvar"} disabled />
        </label>
        <label>
          Lead
          <select
            required
            value={form.leadId}
            onChange={(e) => set({ ...form, leadId: e.target.value })}
          >
            <option value="">Selecione</option>
            {data.leads.map((l) => (
              <option value={l.id} key={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Valor (R$)
          <input
            type="number"
            min="0"
            step="0.01"
            required
            value={form.value}
            onChange={(e) => set({ ...form, value: Number(e.target.value) })}
          />
        </label>
        <label>
          Data de envio
          <input
            type="date"
            value={form.sentAt}
            onChange={(e) => set({ ...form, sentAt: e.target.value })}
          />
        </label>
        <label>
          Status
          <select
            value={form.status}
            onChange={(e) =>
              set({ ...form, status: e.target.value as Proposal["status"] })
            }
          >
            <option value="draft">Rascunho</option>
            <option value="sent">Enviada</option>
            <option value="accepted">Aceita</option>
            <option value="rejected">Recusada</option>
            <option value="expired">Expirada</option>
          </select>
        </label>
        {error && <p className="error full">{error}</p>}
        <div className="form-actions full">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn primary">Salvar proposta</button>
        </div>
      </form>
    </Modal>
  );
}
