import { useRef, useState } from "react";
import { Modal } from "./ui";
import { useData } from "./context";
import { api } from "../services/api";

type Kind = "lead" | "task" | "proposal";
const labels: Record<Kind, string> = {lead: "lead", task: "tarefa", proposal: "proposta"};
export function DeleteConfirmation({kind, name, busy, error, onCancel, onConfirm}: {kind: Kind; name: string; busy: boolean; error: string; onCancel: () => void; onConfirm: () => void}) {
  return <Modal title={`Excluir ${labels[kind]}`} onClose={() => {if (!busy) onCancel();}}>
    <p>Deseja excluir permanentemente <strong>{name}</strong>? Esta ação não pode ser desfeita.</p>
    {kind === "lead" && <p className="delete-warning">As tarefas, propostas e atividades relacionadas a este lead também serão excluídas permanentemente.</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <div className="form-actions"><button type="button" className="btn" disabled={busy} onClick={onCancel}>Cancelar</button><button type="button" className="btn danger" disabled={busy} onClick={onConfirm}>{busy ? "Excluindo..." : "Confirmar exclusão"}</button></div>
  </Modal>;
}
export function DeleteResource({kind, id, name, onDeleted}: {kind: Kind; id: string; name: string; onDeleted?: () => void}) {
  const {refresh, notify} = useData();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  async function remove() {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError("");
    try {
      if (kind === "lead") await api.deleteLead(id);
      else if (kind === "task") await api.deleteTask(id);
      else await api.deleteProposal(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir o registro.");
      locked.current = false; setBusy(false); return;
    }
    setOpen(false);
    onDeleted?.();
    notify(`${labels[kind]} excluído(a). Atualizando os dados.`);
    try { await refresh(); } catch { /* O painel geral apresenta o erro de atualização. */ }
    locked.current = false; setBusy(false);
  }
  return <>
    <button type="button" className="btn delete-action" onClick={() => {setError("");setOpen(true);}} aria-label={`Excluir ${labels[kind]} ${name}`}>Excluir</button>
    {open && <DeleteConfirmation kind={kind} name={name} busy={busy} error={error} onCancel={() => setOpen(false)} onConfirm={() => void remove()} />}
  </>;
}
