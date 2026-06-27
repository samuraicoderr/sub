export type ProjectStatus = "Planning" | "Active" | "On Hold" | "Completed" | "Cancelled";
export type ChapterStatus = "Not Started" | "Outlined" | "Writing" | "Editing" | "Completed";
export type LogType = "Writing" | "Outlining" | "Editing" | "Revision";
export type PaymentStatus = "Pending" | "Partial" | "Paid" | "Overdue";
export type TeamRole = "Admin" | "Project Manager" | "Writer" | "Outliner" | "Editor";
export type ArtifactType = "Plot Outline" | "Chapter Outline" | "Chapter Content" | "Review" | "Revision";
export type ArtifactStatus = "Draft" | "Submitted" | "Under Review" | "Changes Requested" | "Approved" | "Locked" | "Archived";
export type PaymentEntryStatus = "Pending" | "Authorized" | "Processing" | "Paid" | "Failed" | "Cancelled";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  status: "Active" | "Invited" | "Paused";
  assignedProjects: number;
  wordsThisMonth: number;
  ratePerWord: number;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  platform: string;
  status: ProjectStatus;
  deadline: string;
  notes: string;
  totalChaptersPlanned: number;
  completedChapters: number;
  totalWords: number;
  targetWords: number;
  members: TeamMember[];
}

export interface Chapter {
  id: string;
  projectId: string;
  projectTitle: string;
  number: number;
  title: string;
  summary: string;
  status: ChapterStatus;
  writer: TeamMember;
  outliner: TeamMember;
  editor: TeamMember;
  dueDate: string;
  wordTarget: number;
  wordsCompleted: number;
  notes: string;
}

export interface DailyLog {
  id: string;
  date: string;
  projectId: string;
  projectTitle: string;
  chapterId: string;
  chapterTitle: string;
  member: TeamMember;
  wordsCompleted: number;
  hoursWorked: number;
  type: LogType;
  notes: string;
}

export interface ArtifactRevision {
  id: string;
  artifactId: string;
  revisionNumber: number;
  plainText: string;
  wordCount: number;
  submittedBy: TeamMember;
  submittedAt: string;
  changeNotes: string;
  approved: boolean;
  locked: boolean;
}

export interface Artifact {
  id: string;
  projectId: string;
  projectTitle: string;
  chapterId?: string;
  chapterTitle?: string;
  type: ArtifactType;
  title: string;
  status: ArtifactStatus;
  assignedUser: TeamMember;
  reviewer?: TeamMember;
  minimumWords: number;
  maximumWords: number;
  deadline: string;
  paymentRate: number;
  currency: string;
  approvedWordCount: number;
  paymentAmount: number;
  paymentStatus: PaymentEntryStatus;
  paymentEligible: boolean;
  currentRevision?: ArtifactRevision;
}

export interface PaymentTransaction {
  id: string;
  date: string;
  amount: number;
  reference: string;
  notes: string;
}

export interface Payment {
  id: string;
  member: TeamMember;
  projectTitle: string;
  period: string;
  wordsCompleted: number;
  ratePerWord: number;
  amountDue: number;
  amountPaid: number;
  carryover: number;
  status: PaymentStatus;
  dueDate: string;
  transactions: PaymentTransaction[];
}

export interface PaymentEntry {
  id: string;
  artifactId: string;
  artifactTitle: string;
  revisionId: string;
  revisionNumber: number;
  member: TeamMember;
  approvedWordCount: number;
  paymentRate: number;
  currency: string;
  calculatedAmount: number;
  status: PaymentEntryStatus;
  authorizedAt?: string;
  paidAt?: string;
}

export interface PayoutBatch {
  id: string;
  name: string;
  status: "Draft" | "Authorized" | "Processing" | "Paid" | "Cancelled";
  currency: string;
  totalAmount: number;
  entryCount: number;
  createdAt: string;
  paidAt?: string;
}

export interface ActivityItem {
  id: string;
  label: string;
  detail: string;
  timestamp: string;
  type: "project" | "chapter" | "log" | "payment" | "team";
}

export interface MetricPoint {
  label: string;
  words?: number;
  amount?: number;
  completed?: number;
}

export interface OperationSummary {
  activeProjects: number;
  wordsToday: number;
  wordsThisWeek: number;
  wordsThisMonth: number;
  pendingPayments: number;
  overduePayments: number;
  upcomingDeadlines: Chapter[];
  recentActivity: ActivityItem[];
  productivityTrend: MetricPoint[];
  paymentTrend: MetricPoint[];
}

export interface OperationsData {
  summary: OperationSummary;
  projects: Project[];
  chapters: Chapter[];
  artifacts: Artifact[];
  logs: DailyLog[];
  payments: Payment[];
  paymentEntries: PaymentEntry[];
  payoutBatches: PayoutBatch[];
  team: TeamMember[];
}

export interface ProductivityReport {
  totalWords: number;
  averageDailyWords: number;
  topContributors: TeamMember[];
  trend: MetricPoint[];
}

export interface FinancialReport {
  totalDue: number;
  totalPaid: number;
  outstandingBalance: number;
  trend: MetricPoint[];
}
