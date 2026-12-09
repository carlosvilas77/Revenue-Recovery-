import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, LoaderCircle, RefreshCw, Shield, UserRound, UsersRound } from "lucide-react";
import { api, ApiError } from "../services/api";
import type { OrganizationMember, OrganizationMembersPage } from "../types";

const PAGE_SIZE = 50;

function errorMessage(error: unknown, action: "load" | "update" | "remove"): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Sua sessão expirou. Entre novamente para administrar os membros.";
    if (error.status === 403) return `A API não autorizou esta operação. Seu papel ou as permissões do membro podem ter mudado. ${error.message}`;
    if (error.status === 404) return action === "load" ? "A organização ou os membros não estão disponíveis." : "Este vínculo não foi encontrado ou já foi removido.";
    if (error.status === 429) return "Muitas tentativas. Aguarde um pouco antes de tentar novamente.";
    if (error.status === 503 || error.status === 0) return "O serviço está temporariamente indisponível. Seus dados continuam preservados; tente novamente.";
  }
  return error instanceof Error ? error.message : "Não foi possível concluir a operação.";
}

function roleLabel(role: string): string {
  switch (role.toUpperCase()) {
    case "OWNER": return "Proprietário";
    case "ADMIN": return "Administrador";
    case "MEMBER":
    case "USER": return "Usuário";
    case "MANAGER": return "Gerente (legado)";
    case "SALES_REP": return "Vendedor (legado)";
    default: return role;
  }
}

function statusLabel(status: string): string {
  return status.toLowerCase() === "active" ? "Ativo" : "Inativo";
}

function MemberRow({
  member,
  actorRole,
  actorId,
  busyId,
  onChangeRole,
  onRemove,
}: {
  member: OrganizationMember;
  actorRole: string;
  actorId: string;
  busyId: string;
  onChangeRole: (member: OrganizationMember, role: "ADMIN" | "USER") => void;
  onRemove: (member: OrganizationMember) => void;
}) {
  const role = member.role.toUpperCase();
  const currentRole = actorRole.toUpperCase();
  const active = member.status.toLowerCase() === "active";
  const isActor = member.userId === actorId;
  const ownerCanManage = currentRole === "OWNER" && !isActor && (role === "ADMIN" || role === "USER");
  const adminCanManage = currentRole === "ADMIN" && role === "USER";
  const canManage = active && (ownerCanManage || adminCanManage);

  return (
    <article className={`member-row ${active ? "" : "inactive"}`}>
      <div className="member-avatar" aria-hidden="true">{member.name.trim().slice(0, 1).toLocaleUpperCase("pt-BR") || <UserRound size={17} />}</div>
      <div className="member-info">
        <strong>{member.name}{isActor ? <span className="member-you">Você</span> : null}</strong>
        <span>{member.email}</span>
        <small>Entrou em {new Date(member.joinedAt).toLocaleDateString("pt-BR")}</small>
      </div>
      <span className={`member-role role-${role.toLowerCase()}`}>{roleLabel(role)}</span>
      <span className={`member-status ${active ? "active" : "inactive"}`}><i aria-hidden="true" />{statusLabel(member.status)}</span>
      {canManage ? (
        <div className="member-actions">
          {role === "USER" && <button className="btn" type="button" disabled={Boolean(busyId)} onClick={() => onChangeRole(member, "ADMIN")}>{busyId === member.userId ? "Atualizando…" : "Promover a administrador"}</button>}
          {role === "ADMIN" && currentRole === "OWNER" && <button className="btn" type="button" disabled={Boolean(busyId)} onClick={() => onChangeRole(member, "USER")}>{busyId === member.userId ? "Atualizando…" : "Rebaixar para usuário"}</button>}
          <button className="btn member-remove" type="button" disabled={Boolean(busyId)} onClick={() => onRemove(member)}>{busyId === member.userId ? "Processando…" : "Remover da organização"}</button>
        </div>
      ) : <span className="member-no-actions">{!active ? "Vínculo inativo" : role === "OWNER" ? "Proprietário" : isActor ? "Seu vínculo" : ""}</span>}
    </article>
  );
}

