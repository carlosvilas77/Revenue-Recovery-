import type { Stage, Source, Priority } from "../types";
export const stages: Record<Stage, string> = {
  new: "Novo lead",
  in_contact: "Em atendimento",
  qualified: "Qualificado",
  proposal_sent: "Proposta enviada",
  negotiation: "Em negociação",
  won: "Ganho",
  lost: "Perdido",
};
export const sources: Record<Source, string> = {
  website: "Site",
  whatsapp: "WhatsApp",
  manual: "Manual",
  csv: "CSV",
  crm: "CRM",
  api: "API",
  referral: "Indicação",
};
export const priorities: Record<Priority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
};
export const money = (n: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(n);
export const date = (s: string) =>
  s
    ? new Date(s.length === 10 ? s + "T12:00:00" : s).toLocaleDateString(
        "pt-BR",
      )
    : "—";
export const uid = () => crypto.randomUUID();
