"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  MessageSquare,
  PlusCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { API_BASE_URL, apiFetch } from "@/lib/api";

interface JobItem {
  id: string;
  company_name: string;
  title: string;
  description: string;
  location: string;
  work_mode: string;
  employment_type: string;
  accommodations: string[];
  saved: boolean;
}

interface ApplicationItem {
  id: string;
  job_id: string;
  job_title: string | null;
  company_name: string | null;
  status: string;
  applied_at: string;
}

interface InterviewQuestion {
  id: string;
  category: string;
  question: string;
}

export default function CareerHubPage() {
  const router = useRouter();
  const [tab, setTab] = useState<
    "jobs" | "applications" | "resume" | "guidance" | "employer"
  >("jobs");
  const [isEmployer, setIsEmployer] = useState(false);
  const [search, setSearch] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [guidance, setGuidance] = useState<{
    suggestions: string[];
    disclaimer: string;
  } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Resume state
  const [resName, setResName] = useState("");
  const [resEmail, setResEmail] = useState("");
  const [resSummary, setResSummary] = useState("");
  const [resSkills, setResSkills] = useState("");

  // Employer post job state
  const [jobCompany, setJobCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobLocation, setJobLocation] = useState("Remote");
  const [jobDesc, setJobDesc] = useState("");

  useEffect(() => {
    apiFetch<{ roles: string[]; email: string; profile: { full_name: string } | null }>(
      "/api/auth/me"
    )
      .then((me) => {
        setIsEmployer(
          me.roles.includes("Employer") || me.roles.includes("Administrator")
        );
        setResName(me.profile?.full_name ?? "");
        setResEmail(me.email);
        return Promise.all([
          apiFetch<JobItem[]>("/api/career/jobs"),
          apiFetch<ApplicationItem[]>("/api/career/applications"),
          apiFetch<InterviewQuestion[]>("/api/career/interview/questions"),
        ] as const);
      })
      .then(([j, a, q]) => {
        setJobs(j);
        setApplications(a);
        setQuestions(q);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const toggleSave = async (job: JobItem) => {
    if (job.saved) {
      await apiFetch(`/api/career/jobs/${job.id}/save`, { method: "DELETE" });
    } else {
      await apiFetch(`/api/career/jobs/${job.id}/save`, { method: "POST" });
    }
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, saved: !j.saved } : j))
    );
  };

  const applyToJob = async (jobId: string) => {
    const app = await apiFetch<ApplicationItem>("/api/career/applications", {
      method: "POST",
      body: JSON.stringify({ job_id: jobId, cover_note: "" }),
    });
    setApplications((prev) => [app, ...prev]);
    setStatusMsg("Application submitted!");
  };

  const withdrawApplication = async (appId: string) => {
    const updated = await apiFetch<ApplicationItem>(
      `/api/career/applications/${appId}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status: "Withdrawn" }),
      }
    );
    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: updated.status } : a))
    );
  };

  const saveResume = async (e: FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/career/resume", {
      method: "PUT",
      body: JSON.stringify({
        full_name: resName,
        email: resEmail,
        summary: resSummary,
        skills: resSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    setStatusMsg("Resume saved!");
  };

  const loadGuidance = async () => {
    const res = await apiFetch<{ suggestions: string[]; disclaimer: string }>(
      "/api/career/guidance",
      {
        method: "POST",
        body: JSON.stringify({
          skills: resSkills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          target_role: "Software Developer",
        }),
      }
    );
    setGuidance(res);
  };

  const createJob = async (e: FormEvent) => {
    e.preventDefault();
    const created = await apiFetch<JobItem>("/api/career/jobs", {
      method: "POST",
      body: JSON.stringify({
        company_name: jobCompany,
        title: jobTitle,
        location: jobLocation,
        description: jobDesc,
        work_mode: "remote",
        accommodations: ["Live captions", "Text-based communication"],
      }),
    });
    setJobs((prev) => [created, ...prev]);
    setJobCompany("");
    setJobTitle("");
    setJobDesc("");
    setStatusMsg("Job listing published!");
  };

  const filteredJobs = jobs.filter(
    (j) =>
      (j.title.toLowerCase().includes(search.toLowerCase()) ||
        j.company_name.toLowerCase().includes(search.toLowerCase())) &&
      (!workMode || j.work_mode === workMode)
  );

  return (
    <div id="main-content" className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <h1 className="text-lg font-bold sm:text-xl">Accessible Career Hub</h1>
          </div>

          <Link
            href="/dashboard/communication"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
          >
            <MessageSquare className="h-3.5 w-3.5 text-primary" />
            <span>Interview Comm Tool</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {statusMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist">
          {[
            { id: "jobs", label: "Jobs & Internships" },
            { id: "applications", label: `Applications (${applications.length})` },
            { id: "resume", label: "Resume Builder" },
            { id: "guidance", label: "Guidance & Interview Prep" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card"
              }`}
            >
              {t.label}
            </button>
          ))}
          {isEmployer && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "employer"}
              onClick={() => setTab("employer")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === "employer"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card"
              }`}
            >
              Employer Studio
            </button>
          )}
        </div>

        {tab === "jobs" && (
          <section className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search jobs or companies..."
                  className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-3 text-sm"
                />
              </div>
              <select
                aria-label="Filter by work mode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="rounded-xl border border-border bg-card px-3 py-2 text-sm"
              >
                <option value="">All Work Modes</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
                <Briefcase className="mx-auto h-8 w-8 text-primary" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No published job listings yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredJobs.map((j) => (
                  <div
                    key={j.id}
                    className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-primary flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          <span>{j.company_name}</span>
                        </p>
                        <h2 className="text-lg font-bold">{j.title}</h2>
                        <p className="text-xs text-muted-foreground">
                          {j.location} &bull; {j.work_mode} &bull; {j.employment_type}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSave(j)}
                        aria-label={j.saved ? "Unsave job" : "Save job"}
                        className={`rounded-xl p-2 ${
                          j.saved ? "bg-primary/10 text-primary" : "text-muted-foreground"
                        }`}
                      >
                        <Bookmark className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm text-muted-foreground">{j.description}</p>
                    <button
                      type="button"
                      onClick={() => applyToJob(j.id)}
                      className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                    >
                      Apply Now
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "applications" && (
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold">My Applications</h2>
            {applications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No applications yet.</p>
            ) : (
              applications.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-2xl bg-background p-4 text-sm"
                >
                  <div>
                    <p className="font-semibold">{a.job_title ?? "Job Application"}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.company_name ?? ""} &bull; Status: {a.status}
                    </p>
                  </div>
                  {a.status !== "Withdrawn" && (
                    <button
                      type="button"
                      onClick={() => withdrawApplication(a.id)}
                      className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-red-600"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              ))
            )}
          </section>
        )}

        {tab === "resume" && (
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm max-w-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold">Resume Builder</h2>
              </div>
              <a
                href={`${API_BASE_URL}/api/career/resume/pdf`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-primary/5"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Resume</span>
              </a>
            </div>
            <form onSubmit={saveResume} className="space-y-3">
              <input
                type="text"
                required
                value={resName}
                onChange={(e) => setResName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                value={resEmail}
                onChange={(e) => setResEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                value={resSummary}
                onChange={(e) => setResSummary(e.target.value)}
                placeholder="Professional summary..."
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={resSkills}
                onChange={(e) => setResSkills(e.target.value)}
                placeholder="Skills (comma-separated, e.g., React, Python, ISL)"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Save Resume
              </button>
            </form>
          </section>
        )}

        {tab === "guidance" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h2 className="text-lg font-bold">Career Guidance</h2>
                </div>
                <button
                  type="button"
                  onClick={loadGuidance}
                  className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
                >
                  Generate Guidance
                </button>
              </div>
              {guidance && (
                <div className="space-y-2 text-sm">
                  <ul className="list-disc pl-5 space-y-1">
                    {guidance.suggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted-foreground">{guidance.disclaimer}</p>
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-bold">Interview Practice Questions</h2>
              {questions.map((q) => (
                <div key={q.id} className="rounded-2xl bg-background p-3.5 text-sm">
                  <span className="text-xs font-semibold text-primary">{q.category}</span>
                  <p className="mt-0.5">{q.question}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "employer" && isEmployer && (
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm max-w-xl space-y-4">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold">Post Inclusive Job</h2>
            </div>
            <form onSubmit={createJob} className="space-y-3">
              <input
                type="text"
                required
                value={jobCompany}
                onChange={(e) => setJobCompany(e.target.value)}
                placeholder="Company Name"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Job Title"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={jobLocation}
                onChange={(e) => setJobLocation(e.target.value)}
                placeholder="Location"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                required
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                placeholder="Job description & accommodations..."
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Publish Job
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