export function OrganizationMembers({ role, userId }: { role: string; userId: string }) {
  const normalizedRole = role.trim().toUpperCase();
  const allowed = normalizedRole === "OWNER" || normalizedRole === "ADMIN";
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<OrganizationMembersPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState("");

  async function load(targetPage = page) {
    if (!allowed) return;
    setLoading(true);
    setLoadError("");
    try {
      const next = await api.organizationMembers(targetPage, PAGE_SIZE);
      const lastPage = Math.max(1, Math.ceil(next.total / next.pageSize));
      if (targetPage > lastPage) {
        const adjusted = await api.organizationMembers(lastPage, PAGE_SIZE);
        setPage(lastPage);
        setResult(adjusted);
        return;
      }
      setResult(next);
    } catch (error) {
      setLoadError(errorMessage(error, "load"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(page); }, [allowed, page]);

  async function changeRole(member: OrganizationMember, nextRole: "ADMIN" | "USER") {
    if (busyId || !allowed) return;
    setBusyId(member.userId);
    setActionError("");
    try {
      await api.updateOrganizationMemberRole(member.userId, nextRole);
      await load(page);
    } catch (error) {
      setActionError(errorMessage(error, "update"));
      if (error instanceof ApiError && error.status === 404) await load(page);
    } finally {
      setBusyId("");
    }
  }

  async function removeMember(member: OrganizationMember) {
    if (busyId || !allowed) return;
    const confirmed = window.confirm(`Remover ${member.name} da organização? A pessoa perderá o acesso a esta organização, mas a conta global dela não será apagada.`);
    if (!confirmed) return;
    setBusyId(member.userId);
    setActionError("");
    try {
      await api.removeOrganizationMember(member.userId);
      await load(page);
    } catch (error) {
      setActionError(errorMessage(error, "remove"));
      if (error instanceof ApiError && error.status === 404) await load(page);
    } finally {
      setBusyId("");
    }
  }

  if (!allowed) {
    return <div className="member-access-note" role="note"><Shield size={18} /><p>Somente Proprietários (OWNER) e Administradores (ADMIN) podem administrar os membros da organização.</p></div>;
  }

  const members = result?.members ?? [];
  const groups = [
    { key: "OWNER", title: "Proprietário", icon: Shield, list: members.filter((member) => member.role.toUpperCase() === "OWNER") },
    { key: "ADMIN", title: "Administradores", icon: UsersRound, list: members.filter((member) => member.role.toUpperCase() === "ADMIN") },
    { key: "USER", title: "Usuários", icon: UserRound, list: members.filter((member) => !["OWNER", "ADMIN"].includes(member.role.toUpperCase())) },
  ];
  const pageCount = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  return (
    <section className="organization-members" aria-labelledby="organization-members-title">
      <div className="members-heading">
        <div><h3 id="organization-members-title">Membros da organização</h3><p>Gerencie quem tem acesso e o papel de cada pessoa.</p></div>
        <div className="member-counts" aria-live="polite">
          <span><strong>{result?.total ?? "—"}</strong> vínculos</span>
          <span><strong>{result?.activeCount ?? "—"}</strong> ativos</span>
        </div>
      </div>
      {actionError && <p className="error member-error" role="alert">{actionError}</p>}
      {loadError && <div className="member-load-error" role="alert"><p>{loadError}</p><button className="btn" type="button" onClick={() => void load(page)}><RefreshCw size={14} /> Tentar novamente</button></div>}
      {loading && !result ? <p className="member-loading"><LoaderCircle size={16} className="spin" /> Carregando membros…</p> : null}
      {!loading && !result && !loadError ? <p className="member-loading">Nenhum dado de membros disponível.</p> : null}
      {result && result.total === 0 && <p className="member-empty">Ainda não há membros vinculados à organização.</p>}
      {result && members.length > 0 && (
        <div className={`member-groups ${loading ? "refreshing" : ""}`} aria-busy={loading}>
          {groups.filter((group) => group.list.length > 0).map(({ key, title, icon: Icon, list }) => (
            <section className="member-group" key={key} aria-label={title}>
              <h4><Icon size={16} />{title}<span>{list.length}</span></h4>
              {list.map((member) => <MemberRow key={member.userId} member={member} actorRole={normalizedRole} actorId={userId} busyId={busyId} onChangeRole={(item, nextRole) => void changeRole(item, nextRole)} onRemove={(item) => void removeMember(item)} />)}
            </section>
          ))}
        </div>
      )}
      {result && result.total > result.pageSize && (
        <div className="members-pagination"><span>Página {result.page} de {pageCount} · mostrando {members.length} de {result.total} vínculos</span><div><button className="btn" type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label="Página anterior"><ChevronLeft size={16} /> Anterior</button><button className="btn" type="button" disabled={page >= pageCount || loading} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} aria-label="Próxima página">Próxima <ChevronRight size={16} /></button></div></div>
      )}
    </section>
  );
}
