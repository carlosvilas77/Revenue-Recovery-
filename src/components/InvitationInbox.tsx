import { useCallback, useEffect, useState } from "react";
import { api, ApiError, isMock } from "../services/api";
import type { ReceivedInvitation } from "../types";

interface InvitationInboxProps {
  open: boolean;
  onClose: () => void;
  onAccepted: () => Promise<void>;
  onCountChange: (count: number | null) => void;
  onNotify: (message: string) => void;
}

function invitationError(error: unknown, action: "accept" | "decline" | "load") {
  if (!(error instanceof ApiError)) {
    return error instanceof Error ? error.message : "Não foi possível concluir a operação.";
  }
  if (error.status === 401) return "Sua sessão expirou. Entre novamente para consultar seus convites.";
  if (error.status === 403) return "Sua conta não tem permissão para responder a este convite.";
  if (error.status === 404) return "Este convite expirou ou não está mais disponível. A lista foi atualizada.";
  if (error.status === 409 && action === "accept") {
    return "Sua conta já tem uma organização ativa. É necessário encerrar esse vínculo antes de aceitar outro convite; a troca de organização ainda não está disponível.";
  }
  if (error.status === 429) return "Muitas tentativas. Aguarde um pouco antes de tentar novamente.";
  if (error.status === 503 || error.status === 0) return "O serviço está temporariamente indisponível. Tente novamente.";
  return error.message;
}

export function InvitationInbox({ open, onClose, onAccepted, onCountChange, onNotify }: InvitationInboxProps) {
  const [items, setItems] = useState<ReceivedInvitation[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const invitations = await api.receivedInvitations();
      setItems(invitations);
      onCountChange(invitations.length);
    } catch (error) {
      setItems(null);
      onCountChange(null);
      setLoadError(invitationError(error, "load"));
    }
  }, [onCountChange]);

  useEffect(() => { void load(); }, [load]);

  async function respond(invitation: ReceivedInvitation, accept: boolean) {
    if (busyId) return;
    setBusyId(invitation.id);
    setActionError("");
    try {
      if (accept) {
        const accepted = await api.acceptInvitation(invitation.id);
        setItems((current) => current?.filter((item) => item.id !== invitation.id) ?? []);
        onCountChange(Math.max(0, (items?.length ?? 1) - 1));
        onNotify(`Convite de ${accepted.organization_name} aceito.`);
        onClose();
        await onAccepted();
      } else {
        await api.declineInvitation(invitation.id);
        setItems((current) => current?.filter((item) => item.id !== invitation.id) ?? []);
        onCountChange(Math.max(0, (items?.length ?? 1) - 1));
        onNotify("Convite recusado.");
      }
    } catch (error) {
      setActionError(invitationError(error, accept ? "accept" : "decline"));
      if (error instanceof ApiError && error.status === 404) await load();
    } finally {
      setBusyId("");
    }
  }

  if (!open) return null;

  return (
    <section className="invitation-popover panel" aria-labelledby="received-invitations-title">
      <div className="invitation-popover-head">
        <div><h2 id="received-invitations-title">Convites recebidos</h2><p>Convites enviados para {isMock ? "sua conta de demonstração" : "o e-mail da sua conta"}.</p></div>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar convites">×</button>
      </div>
      {actionError && <p className="error" role="alert">{actionError}</p>}
      {items === null ? (
        <div className="invitation-state">
          {loadError ? <><p className="error" role="alert">{loadError}</p><button className="btn" type="button" onClick={() => void load()}>Tentar novamente</button></> : <p>Carregando convites…</p>}
        </div>
      ) : items.length === 0 ? (
        <div className="invitation-state"><p>Você não tem convites pendentes.</p></div>
      ) : (
        <div className="invitation-list">
          {items.map((invitation) => (
            <article className="invitation-row" key={invitation.id}>
              <div className="grow"><b>{invitation.organization_name}</b><small>Perfil: {invitation.role === "ADMIN" ? "Administrador" : "Usuário"} · Expira em {new Date(invitation.expires_at).toLocaleDateString("pt-BR")}</small></div>
              <button className="btn primary" type="button" disabled={Boolean(busyId)} onClick={() => void respond(invitation, true)}>{busyId === invitation.id ? "Processando…" : "Aceitar convite"}</button>
              <button className="btn" type="button" disabled={Boolean(busyId)} onClick={() => void respond(invitation, false)}>{busyId === invitation.id ? "Processando…" : "Recusar"}</button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
