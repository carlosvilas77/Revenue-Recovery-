import { useRef, useState, type FormEvent } from "react";
import { api, ApiError } from "../services/api";
import type { CreatedOrganization } from "../types";

export function CreateOrganization({ onCreated, onCancel, onRetry }: {
  onCreated: (organization: CreatedOrganization) => Promise<void>;
  onCancel: () => void;
  onRetry: () => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || conflict) return;
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 120) {
      setError("Informe um nome com 1 a 120 caracteres, sem contar os espaços no início e no fim.");
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    setError("");
    try {
      const organization = await api.createOrganization(trimmed);
      await onCreated(organization);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflict(true);
        setError("Já existe um vínculo ativo com uma organização. Tente carregar os dados; não é necessário criar outra organização.");
      } else if (err instanceof ApiError && err.status === 403) {
        setError(`Não foi possível criar a organização. Verifique se a origem do frontend está autorizada. ${err.message}`);
      } else if (err instanceof ApiError && err.status === 503) {
        setError(`A criação está indisponível. Verifique a disponibilidade do serviço e se a migration necessária foi aplicada. ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : "Não foi possível criar a organização.");
      }
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return <section className="panel create-organization" aria-labelledby="create-organization-title">
    <h2 id="create-organization-title">Criar primeira organização</h2>
    <p>Crie o espaço da sua empresa para começar a usar o CRM. Você será vinculado como proprietário.</p>
    <form onSubmit={submit}>
      <label htmlFor="organization-name">Nome da organização</label>
      <input id="organization-name" value={name} onChange={event => setName(event.target.value)} required disabled={submitting || conflict} autoComplete="organization" />
      <small>De 1 a 120 caracteres.</small>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel} disabled={submitting}>Cancelar</button>
        {conflict ? <button type="button" className="btn primary" onClick={onRetry}>Tentar carregar dados</button> : <button className="btn primary" disabled={submitting}>{submitting ? "Criando..." : "Criar organização"}</button>}
      </div>
    </form>
  </section>;
}

