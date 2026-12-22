"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  HelpCircle,
  Sparkles,
  Trophy,
} from "lucide-react";
import { API_BASE_URL, apiFetch } from "@/lib/api";

interface CourseItem {
  id: string;
  slug: string;
  title: string;
  level: string;
  description: string;
  estimated_minutes: number;
  lessons_count: number;
  completed_lessons: number;
  enrolled: boolean;
  quiz_id: string | null;
}

interface LessonSummary {
  id: string;
  title: string;
  duration_minutes: number;
  order_index: number;
  completed: boolean;
}

interface CourseDetail extends CourseItem {
  lessons: LessonSummary[];
}

interface LessonDetail {
  id: string;
  course_id: string;
  course_title: string;
  title: string;
  introduction: string;
  objectives: string[];
  explanation: string;
  practice_activity: string;
  media_reference: string;
  transcript: string;
  duration_minutes: number;
  completed: boolean;
  prev_lesson_id: string | null;
  next_lesson_id: string | null;
}

interface QuizQuestion {
  id: string;
  question_type: string;
  prompt: string;
  options: string[];
}

interface QuizDetail {
  id: string;
  course_id: string;
  title: string;
  passing_score: number;
  time_limit_seconds: number;
  questions: QuizQuestion[];
}

interface QuizResult {
  score: number;
  passed: boolean;
  total_questions: number;
  correct_count: number;
  feedback: {
    question_id: string;
    correct: boolean;
    correct_answer: string;
    explanation: string;
  }[];
}

interface ProgressData {
  enrolled_courses: number;
  completed_lessons: number;
  total_lessons: number;
  overall_percent: number;
  passed_quizzes: number;
  learning_minutes: number;
  current_level: string;
  certificates_count: number;
}

interface AchievementItem {
  id: string;
  code: string;
  title: string;
  description: string;
  earned: boolean;
}

interface CertificateItem {
  id: string;
  course_id: string;
  course_title: string;
  certificate_code: string;
  issued_at: string;
  disclaimer: string;
}

