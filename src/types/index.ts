export type Stage =
  | "new"
  | "in_contact"
  | "qualified"
  | "proposal_sent"
  | "negotiation"
  | "won"
  | "lost";
export type Source =
  | "website"
  | "whatsapp"
  | "manual"
  | "csv"
  | "crm"
  | "api"
  | "referral";
export type Priority = "low" | "medium" | "high";
export interface Lead {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  source: Source;
  stage: Stage;
  value: number;
  owner: string;
  lastActivity: string;
  priority: Priority;
  interest: string;
  description: string;
}
export interface Task {
  id: string;
  title: string;
  leadId: string;
  owner: string;
  dueDate: string;
  priority: Priority;
  completed: boolean;
}
export interface Proposal {
  id: string;
  number: string;
  leadId: string;
  value: number;
  createdAt: string;
  sentAt: string;
  status: "draft" | "sent" | "accepted" | "rejected" | "expired";
}
export interface Activity {
  id: string;
  leadId: string;
  type: string;
  text: string;
  date: string;
}
export interface Rules {
  proposalDays: number;
  newLeadHours: number;
  inactiveDays: number;
  highValue: number;
}
export interface Store {
  leads: Lead[];
  tasks: Task[];
  proposals: Proposal[];
  activities: Activity[];
  rules: Rules;
}

export interface User { id: string; name: string; email: string }
export interface ImportReport { total: number; imported: number; duplicates: number; errors: number; details: { line: number; message: string }[] }

export interface CreatedOrganization { id: string; name: string; role: "OWNER" }
export interface OrganizationMembership { id: string; name: string; role: string; membershipStatus: string; organizationStatus: string }
export interface CurrentOrganization { id: string; name: string; role: string; organizationStatus: string }
