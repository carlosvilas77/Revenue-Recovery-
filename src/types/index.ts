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
export type OrganizationMemberRole = "OWNER" | "ADMIN" | "USER" | "MEMBER" | "MANAGER" | "SALES_REP";
export interface OrganizationMember { userId: string; name: string; email: string; role: OrganizationMemberRole; status: "active" | "inactive"; joinedAt: string }
export interface OrganizationMembersPage { total: number; activeCount: number; page: number; pageSize: number; members: OrganizationMember[] }
export interface OrganizationMemberRoleUpdate { userId: string; role: "ADMIN" | "USER"; status: string }
export interface ReceivedInvitation { id: string; organization_id: string; organization_name: string; role: string; created_at: string; expires_at: string }
export interface SentInvitation { id: string; email: string; role: string; invitedBy: string; createdAt: string; expiresAt: string }
export interface InvitationCreated { id: string; email: string; role: string; expiresAt: string; status: "pending" }
