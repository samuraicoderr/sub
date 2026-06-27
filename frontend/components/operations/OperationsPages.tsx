"use client";

import type React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  FilePlus2,
  Filter,
  HandCoins,
  MailPlus,
  Plus,
  Search,
  Settings2,
  Users,
} from "lucide-react";
import { useOperationsData } from "@/lib/hooks/useOperationsData";
import { cn } from "@/lib/utils";
import type {
  Chapter,
  ChapterStatus,
  Payment,
  PaymentEntry,
  PaymentStatus,
  PayoutBatch,
  Project,
  ProjectStatus,
  TeamMember,
} from "@/lib/operations/types";

function currency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function money(value: number, currencyCode = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function number(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function percent(done: number, target: number) {
  if (!target) return 0;
  return Math.min(100, Math.round((done / target) * 100));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div className="max-w-3xl">
        <p className="text-[13px] font-semibold text-primary">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-normal text-primary-bold md:text-3xl">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-[#6b6b6b]">{description}</p>
      </div>
      {action}
    </div>
  );
}

function PrimaryLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98]"
    >
      {children}
    </Link>
  );
}

function SecondaryButton({ children }: { children: React.ReactNode }) {
  return (
    <button className="inline-flex h-10 items-center justify-center gap-2 border border-[#e5e7eb] bg-white px-4 text-sm font-semibold text-[#6b6b6b] transition hover:bg-[#f9fafb]">
      {children}
    </button>
  );
}

function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border border-[#e5e7eb] bg-white p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h3 className="text-base font-semibold text-primary-bold">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ElementType;
}) {
  return (
    <div className="border border-[#e5e7eb] bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[#6b6b6b]">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-primary-bold">{value}</p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center bg-primary/10 text-primary">
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-4 text-xs leading-5 text-[#9ca3af]">{hint}</p>
    </div>
  );
}

function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "green" | "yellow" | "red" | "blue" | "neutral" }) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700 border-emerald-100",
    yellow: "bg-amber-50 text-amber-700 border-amber-100",
    red: "bg-rose-50 text-rose-700 border-rose-100",
    blue: "bg-sky-50 text-sky-700 border-sky-100",
    neutral: "bg-[#f9fafb] text-[#6b6b6b] border-[#e5e7eb]",
  };

  return <span className={cn("inline-flex items-center border px-2.5 py-1 text-xs font-semibold", tones[tone])}>{children}</span>;
}

function projectTone(status: ProjectStatus) {
  if (status === "Active" || status === "Completed") return "green";
  if (status === "Planning") return "blue";
  if (status === "On Hold") return "yellow";
  return "red";
}

function chapterTone(status: ChapterStatus) {
  if (status === "Completed") return "green";
  if (status === "Writing" || status === "Editing") return "yellow";
  if (status === "Outlined") return "blue";
  return "neutral";
}

function paymentTone(status: PaymentStatus) {
  if (status === "Paid") return "green";
  if (status === "Partial" || status === "Pending") return "yellow";
  return "red";
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden bg-[#f1f5f9]" aria-label={`${value}% complete`}>
      <div className="h-full bg-primary" style={{ width: `${value}%` }} />
    </div>
  );
}

function FallbackNotice({ isFallback }: { isFallback: boolean }) {
  if (!isFallback) return null;
  return (
    <div className="mb-5 border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      Showing workspace-ready sample data until the operations API endpoints are available.
    </div>
  );
}

