"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  PlusCircle,
  Search,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface CourseItem {
  id: string;
  title: string;
  description: string;
  subject: string;
  category: string;
  is_published: boolean;
  enrolled: boolean;
  progress_percent: number;
}

interface AssignmentItem {
  id: string;
  course_id: string;
  title: string;
  description: string;
  due_at: string;
  max_marks: number;
}

interface SubmissionItem {
  id: string;
  assignment_id: string;
  answer_text: string;
  status: string;
  marks_awarded: number | null;
  feedback: string | null;
}

interface AnnouncementItem {
  id: string;
  course_id: string;
  title: string;
  message: string;
  created_at: string;
}

interface ProgressData {
  enrolled_courses: number;
  completed_assignments: number;
  total_assignments: number;
  average_marks: number;
}

export default function EducationPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"courses" | "assignments" | "announcements" | "teacher">("courses");
  const [isTeacher, setIsTeacher] = useState(false);
  const [search, setSearch] = useState("");
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [answerMap, setAnswerMap] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Teacher create course form
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [newCategory, setNewCategory] = useState("STEM");

  useEffect(() => {
    apiFetch<{ roles: string[] }>("/api/auth/me")
      .then((me) => {
        setIsTeacher(
          me.roles.includes("Teacher") || me.roles.includes("Administrator")
        );
        return Promise.all([
          apiFetch<CourseItem[]>("/api/education/courses"),
          apiFetch<AssignmentItem[]>("/api/education/assignments"),
          apiFetch<SubmissionItem[]>("/api/education/submissions"),
          apiFetch<AnnouncementItem[]>("/api/education/announcements"),
          apiFetch<ProgressData>("/api/education/progress"),
        ] as const);
      })
      .then(([c, a, s, ann, p]) => {
        setCourses(c);
        setAssignments(a);
        setSubmissions(s);
        setAnnouncements(ann);
        setProgress(p);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const enrollCourse = async (courseId: string) => {
    await apiFetch(`/api/education/courses/${courseId}/enroll`, { method: "POST" });
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, enrolled: true } : c))
    );
    setStatusMsg("Enrolled in course!");
  };

  const submitAssignment = async (assignmentId: string) => {
    const answer = answerMap[assignmentId]?.trim();
    if (!answer) return;
    const sub = await apiFetch<SubmissionItem>(
      `/api/education/assignments/${assignmentId}/submit`,
      {
        method: "POST",
        body: JSON.stringify({ answer_text: answer }),
      }
    );
    setSubmissions((prev) => [sub, ...prev]);
    setAnswerMap((prev) => ({ ...prev, [assignmentId]: "" }));
    setStatusMsg("Assignment submitted!");
  };

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    const created = await apiFetch<CourseItem>("/api/education/courses", {
      method: "POST",
      body: JSON.stringify({
        title: newTitle,
        description: newDesc,
        subject: newSubject,
        category: newCategory,
        is_published: true,
      }),
    });
    setCourses((prev) => [created, ...prev]);
    setNewTitle("");
    setNewDesc("");
    setNewSubject("");
    setStatusMsg("Course created and published!");
  };

  const filteredCourses = courses.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.subject.toLowerCase().includes(search.toLowerCase())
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
            <h1 className="text-lg font-bold sm:text-xl">Accessible Education Portal</h1>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <GraduationCap className="h-4 w-4" />
            <span>{isTeacher ? "Teacher & Student" : "Student"}</span>
          </span>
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

        {/* Progress Summary */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Enrolled Courses</p>
            <p className="mt-1 text-2xl font-bold text-primary">
              {progress?.enrolled_courses ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Submissions</p>
            <p className="mt-1 text-2xl font-bold">
              {progress?.completed_assignments ?? 0} / {progress?.total_assignments ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Average Marks</p>
            <p className="mt-1 text-2xl font-bold">{progress?.average_marks ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Announcements</p>
            <p className="mt-1 text-2xl font-bold">{announcements.length}</p>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "courses"}
            onClick={() => setTab("courses")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === "courses"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card"
            }`}
          >
            Courses
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "assignments"}
            onClick={() => setTab("assignments")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === "assignments"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card"
            }`}
          >
            Assignments &amp; Grades
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "announcements"}
            onClick={() => setTab("announcements")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === "announcements"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card"
            }`}
          >
            Announcements
          </button>
          {isTeacher && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "teacher"}
              onClick={() => setTab("teacher")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === "teacher"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card"
              }`}
            >
              Teacher Studio
            </button>
          )}
        </div>

        {tab === "courses" && (
          <section className="space-y-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses by title or subject..."
                className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-3 text-sm"
              />
            </div>

            {filteredCourses.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-primary" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No published courses available yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredCourses.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between rounded-3xl border border-border bg-card p-5 shadow-sm"
                  >
                    <div>
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                        {c.category} &bull; {c.subject}
                      </span>
                      <h2 className="mt-3 text-lg font-bold">{c.title}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {c.enrolled ? "Enrolled" : "Open for enrollment"}
                      </span>
                      {!c.enrolled && (
                        <button
                          type="button"
                          onClick={() => enrollCourse(c.id)}
                          className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
                        >
                          Enroll
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "assignments" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold">Assignments</h2>
              </div>
              {assignments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No assignments posted yet.</p>
              ) : (
                assignments.map((a) => (
                  <div key={a.id} className="rounded-2xl bg-background p-4 space-y-2">
                    <p className="font-semibold text-sm">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                    <textarea
                      rows={2}
                      value={answerMap[a.id] ?? ""}
                      onChange={(e) =>
                        setAnswerMap((prev) => ({ ...prev, [a.id]: e.target.value }))
                      }
                      placeholder="Write your answer..."
                      className="w-full rounded-xl border border-border bg-card p-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => submitAssignment(a.id)}
                      className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                    >
                      Submit
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold">My Submissions &amp; Grades</h2>
              {submissions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No submissions yet.</p>
              ) : (
                submissions.map((s) => (
                  <div key={s.id} className="rounded-2xl bg-background p-4 text-xs space-y-1">
                    <p className="font-semibold">Status: {s.status}</p>
                    <p className="text-muted-foreground">{s.answer_text}</p>
                    {s.marks_awarded !== null && (
                      <p className="font-bold text-primary">
                        Marks: {s.marks_awarded} {s.feedback ? `• ${s.feedback}` : ""}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {tab === "announcements" && (
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold">Course Announcements</h2>
            </div>
            {announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements yet.</p>
            ) : (
              announcements.map((ann) => (
                <div key={ann.id} className="rounded-2xl bg-background p-4">
                  <p className="font-semibold text-sm">{ann.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{ann.message}</p>
                </div>
              ))
            )}
          </section>
        )}

        {tab === "teacher" && isTeacher && (
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm max-w-xl space-y-4">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold">Create &amp; Publish Course</h2>
            </div>
            <form onSubmit={handleCreateCourse} className="space-y-3">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Course Title"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Subject (e.g., Science, Mathematics)"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Category (e.g., STEM)"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                required
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Course description..."
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Publish Course
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
