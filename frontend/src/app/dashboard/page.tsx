"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  Bell,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  GraduationCap,
  Languages,
  MessageSquare,
  PhoneCall,
  SlidersHorizontal,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { apiFetch } from "@/lib/api";
import type {
  ActivityItem,
  DashboardOverviewResponse,
  NotificationItem,
  RecommendationItem,
} from "@/types/dashboard";

const QUICK_ACCESS_CARDS = [
  {
    title: "Smart Communication",
    description: "Real-time sign-to-text & speech translation.",
    href: "/dashboard/communication",
    icon: MessageSquare,
  },
  {
    title: "Learn Sign Language",
    description: "Structured ISL lessons for every skill level.",
    href: "/dashboard/isl-academy",
    icon: BookOpen,
  },
  {
    title: "Sign Dictionary",
    description: "Browse everyday Indian Sign Language signs.",
    href: "/#isl-academy",
    icon: Languages,
  },
  {
    title: "Accessible Education",
    description: "Visual-first courses and captioned study tools.",
    href: "/dashboard/education",
    icon: GraduationCap,
  },
  {
    title: "Career Opportunities",
    description: "Explore inclusive employers and Deaf mentors.",
    href: "/dashboard/career",
    icon: Briefcase,
  },
  {
    title: "Emergency Assistance",
    description: "Quick-access text & location emergency support.",
    href: "/dashboard/emergency",
    icon: PhoneCall,
  },
  {
    title: "3D ISL Avatar Studio",
    description: "Watch interactive 3D ISL sign demonstrations.",
    href: "/dashboard/isl-avatar",
    icon: Sparkles,
  },
  {
    title: "Smart ISL Practice",
    description: "Practice ISL signs with webcam & AI feedback.",
    href: "/dashboard/isl-practice",
    icon: Compass,
  },
  {
    title: "Smart Sound Alerts",
    description: "Visual & vibration alerts for environmental sounds.",
    href: "/dashboard/sound-alerts",
    icon: Bell,
  },
  {
    title: "AI Sign Recognition",
    description: "Recognize ISL signs live using your camera.",
    href: "/dashboard/ai-sign-recognition",
    icon: Activity,
  },
  {
    title: "Multilingual Translator",
    description: "Translate text & speech across 15 languages.",
    href: "/dashboard/translator",
    icon: Languages,
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [savingA11y, setSavingA11y] = useState(false);
  const [a11yMessage, setA11yMessage] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<"normal" | "large">("normal");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([
      apiFetch<DashboardOverviewResponse>("/api/dashboard/overview"),
      apiFetch<{ items: ActivityItem[] }>("/api/dashboard/activities"),
      apiFetch<{ items: RecommendationItem[] }>("/api/dashboard/recommendations"),
      apiFetch<{ items: NotificationItem[]; unread_count: number }>("/api/notifications"),
    ])
      .then(([ov, act, rec, notif]) => {
        if (!active) return;
        setOverview(ov);
        setActivities(act.items);
        setRecommendations(rec.items);
        setNotifications(notif.items);
      })
      .catch(() => {
        if (active) {
          router.push("/login");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const handleMarkRead = async (id: string) => {
    try {
      const updated = await apiFetch<NotificationItem>(
        `/api/notifications/${id}/read`,
        { method: "PATCH" }
      );
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? updated : n))
      );
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              unread_notifications_count: Math.max(
                0,
                prev.unread_notifications_count - 1
              ),
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update notification.");
    }
  };

  const handleToggleAccessibility = async (
    field: "high_contrast" | "captions_enabled"
  ) => {
    if (!overview?.user.profile || !overview.user.accessibility_settings) return;
    setSavingA11y(true);
    setA11yMessage(null);

    const nextHighContrast =
      field === "high_contrast"
        ? !overview.user.accessibility_settings.high_contrast
        : overview.user.accessibility_settings.high_contrast;
    const nextCaptions =
      field === "captions_enabled"
        ? !overview.user.accessibility_settings.captions_enabled
        : overview.user.accessibility_settings.captions_enabled;

    try {
      const updatedUser = await apiFetch<DashboardOverviewResponse["user"]>(
        "/api/users/profile",
        {
          method: "PUT",
          body: JSON.stringify({
            full_name: overview.user.profile.full_name,
            user_type: overview.user.profile.user_type,
            avatar_url: overview.user.profile.avatar_url,
            preferred_language: overview.user.profile.preferred_language,
            preferred_communication_methods:
              overview.user.profile.preferred_communication_methods,
            high_contrast: nextHighContrast,
            captions_enabled: nextCaptions,
            sign_avatar_speed:
              overview.user.accessibility_settings.sign_avatar_speed,
          }),
        }
      );
      setOverview((prev) => (prev ? { ...prev, user: updatedUser } : prev));
      setA11yMessage("Accessibility preferences saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSavingA11y(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6 lg:p-10">
        <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
          <div className="h-12 w-48 rounded-xl bg-border/60" />
          <div className="h-40 rounded-3xl bg-border/60" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-border/60" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!overview) return null;

  const user = overview.user;
  const fullName = user.profile?.full_name || user.email.split("@")[0];
  const filteredCards = QUICK_ACCESS_CARDS.filter(
    (card) =>
      card.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div
      className={`min-h-screen flex bg-background text-foreground ${
        fontSize === "large" ? "text-base" : ""
      } ${reducedMotion ? "motion-reduce" : ""}`}
    >
      <DashboardSidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={handleLogout}
        unreadCount={overview.unread_notifications_count}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          userName={fullName}
          unreadCount={overview.unread_notifications_count}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileSidebar={() => setMobileOpen(true)}
          onLogout={handleLogout}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-6 sm:px-6 lg:px-8">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Welcome Section */}
          <section
            aria-labelledby="welcome-heading"
            className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          >
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F0FF] px-3 py-1 text-xs font-semibold text-primary">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{user.profile?.user_type || "Member"}</span>
                </span>
                <h2
                  id="welcome-heading"
                  className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
                >
                  Welcome back, {fullName}!
                </h2>
                <p className="text-base text-muted-foreground">
                  Your inclusive journey continues here.
                </p>
                <div className="pt-1">
                  <Link
                    href="#quick-access"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>Explore Features</span>
                  </Link>
                </div>
              </div>

              {/* Friendly Mini Illustration */}
              <div className="hidden shrink-0 rounded-2xl bg-[#FAF9FF] p-4 sm:block">
                <svg
                  viewBox="0 0 180 120"
                  className="h-28 w-40"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="58" cy="54" r="24" fill="#A9C8FF" />
                  <path d="M26 108C26 88 90 88 90 108" fill="#8065D8" />
                  <circle cx="124" cy="54" r="24" fill="#F3F0FF" stroke="#8065D8" strokeWidth="2" />
                  <path d="M92 108C92 88 156 88 156 108" fill="#A9C8FF" />
                  <rect x="64" y="14" width="54" height="22" rx="10" fill="#8065D8" />
                  <circle cx="80" cy="25" r="2.5" fill="#FFFFFF" />
                  <circle cx="91" cy="25" r="2.5" fill="#FFFFFF" />
                  <circle cx="102" cy="25" r="2.5" fill="#FFFFFF" />
                </svg>
              </div>
            </div>
          </section>

          {/* Quick Access Cards */}
          <section id="quick-access" aria-labelledby="quick-access-title">
            <h2
              id="quick-access-title"
              className="mb-4 text-lg font-bold text-foreground"
            >
              Quick Access
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCards.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.title}
                    href={card.href}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <div>
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F0FF] text-primary">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 text-base font-semibold text-foreground group-hover:text-primary">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {card.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Learning Progress & Recent Activities */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section
              id="learning-progress"
              aria-labelledby="learning-heading"
              className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h2 id="learning-heading" className="text-lg font-bold text-foreground">
                  Learning Progress
                </h2>
                <span className="rounded-full bg-[#F3F0FF] px-3 py-1 text-xs font-semibold text-primary">
                  {overview.learning.progress_percent}%
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-background p-3">
                  <p className="text-xl font-bold text-foreground">
                    {overview.learning.enrolled_courses}
                  </p>
                  <p className="text-xs text-muted-foreground">Courses</p>
                </div>
                <div className="rounded-2xl bg-background p-3">
                  <p className="text-xl font-bold text-foreground">
                    {overview.learning.completed_lessons}
                  </p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
                <div className="rounded-2xl bg-background p-3">
                  <p className="text-xl font-bold text-foreground">
                    {overview.learning.saved_lessons.length}
                  </p>
                  <p className="text-xs text-muted-foreground">Saved</p>
                </div>
              </div>

              {overview.learning.recent_lessons.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-border p-5 text-center">
                  <p className="text-sm text-muted-foreground">
                    You have not started any ISL courses yet.
                  </p>
                  <Link
                    href="/#isl-academy"
                    className="mt-2 inline-block text-sm font-semibold text-primary hover:underline"
                  >
                    Browse ISL Academy &rarr;
                  </Link>
                </div>
              ) : (
                <ul className="mt-4 space-y-2">
                  {overview.learning.recent_lessons.map((lesson) => (
                    <li
                      key={lesson.id}
                      className="flex items-center justify-between rounded-xl bg-background px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-foreground">{lesson.lesson_title}</p>
                        <p className="text-xs text-muted-foreground">{lesson.course_title}</p>
                      </div>
                      <span className="text-xs font-semibold text-primary">
                        {lesson.progress_percent}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Recent Activities */}
            <section
              aria-labelledby="activities-heading"
              className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" aria-hidden="true" />
                <h2 id="activities-heading" className="text-lg font-bold text-foreground">
                  Recent Activities
                </h2>
              </div>

              {activities.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-border p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    No recent activity recorded yet. Start exploring SignBridge to see your history here.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {activities.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-xl bg-background px-3.5 py-2.5 text-sm"
                    >
                      <Link href={item.href} className="font-medium text-foreground hover:text-primary">
                        {item.title}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Notifications & Recommendations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section
              id="notifications"
              aria-labelledby="notifications-heading"
              className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-primary" aria-hidden="true" />
                  <h2 id="notifications-heading" className="text-lg font-bold text-foreground">
                    Notifications
                  </h2>
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {overview.unread_notifications_count} unread
                </span>
              </div>

              {notifications.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-border p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    You&apos;re all caught up! No notifications right now.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {notifications.map((notif) => (
                    <li
                      key={notif.id}
                      className={`rounded-2xl border p-3.5 text-sm ${
                        notif.is_read
                          ? "border-border bg-background"
                          : "border-primary/30 bg-[#F3F0FF]/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-foreground">{notif.title}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{notif.message}</p>
                        </div>
                        {!notif.is_read && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(notif.id)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>Mark read</span>
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Recommended Content */}
            <section
              aria-labelledby="recommendations-heading"
              className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <h2 id="recommendations-heading" className="text-lg font-bold text-foreground">
                Recommended for You
              </h2>
              {recommendations.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-border p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Personalized recommendations will appear here as you enroll in lessons.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {recommendations.map((rec) => (
                    <li
                      key={rec.id}
                      className="rounded-2xl border border-border bg-background p-3.5"
                    >
                      <span className="text-[11px] font-semibold uppercase text-primary">
                        {rec.category}
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-foreground">{rec.title}</p>
                      <p className="text-xs text-muted-foreground">{rec.description}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Profile Summary & Accessibility Shortcuts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section
              id="profile-summary"
              aria-labelledby="profile-heading"
              className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserIcon className="h-5 w-5 text-primary" aria-hidden="true" />
                  <h2 id="profile-heading" className="text-lg font-bold text-foreground">
                    Profile Summary
                  </h2>
                </div>
                <Link
                  href="/profile-setup"
                  className="rounded-xl border border-border px-3.5 py-1.5 text-xs font-semibold text-primary hover:bg-[#F3F0FF]"
                >
                  Edit Profile
                </Link>
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Full Name</dt>
                  <dd className="font-medium text-foreground">{fullName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="font-medium text-foreground">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">User Type</dt>
                  <dd className="font-medium text-foreground">
                    {user.profile?.user_type || "Not set"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Preferred Language</dt>
                  <dd className="font-medium text-foreground">
                    {user.profile?.preferred_language || "ISL"}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Accessibility Shortcuts */}
            <section
              id="accessibility-shortcuts"
              aria-labelledby="a11y-heading"
              className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-5 w-5 text-primary" aria-hidden="true" />
                  <h2 id="a11y-heading" className="text-lg font-bold text-foreground">
                    Accessibility Shortcuts
                  </h2>
                </div>
                <Link
                  href="/dashboard/settings/accessibility"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  All Settings &rarr;
                </Link>
              </div>

              {a11yMessage && (
                <p
                  role="status"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{a11yMessage}</span>
                </p>
              )}

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={savingA11y}
                  onClick={() => handleToggleAccessibility("captions_enabled")}
                  aria-pressed={user.accessibility_settings?.captions_enabled ?? true}
                  className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-foreground hover:border-primary/40"
                >
                  <span>Live Captions</span>
                  <span className="text-xs font-semibold text-primary">
                    {user.accessibility_settings?.captions_enabled ? "On" : "Off"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={savingA11y}
                  onClick={() => handleToggleAccessibility("high_contrast")}
                  aria-pressed={user.accessibility_settings?.high_contrast ?? false}
                  className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-foreground hover:border-primary/40"
                >
                  <span>High Contrast</span>
                  <span className="text-xs font-semibold text-primary">
                    {user.accessibility_settings?.high_contrast ? "On" : "Off"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setFontSize((prev) => (prev === "normal" ? "large" : "normal"))
                  }
                  aria-pressed={fontSize === "large"}
                  className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-foreground hover:border-primary/40"
                >
                  <span>Font Size</span>
                  <span className="text-xs font-semibold text-primary">
                    {fontSize === "large" ? "Large" : "Normal"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setReducedMotion((prev) => !prev)}
                  aria-pressed={reducedMotion}
                  className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-foreground hover:border-primary/40"
                >
                  <span>Reduced Motion</span>
                  <span className="text-xs font-semibold text-primary">
                    {reducedMotion ? "On" : "Off"}
                  </span>
                </button>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