function DataTable({
  children,
  headers,
}: {
  headers: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="border-b border-[#e5e7eb] text-xs uppercase tracking-wide text-[#9ca3af]">
            {headers.map((header) => (
              <th key={header} className="px-3 py-3 font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#e5e7eb]">{children}</tbody>
      </table>
    </div>
  );
}

function Filters({ placeholder }: { placeholder: string }) {
  return (
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <label className="flex h-11 min-w-0 flex-1 items-center gap-2 border border-[#e5e7eb] bg-white px-3 text-sm text-[#9ca3af]">
        <Search size={16} />
        <input
          className="min-w-0 flex-1 bg-transparent text-primary-bold outline-none placeholder:text-[#9ca3af]"
          placeholder={placeholder}
        />
      </label>
      <div className="flex gap-2">
        <SecondaryButton>
          <Filter size={16} />
          Filters
        </SecondaryButton>
        <SecondaryButton>
          <Download size={16} />
          Export
        </SecondaryButton>
      </div>
    </div>
  );
}

function ProjectRow({ project }: { project: Project }) {
  const progress = percent(project.completedChapters, project.totalChaptersPlanned);

  return (
    <tr className="text-primary-bold">
      <td className="px-3 py-4">
        <Link href={`/projects/${project.id}`} className="font-semibold text-primary-bold hover:text-primary">
          {project.title}
        </Link>
        <p className="mt-1 line-clamp-1 text-xs text-[#6b6b6b]">{project.description}</p>
      </td>
      <td className="px-3 py-4">{project.platform}</td>
      <td className="px-3 py-4">
        <Badge tone={projectTone(project.status)}>{project.status}</Badge>
      </td>
      <td className="px-3 py-4">
        <div className="min-w-[130px]">
          <ProgressBar value={progress} />
          <p className="mt-1 text-xs text-[#6b6b6b]">{progress}% chapters</p>
        </div>
      </td>
      <td className="px-3 py-4">{formatDate(project.deadline)}</td>
      <td className="px-3 py-4 text-right">
        <Link href={`/projects/${project.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
          Open <ArrowRight size={15} />
        </Link>
      </td>
    </tr>
  );
}

function ChapterRow({ chapter }: { chapter: Chapter }) {
  const progress = percent(chapter.wordsCompleted, chapter.wordTarget);

  return (
    <tr>
      <td className="px-3 py-4">
        <Link href={`/chapters/${chapter.id}`} className="font-semibold text-primary-bold hover:text-primary">
          Ch. {chapter.number}: {chapter.title}
        </Link>
        <p className="mt-1 text-xs text-[#6b6b6b]">{chapter.projectTitle}</p>
      </td>
      <td className="px-3 py-4">
        <Badge tone={chapterTone(chapter.status)}>{chapter.status}</Badge>
      </td>
      <td className="px-3 py-4">{chapter.writer.name}</td>
      <td className="px-3 py-4">
        <div className="min-w-[130px]">
          <ProgressBar value={progress} />
          <p className="mt-1 text-xs text-[#6b6b6b]">
            {number(chapter.wordsCompleted)} / {number(chapter.wordTarget)}
          </p>
        </div>
      </td>
      <td className="px-3 py-4">{formatDate(chapter.dueDate)}</td>
      <td className="px-3 py-4 text-right">
        <Link href={`/chapters/${chapter.id}`} className="font-semibold text-primary">
          View
        </Link>
      </td>
    </tr>
  );
}

function PaymentRow({ payment }: { payment: Payment }) {
  const balance = payment.amountDue + payment.carryover - payment.amountPaid;

  return (
    <tr>
      <td className="px-3 py-4">
        <Link href={`/payments/${payment.id}`} className="font-semibold text-primary-bold hover:text-primary">
          {payment.member.name}
        </Link>
        <p className="mt-1 text-xs text-[#6b6b6b]">{payment.projectTitle}</p>
      </td>
      <td className="px-3 py-4">{payment.period}</td>
      <td className="px-3 py-4">{number(payment.wordsCompleted)}</td>
      <td className="px-3 py-4">{currency(payment.amountDue)}</td>
      <td className="px-3 py-4">{currency(balance)}</td>
      <td className="px-3 py-4">
        <Badge tone={paymentTone(payment.status)}>{payment.status}</Badge>
      </td>
      <td className="px-3 py-4 text-right">
        <Link href={`/payments/${payment.id}`} className="font-semibold text-primary">
          Details
        </Link>
      </td>
    </tr>
  );
}

function PaymentEntryRow({ entry }: { entry: PaymentEntry }) {
  return (
    <tr>
      <td className="px-3 py-4">
        <p className="font-semibold text-primary-bold">{entry.artifactTitle}</p>
        <p className="mt-1 text-xs text-[#6b6b6b]">Revision #{entry.revisionNumber}</p>
      </td>
      <td className="px-3 py-4">{entry.member.name}</td>
      <td className="px-3 py-4">{number(entry.approvedWordCount)}</td>
      <td className="px-3 py-4">{money(entry.calculatedAmount, entry.currency)}</td>
      <td className="px-3 py-4">
        <Badge tone={entry.status === "Paid" ? "green" : entry.status === "Failed" ? "red" : "yellow"}>{entry.status}</Badge>
      </td>
      <td className="px-3 py-4 text-right">
        <input aria-label={`Select ${entry.artifactTitle}`} type="checkbox" className="h-4 w-4 accent-primary" />
      </td>
    </tr>
  );
}

function PayoutBatchRow({ batch }: { batch: PayoutBatch }) {
  return (
    <tr>
      <td className="px-3 py-4">
        <p className="font-semibold text-primary-bold">{batch.name}</p>
        <p className="mt-1 text-xs text-[#6b6b6b]">{formatDate(batch.createdAt)}</p>
      </td>
      <td className="px-3 py-4">{batch.entryCount}</td>
      <td className="px-3 py-4">{money(batch.totalAmount, batch.currency)}</td>
      <td className="px-3 py-4">
        <Badge tone={batch.status === "Paid" ? "green" : batch.status === "Cancelled" ? "red" : "yellow"}>{batch.status}</Badge>
      </td>
      <td className="px-3 py-4">{batch.paidAt ? formatDate(batch.paidAt) : "Not paid"}</td>
    </tr>
  );
}

export function DashboardOverviewPage() {
  const { data, isFallback } = useOperationsData();
  const summary = data.summary;

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Today at a glance"
        title="Keep every manuscript, writer, and payment moving."
        description="A focused command center for project health, daily output, deadlines, and payroll risk."
        action={
          <PrimaryLink href="/logs/new">
            <FilePlus2 size={17} />
            New log
          </PrimaryLink>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active projects" value={number(summary.activeProjects)} hint="Projects currently in production." icon={BookIcon} />
        <StatCard label="Words today" value={number(summary.wordsToday)} hint={`${number(summary.wordsThisWeek)} words tracked this week.`} icon={FilePlus2} />
        <StatCard label="Words this month" value={number(summary.wordsThisMonth)} hint="Includes writing, outlines, edits, and revision logs." icon={CheckCircle2} />
        <StatCard label="Pending payments" value={currency(summary.pendingPayments)} hint={`${summary.overduePayments} overdue payment batch.`} icon={CreditCard} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Productivity trend">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.productivityTrend}>
                <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="words" stroke="#7e91a2" fill="#7e91a2" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Recent activity">
          <div className="space-y-4">
            {summary.recentActivity.map((item) => (
              <div key={item.id} className="border-l-2 border-primary pl-4">
                <p className="text-sm font-semibold text-primary-bold">{item.label}</p>
                <p className="mt-1 text-sm text-[#6b6b6b]">{item.detail}</p>
                <p className="mt-2 text-xs text-[#9ca3af]">{item.timestamp}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Upcoming chapter deadlines">
          <div className="space-y-3">
            {summary.upcomingDeadlines.map((chapter) => (
              <Link
                key={chapter.id}
                href={`/chapters/${chapter.id}`}
                className="flex items-center justify-between gap-4 border border-[#e5e7eb] px-4 py-3 transition hover:bg-[#f9fafb]"
              >
                <div>
                  <p className="font-semibold text-primary-bold">{chapter.title}</p>
                  <p className="mt-1 text-sm text-[#6b6b6b]">{chapter.projectTitle} / {chapter.writer.name}</p>
                </div>
                <div className="text-right">
                  <Badge tone={chapterTone(chapter.status)}>{chapter.status}</Badge>
                  <p className="mt-2 text-xs text-[#9ca3af]">{formatDate(chapter.dueDate)}</p>
                </div>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel title="Payment movement">
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.paymentTrend}>
                <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip formatter={(value) => currency(Number(value))} />
                <Bar dataKey="amount" fill="#7e91a2" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </>
  );
}

function BookIcon(props: React.ComponentProps<"svg">) {
  return <Users {...props} />;
}

export function ProjectsPage() {
  const { data, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Project management"
        title="Projects"
        description="Search, compare, and open active manuscripts without losing sight of status or deadline pressure."
        action={<PrimaryLink href="/projects/new"><Plus size={17} /> New project</PrimaryLink>}
      />
      <Filters placeholder="Search projects by title, platform, or status" />
      <Panel>
        <DataTable headers={["Project", "Platform", "Status", "Progress", "Deadline", ""]}>
          {data.projects.map((project) => <ProjectRow key={project.id} project={project} />)}
        </DataTable>
      </Panel>
    </>
  );
}

export function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, isFallback } = useOperationsData();
  const project = data.projects.find((item) => item.id === params.id) ?? data.projects[0];
  const chapters = data.chapters.filter((chapter) => chapter.projectId === project.id);
  const logs = data.logs.filter((log) => log.projectId === project.id);
  const progress = percent(project.totalWords, project.targetWords);

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow={project.platform}
        title={project.title}
        description={project.description}
        action={<PrimaryLink href="/logs/new"><FilePlus2 size={17} /> Log work</PrimaryLink>}
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Status" value={project.status} hint={`Deadline: ${formatDate(project.deadline)}`} icon={CalendarClock} />
        <StatCard label="Words" value={number(project.totalWords)} hint={`${progress}% of ${number(project.targetWords)} target.`} icon={FilePlus2} />
        <StatCard label="Chapters" value={`${project.completedChapters}/${project.totalChaptersPlanned}`} hint="Completed against planned chapters." icon={CheckCircle2} />
        <StatCard label="Team" value={number(project.members.length)} hint="Assigned contributors and managers." icon={Users} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <Panel title="Chapters" action={<SecondaryButton><Plus size={16} /> Chapter</SecondaryButton>}>
          <DataTable headers={["Chapter", "Status", "Writer", "Words", "Due", ""]}>
            {chapters.map((chapter) => <ChapterRow key={chapter.id} chapter={chapter} />)}
          </DataTable>
        </Panel>
        <Panel title="Assigned members">
          <div className="space-y-3">
            {project.members.map((member) => (
              <div key={member.id} className="flex items-center justify-between border border-[#e5e7eb] px-4 py-3">
                <div>
                  <p className="font-semibold text-primary-bold">{member.name}</p>
                  <p className="text-sm text-[#6b6b6b]">{member.role}</p>
                </div>
                <Badge tone={member.status === "Active" ? "green" : "yellow"}>{member.status}</Badge>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Recent project logs" className="mt-6">
        <DataTable headers={["Date", "Contributor", "Type", "Words", "Notes"]}>
          {logs.map((log) => (
            <tr key={log.id}>
              <td className="px-3 py-4">{formatDate(log.date)}</td>
              <td className="px-3 py-4">{log.member.name}</td>
              <td className="px-3 py-4">{log.type}</td>
              <td className="px-3 py-4">{number(log.wordsCompleted)}</td>
              <td className="px-3 py-4 text-[#6b6b6b]">{log.notes}</td>
            </tr>
          ))}
        </DataTable>
      </Panel>
    </>
  );
}

export function NewProjectPage() {
  const { data, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Project setup"
        title="New project"
        description="Create a production-ready manuscript workspace with platform, deadline, planned chapter count, and team ownership."
      />
      <form className="grid gap-5 border border-[#e5e7eb] bg-white p-5 lg:grid-cols-2">
        <FormField label="Project title">
          <input required placeholder="Viper Crown" className="form-control" />
        </FormField>
        <FormField label="Platform">
          <select required className="form-control">
            <option>Inkitt</option>
            <option>Kindle</option>
            <option>Wattpad</option>
            <option>Other</option>
          </select>
        </FormField>
        <FormField label="Deadline">
          <input required type="date" className="form-control" />
        </FormField>
        <FormField label="Total chapters planned">
          <input required min={1} type="number" placeholder="42" className="form-control" />
        </FormField>
        <FormField label="Lead manager">
          <select required className="form-control">
            {data.team.map((member) => (
              <option key={member.id}>{member.name} / {member.role}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Status">
          <select required className="form-control">
            <option>Planning</option>
            <option>Active</option>
            <option>On Hold</option>
          </select>
        </FormField>
        <FormField label="Description" className="lg:col-span-2">
          <textarea required rows={5} placeholder="Brief, platform notes, delivery rhythm, and client preferences." className="form-control resize-none" />
        </FormField>
        <div className="lg:col-span-2">
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98]">
            <Plus size={17} />
            Create project
          </button>
        </div>
      </form>
    </>
  );
}

export function ChaptersPage() {
  const { data, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Chapter tracking"
        title="Chapters"
        description="Track assignment ownership, word targets, due dates, and current production state."
        action={<PrimaryLink href="/projects"><Plus size={17} /> Add from project</PrimaryLink>}
      />
      <Filters placeholder="Search chapters by title, assignee, project, or status" />
      <Panel>
        <DataTable headers={["Chapter", "Status", "Writer", "Words", "Due", ""]}>
          {data.chapters.map((chapter) => <ChapterRow key={chapter.id} chapter={chapter} />)}
        </DataTable>
      </Panel>
    </>
  );
}

export function ChapterDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, isFallback } = useOperationsData();
  const chapter = data.chapters.find((item) => item.id === params.id) ?? data.chapters[0];
  const progress = percent(chapter.wordsCompleted, chapter.wordTarget);

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow={chapter.projectTitle}
        title={`Chapter ${chapter.number}: ${chapter.title}`}
        description={chapter.summary}
        action={<PrimaryLink href="/logs/new"><FilePlus2 size={17} /> Log progress</PrimaryLink>}
      />
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Status" value={chapter.status} hint={`Due ${formatDate(chapter.dueDate)}`} icon={CalendarClock} />
        <StatCard label="Words" value={`${number(chapter.wordsCompleted)}`} hint={`${progress}% of target complete.`} icon={FilePlus2} />
        <StatCard label="Writer" value={chapter.writer.name.split(" ")[0]} hint={chapter.writer.email} icon={Users} />
        <StatCard label="Editor" value={chapter.editor.name.split(" ")[0]} hint={chapter.editor.email} icon={CheckCircle2} />
      </div>
      <Panel title="Production notes" className="mt-6">
        <p className="text-sm leading-6 text-[#6b6b6b]">{chapter.notes}</p>
      </Panel>
    </>
  );
}

export function LogsPage() {
  const { data, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Daily word tracking"
        title="Daily logs"
        description="Review submitted words, hours, notes, and work type across the whole team."
        action={<PrimaryLink href="/logs/new"><FilePlus2 size={17} /> New log</PrimaryLink>}
      />
      <Filters placeholder="Search logs by project, contributor, date, or type" />
      <Panel>
        <DataTable headers={["Date", "Project", "Chapter", "Contributor", "Type", "Words", "Hours"]}>
          {data.logs.map((log) => (
            <tr key={log.id}>
              <td className="px-3 py-4">{formatDate(log.date)}</td>
              <td className="px-3 py-4">{log.projectTitle}</td>
              <td className="px-3 py-4">{log.chapterTitle}</td>
              <td className="px-3 py-4">{log.member.name}</td>
              <td className="px-3 py-4">{log.type}</td>
              <td className="px-3 py-4">{number(log.wordsCompleted)}</td>
              <td className="px-3 py-4">{log.hoursWorked}</td>
            </tr>
          ))}
        </DataTable>
      </Panel>
    </>
  );
}

export function NewLogPage() {
  const { data, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Submit progress"
        title="New daily log"
        description="Capture today's writing, outlining, editing, or revision work with enough detail for reporting and payroll."
      />
      <form className="grid gap-5 border border-[#e5e7eb] bg-white p-5 lg:grid-cols-2">
        <FormField label="Date">
          <input required type="date" defaultValue="2026-05-13" className="form-control" />
        </FormField>
        <FormField label="Log type">
          <select required className="form-control">
            <option>Writing</option>
            <option>Outlining</option>
            <option>Editing</option>
            <option>Revision</option>
          </select>
        </FormField>
        <FormField label="Project">
          <select required className="form-control">
            {data.projects.map((project) => <option key={project.id}>{project.title}</option>)}
          </select>
        </FormField>
        <FormField label="Chapter">
          <select required className="form-control">
            {data.chapters.map((chapter) => <option key={chapter.id}>Chapter {chapter.number}: {chapter.title}</option>)}
          </select>
        </FormField>
        <FormField label="Words completed">
          <input required min={0} type="number" placeholder="1800" className="form-control" />
        </FormField>
        <FormField label="Hours worked">
          <input required min={0} step="0.25" type="number" placeholder="3.5" className="form-control" />
        </FormField>
        <FormField label="Notes" className="lg:col-span-2">
          <textarea required rows={5} placeholder="What changed, what is blocked, and what should happen next?" className="form-control resize-none" />
        </FormField>
        <div className="lg:col-span-2">
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98]">
            <CheckCircle2 size={17} />
            Submit log
          </button>
        </div>
      </form>
    </>
  );
}

function FormField({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-2 block text-[13px] font-semibold text-primary">{label}</span>
      {children}
    </label>
  );
}

export function PaymentsPage() {
  const { data, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Payroll"
        title="Payments"
        description="Review balances, partial payments, carryovers, and overdue payout windows."
        action={<PrimaryLink href="/reports/financial"><CreditCard size={17} /> Financial report</PrimaryLink>}
      />
      <Filters placeholder="Search payments by person, project, status, or period" />
      <Panel>
        <DataTable headers={["Member", "Period", "Words", "Due", "Balance", "Status", ""]}>
          {data.payments.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}
        </DataTable>
      </Panel>
    </>
  );
}

export function PayoutQueuePage() {
  const { data, isFallback } = useOperationsData();
  const pendingEntries = data.paymentEntries.filter((entry) => entry.status !== "Paid" && entry.status !== "Cancelled");
  const queueTotal = pendingEntries.reduce((total, entry) => total + entry.calculatedAmount, 0);
  const currencyCode = pendingEntries[0]?.currency ?? "NGN";

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Payout operations"
        title="Payout queue"
        description="Authorize approved revision payments, group urgent payouts, and keep payroll decisions traceable."
        action={<PrimaryLink href="/payouts/batches"><HandCoins size={17} /> Batches</PrimaryLink>}
      />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <StatCard label="Queue total" value={money(queueTotal, currencyCode)} hint="Approved work awaiting payout action." icon={CreditCard} />
        <StatCard label="Entries" value={number(pendingEntries.length)} hint="Payment entries available for batching." icon={FilePlus2} />
        <StatCard label="Authorized" value={number(pendingEntries.filter((entry) => entry.status === "Authorized").length)} hint="Ready to include in the next paid batch." icon={CheckCircle2} />
      </div>
      <Filters placeholder="Search payout queue by contributor, artifact, or status" />
      <Panel title="Approved payable work" action={<SecondaryButton><CheckCircle2 size={16} /> Authorize selected</SecondaryButton>}>
        <DataTable headers={["Artifact", "Contributor", "Words", "Amount", "Status", ""]}>
          {pendingEntries.map((entry) => <PaymentEntryRow key={entry.id} entry={entry} />)}
        </DataTable>
      </Panel>
    </>
  );
}

export function PayoutBatchesPage() {
  const { data, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Payout operations"
        title="Payout batches"
        description="Track grouped payout runs from draft through paid, with totals and counts visible at a glance."
        action={<PrimaryLink href="/payouts/queue"><CreditCard size={17} /> Queue</PrimaryLink>}
      />
      <Panel>
        <DataTable headers={["Batch", "Entries", "Total", "Status", "Paid at"]}>
          {data.payoutBatches.map((batch) => <PayoutBatchRow key={batch.id} batch={batch} />)}
        </DataTable>
      </Panel>
    </>
  );
}

export function PaymentDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, isFallback } = useOperationsData();
  const payment = data.payments.find((item) => item.id === params.id) ?? data.payments[0];
  const balance = payment.amountDue + payment.carryover - payment.amountPaid;

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow={payment.period}
        title={`${payment.member.name} payment`}
        description={`${payment.projectTitle} payout calculated at ${currency(payment.ratePerWord)} per word.`}
        action={<SecondaryButton><CheckCircle2 size={16} /> Mark paid</SecondaryButton>}
      />
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Amount due" value={currency(payment.amountDue)} hint={`${number(payment.wordsCompleted)} words completed.`} icon={CreditCard} />
        <StatCard label="Paid" value={currency(payment.amountPaid)} hint="Recorded transactions." icon={CheckCircle2} />
        <StatCard label="Carryover" value={currency(payment.carryover)} hint="Previous balance moved forward." icon={CalendarClock} />
        <StatCard label="Balance" value={currency(balance)} hint={`Due ${formatDate(payment.dueDate)}`} icon={CreditCard} />
      </div>
      <Panel title="Transactions" className="mt-6">
        {payment.transactions.length ? (
          <DataTable headers={["Date", "Reference", "Amount", "Notes"]}>
            {payment.transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td className="px-3 py-4">{formatDate(transaction.date)}</td>
                <td className="px-3 py-4">{transaction.reference}</td>
                <td className="px-3 py-4">{currency(transaction.amount)}</td>
                <td className="px-3 py-4 text-[#6b6b6b]">{transaction.notes}</td>
              </tr>
            ))}
          </DataTable>
        ) : (
          <p className="text-sm text-[#6b6b6b]">No transactions recorded yet.</p>
        )}
      </Panel>
    </>
  );
}

export function ProductivityReportPage() {
  const { productivityReport, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Reports"
        title="Productivity"
        description="Understand team output by day, contributor, and monthly writing pace."
        action={<PrimaryLink href="/reports/financial"><CreditCard size={17} /> Financial</PrimaryLink>}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total words" value={number(productivityReport.totalWords)} hint="Tracked this month." icon={FilePlus2} />
        <StatCard label="Daily average" value={number(productivityReport.averageDailyWords)} hint="Rolling average across active days." icon={BarIcon} />
        <StatCard label="Top contributors" value={number(productivityReport.topContributors.length)} hint="Ranked by monthly output." icon={Users} />
      </div>
      <Panel title="Words by day" className="mt-6">
        <div className="h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={productivityReport.trend}>
              <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip />
              <Area type="monotone" dataKey="words" stroke="#7e91a2" fill="#7e91a2" fillOpacity={0.18} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel title="Top contributors" className="mt-6">
        <DataTable headers={["Member", "Role", "Words this month", "Projects"]}>
          {productivityReport.topContributors.map((member) => <TeamRow key={member.id} member={member} compact />)}
        </DataTable>
      </Panel>
    </>
  );
}

function BarIcon(props: React.ComponentProps<"svg">) {
  return <Filter {...props} />;
}

export function FinancialReportPage() {
  const { financialReport, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Reports"
        title="Financial"
        description="Compare payout totals, settled payments, and balances that still need action."
        action={<PrimaryLink href="/reports/productivity"><FilePlus2 size={17} /> Productivity</PrimaryLink>}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total due" value={currency(financialReport.totalDue)} hint="Gross calculated payouts." icon={CreditCard} />
        <StatCard label="Total paid" value={currency(financialReport.totalPaid)} hint="Recorded settled payments." icon={CheckCircle2} />
        <StatCard label="Outstanding" value={currency(financialReport.outstandingBalance)} hint="Balance requiring action." icon={CalendarClock} />
      </div>
      <Panel title="Payments over time" className="mt-6">
        <div className="h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={financialReport.trend}>
              <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip formatter={(value) => currency(Number(value))} />
              <Bar dataKey="amount" fill="#7e91a2" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </>
  );
}

function TeamRow({ member, compact = false }: { member: TeamMember; compact?: boolean }) {
  return (
    <tr>
      <td className="px-3 py-4">
        <p className="font-semibold text-primary-bold">{member.name}</p>
        {!compact && <p className="mt-1 text-xs text-[#6b6b6b]">{member.email}</p>}
      </td>
      <td className="px-3 py-4">{member.role}</td>
      <td className="px-3 py-4">{number(member.wordsThisMonth)}</td>
      <td className="px-3 py-4">{member.assignedProjects}</td>
      {!compact && (
        <td className="px-3 py-4">
          <Badge tone={member.status === "Active" ? "green" : "yellow"}>{member.status}</Badge>
        </td>
      )}
    </tr>
  );
}

export function TeamPage() {
  const { data, isFallback } = useOperationsData();

  return (
    <>
      <FallbackNotice isFallback={isFallback} />
      <PageHeader
        eyebrow="Leaderboard"
        title="Team Performance"
        description="Track team performance, project load, word counts, and payment status."
        action={<SecondaryButton><MailPlus size={16} /> Invite member</SecondaryButton>}
      />
      <Filters placeholder="Search by name, email, role, or project load" />
      <Panel>
        <DataTable headers={["Member", "Role", "Words", "Projects", "Status"]}>
          {data.team.map((member) => <TeamRow key={member.id} member={member} />)}
        </DataTable>
      </Panel>
    </>
  );
}

export function SettingsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Control the organization details, branding, and operational defaults used across the dashboard."
      />
      <form className="grid gap-5 border border-[#e5e7eb] bg-white p-5 lg:grid-cols-2">
        <FormField label="Organization name">
          <input required defaultValue="Layo Studio" className="form-control" />
        </FormField>
        <FormField label="Default payment schedule">
          <select required className="form-control">
            <option>Weekly payments</option>
            <option>Monthly payments</option>
            <option>Assigned-date payments</option>
          </select>
        </FormField>
        <FormField label="Primary brand color">
          <input type="color" defaultValue="#7e91a2" className="h-11 w-full border border-[#e5e7eb] bg-white px-2" />
        </FormField>
        <FormField label="Default rate per word">
          <input min={0} step="0.001" type="number" defaultValue="0.04" className="form-control" />
        </FormField>
        <div className="flex items-center justify-between border border-[#e5e7eb] px-4 py-3 lg:col-span-2">
          <div>
            <p className="font-semibold text-primary-bold">Require manager approval before payment</p>
            <p className="mt-1 text-sm text-[#6b6b6b]">Keeps payout batches from being marked paid without review.</p>
          </div>
          <input type="checkbox" defaultChecked className="h-5 w-5 accent-primary" />
        </div>
        <div className="lg:col-span-2">
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:bg-[primary-bold] hover:shadow-md active:scale-[0.98]">
            <Settings2 size={17} />
            Save settings
          </button>
        </div>
      </form>
    </>
  );
}
