"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Cpu,
  FileText,
  Flag,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type AdminSection =
  | "overview"
  | "users"
  | "teacher-verification"
  | "employer-verification"
  | "courses"
  | "moderation"
  | "reports"
  | "analytics"
  | "ai-models"
  | "emergency"
  | "audit-logs"
  | "settings";

const SIDEBAR_ITEMS: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "User Management", icon: Users },
  { id: "teacher-verification", label: "Teacher Verification", icon: UserCheck },
  { id: "employer-verification", label: "Employer Verification", icon: Briefcase },
  { id: "courses", label: "Course Management", icon: BookOpen },
  { id: "moderation", label: "Community Moderation", icon: ShieldAlert },
  { id: "reports", label: "Reports & Complaints", icon: Flag },
  { id: "analytics", label: "Platform Analytics", icon: BarChart3 },
  { id: "ai-models", label: "AI Model Monitoring", icon: Cpu },
  { id: "emergency", label: "Emergency Monitoring", icon: AlertTriangle },
  { id: "audit-logs", label: "Audit Logs", icon: FileText },
  { id: "settings", label: "Admin Settings", icon: Settings },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>("overview");
  const [authorized, setAuthorized] = useState(false);
  const [overview, setOverview] = useState<Record<string, number> | null>(null);
  const [users, setUsers] = useState<
    { id: string; email: string; full_name: string; user_type: string; is_active: boolean; roles: string[] }[]
  >([]);
  const [courses, setCourses] = useState<
    { id: string; title: string; subject: string; is_published: boolean }[]
  >([]);
  const [reports, setReports] = useState<
    { id: string; target_type: string; reason: string; status: string }[]
  >([]);
  const [auditLogs, setAuditLogs] = useState<
    { id: string; action: string; target_resource: string; created_at: string }[]
  >([]);
  const [analytics, setAnalytics] = useState<Record<string, number> | null>(null);
  const [aiStatus, setAiStatus] = useState<{ models_available: boolean; saved_recognition_sessions: number } | null>(null);
  const [emergencySummary, setEmergencySummary] = useState<{ total_requests: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ roles: string[] }>("/api/auth/me")
      .then((me) => {
        if (!me.roles.includes("Administrator")) {
          router.push("/dashboard");
          return;
        }
        setAuthorized(true);
        return Promise.all([
          apiFetch<Record<string, number>>("/api/admin/overview"),
          apiFetch<typeof users>("/api/admin/users"),
          apiFetch<typeof courses>("/api/admin/courses"),
          apiFetch<typeof reports>("/api/admin/reports"),
          apiFetch<typeof auditLogs>("/api/admin/audit-logs"),
          apiFetch<Record<string, number>>("/api/admin/analytics"),
          apiFetch<typeof aiStatus>("/api/admin/ai-models"),
          apiFetch<typeof emergencySummary>("/api/admin/emergency"),
        ] as const);
      })
      .then((res) => {
        if (!res) return;
        setOverview(res[0]);
        setUsers(res[1]);
        setCourses(res[2]);
        setReports(res[3]);
        setAuditLogs(res[4]);
        setAnalytics(res[5]);
        setAiStatus(res[6]);
        setEmergencySummary(res[7]);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const toggleUserActive = async (id: string, current: boolean) => {
    await apiFetch(`/api/admin/users/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ is_active: !current, reason: "Admin console toggle" }),
    });
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, is_active: !current } : u))
    );
    setStatusMsg("User status updated.");
  };

  const toggleCoursePublish = async (id: string, current: boolean) => {
    await apiFetch(`/api/admin/courses/${id}/publish`, {
      method: "PUT",
      body: JSON.stringify({ is_published: !current, reason: "Admin review" }),
    });
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, is_published: !current } : c))
    );
    setStatusMsg("Course publish status updated.");
  };

  const resolveReport = async (id: string) => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status: "resolved", hide_content: false, notes: "Reviewed" }),
    });
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "resolved" } : r))
    );
    setStatusMsg("Report resolved.");
  };

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-sm text-muted-foreground">
        Verifying Administrator access...
      </div>
    );
  }

  return (
    <div id="main-content" className="min-h-screen flex bg-background text-foreground">
      {/* Admin Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card p-4 lg:block">
        <div className="mb-6 px-2 flex items-center justify-between">
          <span className="text-lg font-bold">
            Sign<span className="text-primary">Bridge</span> Admin
          </span>
        </div>
        <nav aria-label="Admin Navigation">
          <ul className="space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                      section === item.id
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-muted-foreground hover:bg-primary/5 hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-card/95 px-6 backdrop-blur-md">
          <h1 className="text-lg font-bold capitalize">
            {SIDEBAR_ITEMS.find((i) => i.id === section)?.label}
          </h1>
          <Link href="/dashboard" className="text-xs font-semibold text-primary hover:underline">
            Exit to User Dashboard &rarr;
          </Link>
        </header>

        <main className="p-6 space-y-6 max-w-6xl">
          {statusMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {section === "overview" && overview && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {Object.entries(overview).map(([k, v]) => (
                <div key={k} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    {k.replace(/_/g, " ")}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-primary">{v}</p>
                </div>
              ))}
            </div>
          )}

          {section === "users" && (
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3">
              <h2 className="font-bold">Registered Users ({users.length})</h2>
              <div className="space-y-2">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-2xl bg-background p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">
                        {u.full_name || u.email} ({u.user_type})
                      </p>
                      <p className="text-muted-foreground">
                        {u.email} &bull; Roles: {u.roles.join(", ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleUserActive(u.id, u.is_active)}
                      className="rounded-xl border border-border px-3 py-1.5 font-medium"
                    >
                      {u.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === "courses" && (
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3">
              <h2 className="font-bold">Courses ({courses.length})</h2>
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl bg-background p-3 text-xs"
                >
                  <span>
                    <strong>{c.title}</strong> ({c.subject})
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleCoursePublish(c.id, c.is_published)}
                    className="rounded-xl border border-border px-3 py-1.5"
                  >
                    {c.is_published ? "Unpublish" : "Publish"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {(section === "reports" || section === "moderation") && (
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3">
              <h2 className="font-bold">Reports ({reports.length})</h2>
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-2xl bg-background p-3 text-xs"
                >
                  <span>
                    <strong>{r.target_type}</strong>: {r.reason} ({r.status})
                  </span>
                  {r.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => resolveReport(r.id)}
                      className="rounded-xl bg-primary px-3 py-1.5 text-primary-foreground"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {section === "analytics" && analytics && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Object.entries(analytics).map(([k, v]) => (
                <div key={k} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <Activity className="h-4 w-4 text-primary mb-1" />
                  <p className="text-xs text-muted-foreground">{k.replace(/_/g, " ")}</p>
                  <p className="text-2xl font-bold">{v}</p>
                </div>
              ))}
            </div>
          )}

          {section === "ai-models" && aiStatus && (
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-2 text-sm">
              <p>
                <strong>Trained Models Available:</strong>{" "}
                {aiStatus.models_available ? "Yes" : "No (ml/models/ empty)"}
              </p>
              <p>
                <strong>Saved Recognition Sessions:</strong>{" "}
                {aiStatus.saved_recognition_sessions}
              </p>
            </div>
          )}

          {section === "emergency" && emergencySummary && (
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm text-sm">
              <p>
                <strong>Total Emergency Requests (Least-Privilege Summary):</strong>{" "}
                {emergencySummary.total_requests}
              </p>
            </div>
          )}

          {section === "audit-logs" && (
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-2">
              <h2 className="font-bold">Admin Audit Logs</h2>
              {auditLogs.map((l) => (
                <div key={l.id} className="rounded-xl bg-background p-3 text-xs">
                  <strong>{l.action}</strong> &bull; {l.target_resource} &bull;{" "}
                  {new Date(l.created_at).toLocaleString()}
                </div>
              ))}
            </div>
          )}

          {(section === "teacher-verification" ||
            section === "employer-verification" ||
            section === "settings") && (
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm text-sm text-muted-foreground">
              Manage {section.replace(/-/g, " ")} via `/api/admin/*` or{" "}
              <Link href="/profile-setup" className="text-primary font-semibold underline">
                Account Settings
              </Link>
              .
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
