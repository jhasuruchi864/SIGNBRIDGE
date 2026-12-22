"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Flag,
  Heart,
  MessageCircle,
  PlusCircle,
  Send,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface PostItem {
  id: string;
  author_id: string;
  author_name: string;
  post_type: string;
  content: string;
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
  saved_by_me: boolean;
  created_at: string;
}

interface GroupItem {
  id: string;
  name: string;
  description: string;
  is_private: boolean;
  members_count: number;
  joined: boolean;
}

interface EventItem {
  id: string;
  title: string;
  description: string;
  event_date: string;
  location: string;
  accessibility_info: string;
  registered: boolean;
}

export default function CommunityPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"feed" | "groups" | "events" | "saved">("feed");
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostItem[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [newPost, setNewPost] = useState("");
  const [postType, setPostType] = useState("text");
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Create group
  const [gName, setGName] = useState("");
  const [gDesc, setGDesc] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch<PostItem[]>("/api/community/feed"),
      apiFetch<GroupItem[]>("/api/community/groups"),
      apiFetch<EventItem[]>("/api/community/events"),
      apiFetch<PostItem[]>("/api/community/saved-posts"),
    ] as const)
      .then(([f, g, e, s]) => {
        setPosts(f);
        setGroups(g);
        setEvents(e);
        setSavedPosts(s);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const createPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPost.trim()) return;
    const created = await apiFetch<PostItem>("/api/community/posts", {
      method: "POST",
      body: JSON.stringify({ content: newPost, post_type: postType }),
    });
    setPosts((prev) => [created, ...prev]);
    setNewPost("");
    setStatusMsg("Post published!");
  };

  const toggleLike = async (postId: string) => {
    await apiFetch(`/api/community/posts/${postId}/like`, { method: "POST" });
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              liked_by_me: !p.liked_by_me,
              likes_count: p.liked_by_me ? p.likes_count - 1 : p.likes_count + 1,
            }
          : p
      )
    );
  };

  const toggleSave = async (postId: string) => {
    await apiFetch(`/api/community/posts/${postId}/save`, { method: "POST" });
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, saved_by_me: !p.saved_by_me } : p))
    );
    const updatedSaved = await apiFetch<PostItem[]>("/api/community/saved-posts");
    setSavedPosts(updatedSaved);
  };

  const addComment = async (postId: string) => {
    const text = commentMap[postId]?.trim();
    if (!text) return;
    await apiFetch(`/api/community/posts/${postId}/comments`, {
      method: "POST",
      body: JSON.stringify({ content: text }),
    });
    setCommentMap((prev) => ({ ...prev, [postId]: "" }));
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p
      )
    );
    setStatusMsg("Comment added.");
  };

  const reportPost = async (postId: string) => {
    await apiFetch("/api/community/reports", {
      method: "POST",
      body: JSON.stringify({
        target_type: "post",
        target_id: postId,
        reason: "Inappropriate content",
      }),
    });
    setStatusMsg("Report submitted for moderation review.");
  };

  const createGroup = async (e: FormEvent) => {
    e.preventDefault();
    const created = await apiFetch<GroupItem>("/api/community/groups", {
      method: "POST",
      body: JSON.stringify({ name: gName, description: gDesc, is_private: false }),
    });
    setGroups((prev) => [created, ...prev]);
    setGName("");
    setGDesc("");
    setStatusMsg("Group created!");
  };

  const toggleGroup = async (g: GroupItem) => {
    if (g.joined) {
      await apiFetch(`/api/community/groups/${g.id}/leave`, { method: "POST" });
    } else {
      await apiFetch(`/api/community/groups/${g.id}/join`, { method: "POST" });
    }
    setGroups((prev) =>
      prev.map((item) =>
        item.id === g.id
          ? {
              ...item,
              joined: !item.joined,
              members_count: item.joined
                ? item.members_count - 1
                : item.members_count + 1,
            }
          : item
      )
    );
  };

  const registerEvent = async (eventId: string) => {
    await apiFetch(`/api/community/events/${eventId}/register`, { method: "POST" });
    setEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, registered: true } : ev))
    );
    setStatusMsg("Registered for event!");
  };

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
            <h1 className="text-lg font-bold sm:text-xl">SignBridge Community</h1>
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

        <div className="flex flex-wrap gap-2" role="tablist">
          {[
            { id: "feed", label: "Community Feed" },
            { id: "groups", label: `Groups (${groups.length})` },
            { id: "events", label: `Events (${events.length})` },
            { id: "saved", label: `Saved (${savedPosts.length})` },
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
        </div>

        {tab === "feed" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              {/* Post Composer */}
              <form
                onSubmit={createPost}
                className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3"
              >
                <textarea
                  rows={3}
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value)}
                  placeholder="Share an experience, question, or ISL learning tip..."
                  className="w-full rounded-2xl border border-border bg-background p-3.5 text-sm"
                />
                <div className="flex items-center justify-between">
                  <select
                    aria-label="Post type"
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs"
                  >
                    <option value="text">Text Post</option>
                    <option value="educational">Educational</option>
                    <option value="question">Question</option>
                    <option value="experience">Experience</option>
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Post</span>
                  </button>
                </div>
              </form>

              {posts.length === 0 ? (
                <p className="rounded-3xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
                  No community posts yet. Be the first to share!
                </p>
              ) : (
                posts.map((p) => (
                  <article
                    key={p.id}
                    className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-bold text-foreground">
                        {p.author_name} &bull; {p.post_type}
                      </span>
                      <button
                        type="button"
                        onClick={() => reportPost(p.id)}
                        aria-label="Report post"
                        className="hover:text-red-600"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-sm leading-relaxed">{p.content}</p>
                    <div className="flex items-center gap-4 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => toggleLike(p.id)}
                        className={`inline-flex items-center gap-1 ${
                          p.liked_by_me ? "text-primary font-semibold" : "text-muted-foreground"
                        }`}
                      >
                        <Heart className="h-4 w-4" />
                        <span>{p.likes_count}</span>
                      </button>
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <MessageCircle className="h-4 w-4" />
                        <span>{p.comments_count}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSave(p.id)}
                        className={`inline-flex items-center gap-1 ${
                          p.saved_by_me ? "text-primary font-semibold" : "text-muted-foreground"
                        }`}
                      >
                        <Bookmark className="h-4 w-4" />
                        <span>{p.saved_by_me ? "Saved" : "Save"}</span>
                      </button>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <input
                        type="text"
                        value={commentMap[p.id] ?? ""}
                        onChange={(e) =>
                          setCommentMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        placeholder="Write a comment..."
                        className="flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => addComment(p.id)}
                        className="rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"
                      >
                        Reply
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>

            <aside className="space-y-4 lg:col-span-4">
              <div className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-2">
                <h2 className="text-sm font-bold">Community Guidelines</h2>
                <p className="text-xs text-muted-foreground">
                  Be respectful, keep discussions accessible, and report any harmful content.
                </p>
              </div>
            </aside>
          </div>
        )}

        {tab === "groups" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={createGroup}
              className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3 lg:col-span-4 h-fit"
            >
              <div className="flex items-center gap-2">
                <PlusCircle className="h-4 w-4 text-primary" />
                <h2 className="text-base font-bold">Create Group</h2>
              </div>
              <input
                type="text"
                required
                value={gName}
                onChange={(e) => setGName(e.target.value)}
                placeholder="Group Name (e.g., ISL Learners)"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                required
                value={gDesc}
                onChange={(e) => setGDesc(e.target.value)}
                placeholder="Group description..."
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                Create Group
              </button>
            </form>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
              {groups.map((g) => (
                <div
                  key={g.id}
                  className="rounded-3xl border border-border bg-card p-5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-primary font-semibold">
                      <Users className="h-4 w-4" />
                      <span>{g.members_count} members</span>
                    </div>
                    <h3 className="mt-2 font-bold">{g.name}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{g.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleGroup(g)}
                    className={`mt-4 rounded-xl px-4 py-2 text-xs font-semibold ${
                      g.joined
                        ? "border border-border text-foreground"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
                    {g.joined ? "Leave Group" : "Join Group"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "events" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {events.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
                No upcoming community events scheduled yet.
              </p>
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-2"
                >
                  <div className="flex items-center gap-2 text-xs text-primary font-semibold">
                    <Calendar className="h-4 w-4" />
                    <span>{new Date(ev.event_date).toLocaleString()}</span>
                  </div>
                  <h3 className="font-bold">{ev.title}</h3>
                  <p className="text-xs text-muted-foreground">{ev.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {ev.location} &bull; {ev.accessibility_info}
                  </p>
                  <button
                    type="button"
                    disabled={ev.registered}
                    onClick={() => registerEvent(ev.id)}
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                  >
                    {ev.registered ? "Registered" : "Register"}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "saved" && (
          <div className="space-y-3">
            {savedPosts.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                No saved posts yet.
              </p>
            ) : (
              savedPosts.map((p) => (
                <div
                  key={p.id}
                  className="rounded-3xl border border-border bg-card p-5 shadow-sm"
                >
                  <p className="text-xs font-bold text-primary">{p.author_name}</p>
                  <p className="mt-1 text-sm">{p.content}</p>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
