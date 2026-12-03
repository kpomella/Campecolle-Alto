export type UserRole = 'owner' | 'committee' | 'property_manager' | 'administrator';

export const UNIT_OPTIONS = [
  '1A',
  '1B',
  '1C',
  '1D',
  '2A',
  '2B/C',
  '2D',
  '3A',
  '3B',
  '3C',
  'House 4',
  'House 5',
  'House 6',
] as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  unitNumber: string | null; // e.g. "1A", "2B/C", "House 5", or null for Tony/Federica
  millesimi?: number;
  createdAt?: string;
}

export type ChecklistStatus = 'pass' | 'attn' | 'fail';

export interface InspectionItemReading {
  id: string;
  label: string;
  labelIt: string;
  criteria: string;
  status: ChecklistStatus;
  reading: string;
  notes: string;
  photoUrls: string[];
}

export type InspectionReportStatus = 'draft' | 'published';

export interface MonthlyInspection {
  id: string;
  status?: InspectionReportStatus; // defaults to 'published' for legacy docs
  reportingPeriod: string; // e.g. "2027-04"
  inspectionDate: string;
  managerName: string;
  driveUploadedAt?: string;
  poolSeasonActive: boolean;
  infrastructureItems: InspectionItemReading[];
  poolItems: InspectionItemReading[];
  landscapingNotes: string;
  contractorEscalations: string;
  summaryNotes: string;
  createdByUid: string;
  createdAt: string;
  updatedAt?: string;
  publishedAt?: string;
  notifiedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export type ProcurementTier = 'minor' | 'standard' | 'major' | 'emergency';
export type TicketStatus =
  | 'submitted'
  | 'triaged'
  | 'awaiting_committee_vote'
  | 'approved'
  | 'in_progress'
  | 'completed'
  | 'rejected';

export interface TicketQuote {
  id: string;
  vendorName: string;
  amountEur: number;
  englishSummary: string;
  fileUrl?: string;
  submittedAt: string;
}

export interface CommitteeVote {
  uid: string;
  voterName: string;
  decision: 'approve' | 'reject';
  comment?: string;
  votedAt: string;
}

export interface MaintenanceTicket {
  id: string;
  title: string;
  description: string;
  location: string;
  unitNumber: string | null;
  reporterUid: string;
  reporterName: string;
  status: TicketStatus;
  tier: ProcurementTier;
  photoUrls: string[];
  quotes: TicketQuote[];
  quoteSubmittedAt?: string;
  slaDueDate?: string; // 14 calendar days from quoteSubmittedAt
  votes: CommitteeVote[];
  tonyStatusNote?: string;
  contractorFollowUps: number;
  createdAt: string;
  updatedAt: string;
}

export type FineStatus = 'issued' | 'acknowledged' | 'contested' | 'paid';

export interface FineNotice {
  id: string;
  unitNumber: string;
  ownerName?: string;
  policyArticle: string;
  category: 'pool_damage' | 'noise_quiet_hours' | 'parking_road' | 'rental_compliance' | 'other';
  descriptionEn: string;
  descriptionIt: string;
  amountEur: number;
  dueDate: string;
  status: FineStatus;
  photoUrls: string[];
  contestReason?: string;
  issuedByUid: string;
  issuedByName: string;
  issuedAt: string;
  paidAt?: string;
}

export type MeetingType = 'committee_quarterly' | 'assembly_semi_annual' | 'emergency_triage';

export interface MeetingRecord {
  id: string;
  title: string;
  meetingType: MeetingType;
  dateTime: string;
  videoLink?: string;
  agendaItems: string[];
  minutesSummary?: string;
  actionItems?: string;
  budgetQuestions?: {
    id: string;
    authorName: string;
    unitNumber: string | null;
    question: string;
    answer?: string;
    createdAt: string;
  }[];
  proxies?: {
    id: string;
    fromUnit: string;
    fromOwner: string;
    toOwner: string;
    submittedAt: string;
  }[];
  createdAt: string;
}
