import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { OrganizationMembership } from "../types";

export function OrganizationList() {
  const [items, setItems] = useState<OrganizationMembership[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true); setError("");
    try { setItems(await api.organizations()); }
    catch (e) { setItems(null); setError(e instanceof Error ? e.message : "Não foi possível carregar os vínculos."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  return <div className="organization-settings"><h3>Organizações vinculadas</h3><p>Estes vínculos não alteram a organização usada pela sessão. A seleção ainda não está disponível.</p>
    {loading ? <p>Carregando organizações...</p> : error ? <div role="alert"><p className="error">{error}</p><button className="btn" onClick={() => void load()}>Tentar novamente</button></div> : !items?.length ? <p>Nenhum vínculo encontrado.</p> : items.map((item) => <div className="organization-membership" key={item.id}>
      <strong>{item.name}</strong><p>Perfil: {item.role || "Não informado"}</p><p>Vínculo: {statusLabel(item.membershipStatus)} · Organização: {statusLabel(item.organizationStatus)}</p>
    </div>)}
  </div>;
}
function statusLabel(value:string) { if (value.toLowerCase() === "active") return "Ativo"; if (value.toLowerCase() === "inactive") return "Inativo"; return value || "Não informado"; }
