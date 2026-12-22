"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BellOff,
  Copy,
  MessageSquare,
  PlusCircle,
  Search,
  Send,
  Trash2,
  Volume2,
} from "lucide-react";
import { API_BASE_URL, apiFetch } from "@/lib/api";

interface ConversationItem {
  id: string;
  title: string | null;
  is_group: boolean;
  is_muted: boolean;
  updated_at: string;
}

interface MessageItem {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  is_edited: boolean;
  is_deleted: boolean;
  created_at: string;
}

export default function MessagesPage() {
  const router = useRouter();
  const wsRef = useRef<WebSocket | null>(null);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConv, setActiveConv] = useState<ConversationItem | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [search, setSearch] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [newGroupTitle, setNewGroupTitle] = useState("");
  const [wsConnected, setWsConnected] = useState(false);

  useEffect(() => {
    apiFetch<ConversationItem[]>("/api/messages/conversations")
      .then((convs) => {
        setConversations(convs);
        if (convs.length > 0) setActiveConv(convs[0]);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  useEffect(() => {
    if (!activeConv) return;
    apiFetch<MessageItem[]>(
      `/api/messages/conversations/${activeConv.id}/messages`
    ).then(setMessages);

    const wsUrl = API_BASE_URL.replace(/^http/, "ws") + `/api/ws/${activeConv.id}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "new_message" && data.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === data.message.id)
              ? prev
              : [...prev, data.message]
          );
        }
      } catch {
        // Ignore malformed frames
      }
    };

    return () => {
      ws.close();
    };
  }, [activeConv]);

  const createGroupChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!newGroupTitle.trim()) return;
    const created = await apiFetch<ConversationItem>(
      "/api/messages/conversations",
      {
        method: "POST",
        body: JSON.stringify({
          title: newGroupTitle.trim(),
          is_group: true,
          member_ids: [],
        }),
      }
    );
    setConversations((prev) => [created, ...prev]);
    setActiveConv(created);
    setNewGroupTitle("");
  };

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeConv || !newMessage.trim()) return;
    const sent = await apiFetch<MessageItem>(
      `/api/messages/conversations/${activeConv.id}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ content: newMessage }),
      }
    );
    setMessages((prev) =>
      prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
    );
    setNewMessage("");
  };

  const deleteMessage = async (id: string) => {
    await apiFetch(`/api/messages/${id}`, { method: "DELETE" });
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, is_deleted: true, content: "[Message deleted]" } : m
      )
    );
  };

  const toggleMute = async () => {
    if (!activeConv) return;
    await apiFetch(`/api/messages/conversations/${activeConv.id}/mute`, {
      method: "POST",
    });
    setActiveConv({ ...activeConv, is_muted: !activeConv.is_muted });
  };

  const speakMessage = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  };

  const filteredConvs = conversations.filter((c) =>
    (c.title || "Direct Chat").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div id="main-content" className="min-h-screen flex flex-col bg-background text-foreground">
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
            <h1 className="text-lg font-bold sm:text-xl">Messages</h1>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {wsConnected ? "● Live Connected" : "○ Standard Sync"}
          </span>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Conversation Sidebar */}
        <aside className="rounded-3xl border border-border bg-card p-4 shadow-sm space-y-4 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs"
            />
          </div>

          <form onSubmit={createGroupChat} className="flex gap-2">
            <input
              type="text"
              value={newGroupTitle}
              onChange={(e) => setNewGroupTitle(e.target.value)}
              placeholder="New group chat name..."
              className="flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              aria-label="Create group chat"
              className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
            >
              <PlusCircle className="h-4 w-4" />
            </button>
          </form>

          <ul className="space-y-1.5">
            {filteredConvs.length === 0 ? (
              <li className="p-4 text-center text-xs text-muted-foreground">
                No conversations yet. Create a group above to start.
              </li>
            ) : (
              filteredConvs.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setActiveConv(c)}
                    className={`w-full rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                      activeConv?.id === c.id
                        ? "bg-primary/10 text-primary font-semibold"
                        : "hover:bg-background"
                    }`}
                  >
                    {c.title || "Direct Chat"}
                  </button>
                </li>
              ))
            )}
          </ul>
        </aside>

        {/* Active Chat Panel */}
        <section className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-sm lg:col-span-8 min-h-[460px]">
          {activeConv ? (
            <>
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-bold">{activeConv.title || "Direct Chat"}</h2>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1 text-xs"
                >
                  <BellOff className="h-3.5 w-3.5" />
                  <span>{activeConv.is_muted ? "Unmute" : "Mute"}</span>
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto py-4">
                {messages.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-10">
                    No messages yet. Say hello!
                  </p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-border bg-background p-3.5 text-sm space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {m.sender_name} {m.is_edited ? "(edited)" : ""}
                        </span>
                        <div className="flex items-center gap-2">
                          {!m.is_deleted && (
                            <>
                              <button
                                type="button"
                                onClick={() => speakMessage(m.content)}
                                aria-label="Read message aloud"
                                className="hover:text-primary"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => navigator.clipboard.writeText(m.content)}
                                aria-label="Copy message"
                                className="hover:text-primary"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteMessage(m.id)}
                                aria-label="Delete message"
                                className="text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <p className={m.is_deleted ? "italic text-muted-foreground" : ""}>
                        {m.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={sendMessage} className="flex gap-2 border-t border-border pt-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type an accessible message..."
                  className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                >
                  <Send className="h-4 w-4" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-muted-foreground">
              <MessageSquare className="h-8 w-8 text-primary mb-2" />
              <p className="text-sm">Select or create a conversation to start messaging.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