const ISL_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function ISLAcademyPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"courses" | "alphabet" | "practice" | "awards">("courses");
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<CourseDetail | null>(null);
  const [activeLesson, setActiveLesson] = useState<LessonDetail | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<QuizDetail | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [alphabetIndex, setAlphabetIndex] = useState(0);
  const [learnedLetters, setLearnedLetters] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [c, p, a, cert] = await Promise.all([
        apiFetch<CourseItem[]>("/api/isl/courses"),
        apiFetch<ProgressData>("/api/isl/progress"),
        apiFetch<AchievementItem[]>("/api/isl/achievements"),
        apiFetch<CertificateItem[]>("/api/isl/certificates"),
      ]);
      setCourses(c);
      setProgress(p);
      setAchievements(a);
      setCertificates(cert);
    } catch {
      router.push("/login");
    }
  }, [router]);

  useEffect(() => {
    apiFetch<CourseItem[]>("/api/isl/courses")
      .then((c) => {
        setCourses(c);
        return Promise.all([
          apiFetch<ProgressData>("/api/isl/progress"),
          apiFetch<AchievementItem[]>("/api/isl/achievements"),
          apiFetch<CertificateItem[]>("/api/isl/certificates"),
        ] as const);
      })
      .then(([p, a, cert]) => {
        setProgress(p);
        setAchievements(a);
        setCertificates(cert);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const openCourse = async (courseId: string) => {
    const detail = await apiFetch<CourseDetail>(`/api/isl/courses/${courseId}`);
    setSelectedCourse(detail);
    setActiveLesson(null);
    setActiveQuiz(null);
    setQuizResult(null);
  };

  const enrollCourse = async (courseId: string) => {
    await apiFetch(`/api/isl/courses/${courseId}/enroll`, { method: "POST" });
    setStatusMsg("Enrolled in course!");
    await loadAll();
    await openCourse(courseId);
  };

  const openLesson = async (lessonId: string) => {
    const lesson = await apiFetch<LessonDetail>(`/api/isl/lessons/${lessonId}`);
    setActiveLesson(lesson);
    setActiveQuiz(null);
  };

  const completeLesson = async (lessonId: string) => {
    await apiFetch(`/api/isl/lessons/${lessonId}/complete`, { method: "POST" });
    setStatusMsg("Lesson marked as complete!");
    await loadAll();
    if (selectedCourse) await openCourse(selectedCourse.id);
    await openLesson(lessonId);
  };

  const openQuiz = async (quizId: string) => {
    const quiz = await apiFetch<QuizDetail>(`/api/isl/quizzes/${quizId}`);
    setActiveQuiz(quiz);
    setActiveLesson(null);
    setQuizAnswers({});
    setQuizResult(null);
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    const res = await apiFetch<QuizResult>(`/api/isl/quizzes/${activeQuiz.id}/submit`, {
      method: "POST",
      body: JSON.stringify({ answers: quizAnswers }),
    });
    setQuizResult(res);
    await loadAll();
  };

  const currentLetter = ISL_ALPHABET[alphabetIndex];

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
            <h1 className="text-lg font-bold sm:text-xl">ISL Learning Academy</h1>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-primary">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            <span>{progress?.current_level ?? "Beginner"} Level</span>
          </div>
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
            <p className="text-xs text-muted-foreground">Overall Progress</p>
            <p className="mt-1 text-2xl font-bold text-primary">
              {progress?.overall_percent ?? 0}%
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Completed Lessons</p>
            <p className="mt-1 text-2xl font-bold">
              {progress?.completed_lessons ?? 0} / {progress?.total_lessons ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Learning Time</p>
            <p className="mt-1 text-2xl font-bold">
              {progress?.learning_minutes ?? 0} min
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Certificates</p>
            <p className="mt-1 text-2xl font-bold">
              {progress?.certificates_count ?? 0}
            </p>
          </div>
        </section>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist">
          {[
            { id: "courses", label: "Courses & Lessons" },
            { id: "alphabet", label: "ISL Alphabet (A–Z)" },
            { id: "practice", label: "Practice Studio" },
            { id: "awards", label: "Badges & Certificates" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:bg-primary/5"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: Courses, Lesson Player & Quiz */}
        {tab === "courses" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      {course.level}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {course.estimated_minutes} min
                    </span>
                  </div>
                  <h2 className="text-lg font-bold">{course.title}</h2>
                  <p className="text-sm text-muted-foreground">{course.description}</p>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {course.completed_lessons}/{course.lessons_count} lessons
                    </span>
                    <div className="flex gap-2">
                      {!course.enrolled && (
                        <button
                          type="button"
                          onClick={() => enrollCourse(course.id)}
                          className="rounded-xl border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
                        >
                          Enroll
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openCourse(course.id)}
                        className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                      >
                        Open Course
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-7">
              {activeLesson ? (
                <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary">
                      {activeLesson.course_title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {activeLesson.duration_minutes} min
                    </span>
                  </div>
                  <h2 className="text-xl font-bold">{activeLesson.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {activeLesson.introduction}
                  </p>
                  <div className="rounded-2xl bg-background p-4 space-y-2">
                    <p className="text-xs font-semibold uppercase text-primary">
                      {activeLesson.media_reference}
                    </p>
                    <p className="text-sm">{activeLesson.explanation}</p>
                    <p className="text-xs italic text-muted-foreground">
                      Transcript: {activeLesson.transcript}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                    <p className="text-xs font-semibold text-primary">Practice Activity</p>
                    <p className="mt-1 text-sm">{activeLesson.practice_activity}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex gap-2">
                      {activeLesson.prev_lesson_id && (
                        <button
                          type="button"
                          onClick={() => openLesson(activeLesson.prev_lesson_id!)}
                          className="rounded-xl border border-border px-3 py-2 text-xs font-medium"
                        >
                          &larr; Previous
                        </button>
                      )}
                      {activeLesson.next_lesson_id && (
                        <button
                          type="button"
                          onClick={() => openLesson(activeLesson.next_lesson_id!)}
                          className="rounded-xl border border-border px-3 py-2 text-xs font-medium"
                        >
                          Next &rarr;
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => completeLesson(activeLesson.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {activeLesson.completed ? "Completed" : "Mark Lesson Complete"}
                      </span>
                    </button>
                  </div>
                </div>
              ) : activeQuiz ? (
                <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-5">
                  <h2 className="text-xl font-bold">{activeQuiz.title}</h2>
                  {activeQuiz.questions.map((q, idx) => (
                    <div key={q.id} className="space-y-2 rounded-2xl bg-background p-4">
                      <p className="text-sm font-semibold">
                        {idx + 1}. {q.prompt}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt) => (
                          <label
                            key={opt}
                            className="flex items-center gap-2 text-sm cursor-pointer"
                          >
                            <input
                              type="radio"
                              name={q.id}
                              value={opt}
                              checked={quizAnswers[q.id] === opt}
                              onChange={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: opt }))
                              }
                              className="accent-primary"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={submitQuiz}
                    className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
                  >
                    Submit Quiz
                  </button>
                  {quizResult && (
                    <div className="rounded-2xl border border-border bg-background p-4 space-y-2">
                      <p className="font-bold">
                        Score: {quizResult.score}% (
                        {quizResult.passed ? "Passed!" : "Try Again"})
                      </p>
                      {quizResult.feedback.map((f) => (
                        <p key={f.question_id} className="text-xs text-muted-foreground">
                          {f.correct ? "✓" : "✗"} {f.explanation}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ) : selectedCourse ? (
                <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
                  <h2 className="text-xl font-bold">{selectedCourse.title}</h2>
                  <ul className="space-y-2">
                    {selectedCourse.lessons.map((l) => (
                      <li
                        key={l.id}
                        className="flex items-center justify-between rounded-2xl bg-background p-3.5"
                      >
                        <div>
                          <p className="text-sm font-semibold">{l.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {l.duration_minutes} min {l.completed ? "• Completed" : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openLesson(l.id)}
                          className="rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"
                        >
                          Start Lesson
                        </button>
                      </li>
                    ))}
                  </ul>
                  {selectedCourse.quiz_id && (
                    <button
                      type="button"
                      onClick={() => openQuiz(selectedCourse.quiz_id!)}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span>Take Course Quiz</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
                  <BookOpen className="mx-auto h-8 w-8 text-primary" />
                  <p className="mt-3 text-sm text-muted-foreground">
                    Select a course on the left to view lessons and quizzes.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ISL Alphabet Studio */}
        {tab === "alphabet" && (
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">ISL Two-Handed Alphabet (A–Z)</h2>
                <p className="text-sm text-muted-foreground">
                  Authentic Indian Sign Language fingerspelling guide ({learnedLetters.length}/26 practiced).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setLearnedLetters((prev) =>
                    prev.includes(currentLetter) ? prev : [...prev, currentLetter]
                  )
                }
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                {learnedLetters.includes(currentLetter)
                  ? `✓ ${currentLetter} Learned`
                  : `Mark ${currentLetter} as Learned`}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ISL_ALPHABET.map((letter, idx) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => setAlphabetIndex(idx)}
                  className={`h-9 w-9 rounded-lg text-sm font-bold transition-colors ${
                    idx === alphabetIndex
                      ? "bg-primary text-primary-foreground"
                      : learnedLetters.includes(letter)
                      ? "bg-emerald-100 text-emerald-800"
                      : "border border-border bg-background"
                  }`}
                >
                  {letter}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-background p-6">
              <button
                type="button"
                disabled={alphabetIndex === 0}
                onClick={() => setAlphabetIndex((i) => Math.max(0, i - 1))}
                className="rounded-xl border border-border px-3 py-2 text-sm disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="text-center space-y-2">
                <span className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-4xl font-bold text-primary">
                  {currentLetter}
                </span>
                <p className="text-sm font-medium">
                  ISL Two-Handed Sign for &ldquo;{currentLetter}&rdquo;
                </p>
              </div>
              <button
                type="button"
                disabled={alphabetIndex === ISL_ALPHABET.length - 1}
                onClick={() =>
                  setAlphabetIndex((i) => Math.min(ISL_ALPHABET.length - 1, i + 1))
                }
                className="rounded-xl border border-border px-3 py-2 text-sm disabled:opacity-40"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {/* TAB 3: Practice Studio */}
        {tab === "practice" && (
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
              <Sparkles className="h-6 w-6 text-primary" />
              <h2 className="text-lg font-bold">Daily Practice Challenge</h2>
              <p className="text-sm text-muted-foreground">
                Fingerspell your full name in two-handed ISL and practice 5 everyday greetings in front of a mirror.
              </p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-3">
              <BookOpen className="h-6 w-6 text-primary" />
              <h2 className="text-lg font-bold">Vocabulary Flashcards</h2>
              <p className="text-sm text-muted-foreground">
                Review Hello, Thank You, Help, Understand, Family, and Workplace signs from your enrolled courses.
              </p>
            </div>
          </section>
        )}

        {/* TAB 4: Badges & Certificates */}
        {tab === "awards" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold">Achievement Badges</h2>
              </div>
              <ul className="space-y-2.5">
                {achievements.map((a) => (
                  <li
                    key={a.id}
                    className={`rounded-2xl border p-4 ${
                      a.earned
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-background opacity-70"
                    }`}
                  >
                    <p className="text-sm font-bold">
                      {a.earned ? "🏆 " : ""}
                      {a.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold">Learning Certificates</h2>
              </div>
              {certificates.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Complete all lessons and pass a course quiz to earn your SignBridge learning certificate.
                </p>
              ) : (
                <ul className="space-y-3">
                  {certificates.map((cert) => (
                    <li
                      key={cert.id}
                      className="rounded-2xl border border-border bg-background p-4 space-y-2"
                    >
                      <p className="font-bold text-sm">{cert.course_title}</p>
                      <p className="text-xs text-muted-foreground">
                        Code: {cert.certificate_code} &bull; {cert.disclaimer}
                      </p>
                      <a
                        href={`${API_BASE_URL}/api/isl/certificates/${cert.id}/download`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Certificate</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
