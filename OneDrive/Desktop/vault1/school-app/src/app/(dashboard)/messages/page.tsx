"use client";

import { useEffect, useState, useRef, useCallback, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MessageSquare, Send, Search, Plus, ArrowLeft,
  Loader2, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Filters, type ActiveFilter, type FilterDefinition } from "@/components/ui/filters";

/* ─── Messages filter definitions ───────────────────────────── */

const MESSAGES_FILTER_DEFS: FilterDefinition[] = [
  {
    id: "role",
    label: "Role",
    type: "multiselect",
    options: [
      { label: "Teacher", value: "TEACHER" },
      { label: "Parent",  value: "PARENT" },
      { label: "Admin",   value: "ADMIN" },
    ],
  },
  {
    id: "unread",
    label: "Unread",
    type: "boolean",
  },
];

// ─── Types ───────────────────────────────────────────────────────────────────

interface Member { userId: string; firstName: string; lastName: string; role: string; }
interface LastMessage { id: string; content: string; senderId: string; senderName: string; createdAt: string; }
interface Conversation { id: string; type: string; name: string; members: Member[]; lastMessage: LastMessage | null; unreadCount: number; updatedAt: string; }
interface Message { id: string; senderId: string; senderName: string; senderRole: string; content: string; refType: string | null; refId: string | null; refLabel: string | null; editedAt: string | null; deleted: boolean; createdAt: string; }
interface ConversationDetail { id: string; type: string; name: string; createdById: string; members: (Member & { memberRole: string })[]; }
interface Contact { id: string; firstName: string; lastName: string; role: string; context?: string; }
interface CurrentUser { id: string; firstName: string; lastName: string; role: string; }

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ROLE_LABEL: Record<string, string> = {
  SUPERDEV: "Dev", DEV: "Dev", ADMIN: "Admin",
  TEACHER: "Teacher", PARENT: "Parent", STUDENT: "Student",
};
const ROLE_COLORS: Record<string, { bg: string; text: string }> = {
  SUPERDEV: { bg: "bg-purple-100", text: "text-purple-700" },
  DEV:      { bg: "bg-purple-100", text: "text-purple-700" },
  ADMIN:    { bg: "bg-blue-100",   text: "text-blue-700"   },
  TEACHER:  { bg: "bg-green-100",  text: "text-green-700"  },
  PARENT:   { bg: "bg-amber-100",  text: "text-amber-700"  },
  STUDENT:  { bg: "bg-slate-100",  text: "text-slate-600"  },
};

function RoleBadge({ role }: { role: string }) {
  const c = ROLE_COLORS[role] || { bg: "bg-slate-100", text: "text-slate-600" };
  return (
    <span className={cn("px-1.5 py-0.5 text-[10px] font-semibold rounded", c.bg, c.text)}>
      {ROLE_LABEL[role] || role}
    </span>
  );
}

function formatTime(d: string) {
  const date = new Date(d), now = new Date();
  const days = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (days === 0) return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (days === 1) return "Yesterday";
  if (days < 7)  return date.toLocaleDateString([], { weekday: "short" });
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function formatMsgTime(d: string) {
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDateSep(d: string) {
  const date = new Date(d), now = new Date();
  const days = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return date.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}

function initials(name: string) {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

// ─── New Conversation Panel (inline, not a modal) ─────────────────────────────

const ROLE_ORDER = ["ADMIN", "DEV", "SUPERDEV", "TEACHER", "PARENT", "STUDENT"];

function NewConversationPanel({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (convId: string) => void;
}) {
  const [contacts,  setContacts]  = useState<Contact[]>([]);
  const [search,    setSearch]    = useState("");
  const [selected,  setSelected]  = useState<Contact | null>(null);
  const [message,   setMessage]   = useState("");
  const [loading,   setLoading]   = useState(true);
  const [sending,   setSending]   = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch("/api/messages/contacts")
      .then(r => r.json())
      .then(d => { setContacts(d.contacts || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selected) textareaRef.current?.focus();
  }, [selected]);

  const filtered = search
    ? contacts.filter(c =>
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
        c.role.toLowerCase().includes(search.toLowerCase()) ||
        (c.context || "").toLowerCase().includes(search.toLowerCase())
      )
    : contacts;

  const grouped: Record<string, Contact[]> = {};
  for (const c of filtered) { (grouped[c.role] = grouped[c.role] || []).push(c); }

  async function handleSend() {
    if (!selected || !message.trim()) return;
    setSending(true);
    try {
      const r1 = await fetch("/api/messages/conversations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "DIRECT", memberIds: [selected.id] }),
      });
      const d1 = await r1.json();
      if (!d1.conversationId) throw new Error("no conv");
      await fetch("/api/messages/send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: d1.conversationId, content: message.trim() }),
      });
      onCreated(d1.conversationId);
    } catch { setSending(false); }
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3 bg-white shrink-0">
        <button
          onClick={onCancel}
          className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
          aria-label="Cancel"
        >
          <ArrowLeft className="w-4 h-4 text-slate-500" />
        </button>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">New Message</h3>
          {selected && (
            <p className="text-xs text-slate-500">
              To: {selected.firstName} {selected.lastName}
            </p>
          )}
        </div>
      </div>

      {!selected ? (
        <>
          {/* Search */}
          <div className="px-4 py-3 border-b border-slate-100 shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                autoFocus
                type="text"
                placeholder="Search people..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Contact list — full height, scrollable */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-12">No contacts found</p>
            ) : (
              ROLE_ORDER.map(role =>
                grouped[role]?.length ? (
                  <div key={role}>
                    <div className="px-4 py-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50 border-b border-slate-100">
                      {ROLE_LABEL[role] || role}s
                    </div>
                    {grouped[role].map(c => (
                      <button
                        key={c.id}
                        onClick={() => setSelected(c)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left border-b border-slate-50"
                      >
                        <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-sm font-semibold text-slate-600 shrink-0">
                          {initials(`${c.firstName} ${c.lastName}`)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-900">
                              {c.firstName} {c.lastName}
                            </span>
                            <RoleBadge role={c.role} />
                          </div>
                          {c.context && <p className="text-xs text-slate-500 truncate">{c.context}</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : null
              )
            )}
          </div>
        </>
      ) : (
        <>
          {/* Selected contact row */}
          <div className="px-4 py-3 border-b border-slate-100 shrink-0 flex items-center gap-3">
            <button
              onClick={() => setSelected(null)}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-slate-500" />
            </button>
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-sm font-semibold text-slate-600 shrink-0">
              {initials(`${selected.firstName} ${selected.lastName}`)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-900">
                  {selected.firstName} {selected.lastName}
                </span>
                <RoleBadge role={selected.role} />
              </div>
              {selected.context && <p className="text-xs text-slate-500">{selected.context}</p>}
            </div>
          </div>

          {/* Empty chat area */}
          <div className="flex-1 bg-slate-50/50 flex items-center justify-center">
            <p className="text-sm text-slate-400">Send the first message to start the conversation</p>
          </div>

          {/* Message input */}
          <div className="px-4 py-3 border-t border-slate-200 bg-white shrink-0">
            <div className="flex items-end gap-2">
              <textarea
                ref={textareaRef}
                rows={1}
                placeholder="Type a message…"
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                style={{ minHeight: 42, maxHeight: 120 }}
              />
              <button
                onClick={handleSend}
                disabled={!message.trim() || sending}
                className={cn(
                  "p-2.5 rounded-full transition-colors shrink-0",
                  message.trim() && !sending
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-slate-100 text-slate-400 cursor-not-allowed"
                )}
              >
                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Reference Card ───────────────────────────────────────────────────────────

function ReferenceCard({ refType, refLabel }: { refType: string; refLabel: string }) {
  const icons: Record<string, string> = { attendance: "📋", grade: "📊", student: "👤", assignment: "📝" };
  return (
    <div className="mt-1.5 p-2.5 bg-white/80 rounded-lg border border-slate-200 text-xs">
      <span className="mr-1.5">{icons[refType] || "📎"}</span>
      <span className="text-slate-700">{refLabel}</span>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function MessagesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentUser,       setCurrentUser]       = useState<CurrentUser | null>(null);
  const [conversations,     setConversations]     = useState<Conversation[]>([]);
  const [activeConvId,      setActiveConvId]      = useState<string | null>(null);
  const [convDetail,        setConvDetail]        = useState<ConversationDetail | null>(null);
  const [messages,          setMessages]          = useState<Message[]>([]);
  const [messageInput,      setMessageInput]      = useState("");
  const [searchQuery,       setSearchQuery]       = useState("");
  const [showNewMessage,    setShowNewMessage]    = useState(false);
  const [loading,           setLoading]           = useState(true);
  const [loadingMessages,   setLoadingMessages]   = useState(false);
  const [sending,           setSending]           = useState(false);
  const [showMobileChat,    setShowMobileChat]    = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef       = useRef<HTMLInputElement>(null);

  // Advanced filters with URL-param sync
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>(() => {
    const raw = searchParams.get("filters");
    try { return raw ? JSON.parse(atob(raw)) : []; } catch { return []; }
  });

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (activeFilters.length > 0) {
      params.set("filters", btoa(JSON.stringify(activeFilters)));
    } else {
      params.delete("filters");
    }
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [activeFilters]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user) setCurrentUser(d.user); }).catch(() => {});
  }, []);

  const fetchConversations = useCallback(async () => {
    try {
      const r = await fetch("/api/messages/conversations");
      const d = await r.json();
      setConversations(d.conversations || []);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchConversations();
    const t = setInterval(fetchConversations, 5000);
    return () => clearInterval(t);
  }, [fetchConversations]);

  const fetchMessages = useCallback(async (convId: string) => {
    setLoadingMessages(true);
    try {
      const r = await fetch(`/api/messages/conversations/${convId}`);
      const d = await r.json();
      setConvDetail(d.conversation || null);
      setMessages(d.messages || []);
    } catch { /* ignore */ } finally { setLoadingMessages(false); }
  }, []);

  useEffect(() => {
    if (!activeConvId) return;
    fetchMessages(activeConvId);
    const t = setInterval(() => fetchMessages(activeConvId), 3000);
    return () => clearInterval(t);
  }, [activeConvId, fetchMessages]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function handleSend() {
    if (!messageInput.trim() || !activeConvId || sending) return;
    setSending(true);
    const content = messageInput.trim();
    setMessageInput("");
    try {
      const r = await fetch("/api/messages/send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeConvId, content }),
      });
      const d = await r.json();
      if (d.message) { setMessages(p => [...p, d.message]); fetchConversations(); }
    } catch { setMessageInput(content); }
    finally { setSending(false); inputRef.current?.focus(); }
  }

  function handleNewMessageCreated(convId: string) {
    setShowNewMessage(false);
    setActiveConvId(convId);
    setShowMobileChat(true);
    fetchConversations();
    fetchMessages(convId);
  }

  const filteredConvs = useMemo(() => {
    let convs = conversations;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      convs = convs.filter(c =>
        (c.name || "").toLowerCase().includes(q) ||
        c.members.some(m => `${m.firstName} ${m.lastName}`.toLowerCase().includes(q))
      );
    }

    for (const f of activeFilters) {
      if (f.id === "role") {
        const roles = Array.isArray(f.value) ? f.value : [f.value];
        if (roles.length > 0) {
          convs = convs.filter(c =>
            c.members.some(m => m.userId !== currentUser?.id && roles.includes(m.role))
          );
        }
      }
      if (f.id === "unread") {
        if (f.operator === "true") convs = convs.filter(c => c.unreadCount > 0);
        if (f.operator === "false") convs = convs.filter(c => c.unreadCount === 0);
      }
    }

    return convs;
  }, [conversations, searchQuery, activeFilters, currentUser?.id]);

  // ─── Right panel content ────────────────────────────────────────────────────

  function RightPanel() {
    // New message flow — full panel, no popup
    if (showNewMessage) {
      return (
        <NewConversationPanel
          onCancel={() => setShowNewMessage(false)}
          onCreated={handleNewMessageCreated}
        />
      );
    }

    // Active conversation
    if (activeConvId && convDetail) {
      let lastDate = "";
      return (
        <div className="flex-1 flex flex-col min-w-0 h-full">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3 bg-white shrink-0">
            <button
              onClick={() => { setShowMobileChat(false); setActiveConvId(null); setConvDetail(null); }}
              className="md:hidden p-1 hover:bg-slate-100 rounded-lg"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0",
              convDetail.type === "GROUP" ? "bg-blue-100 text-blue-700" : "bg-slate-200 text-slate-600"
            )}>
              {convDetail.type === "GROUP" ? <Users className="w-5 h-5" /> : initials(convDetail.name || "?")}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 truncate">{convDetail.name}</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                {convDetail.members.filter(m => m.userId !== currentUser?.id).map(m => (
                  <RoleBadge key={m.userId} role={m.role} />
                ))}
                {convDetail.type === "GROUP" && (
                  <span className="text-xs text-slate-500">{convDetail.members.length} members</span>
                )}
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1 bg-slate-50/50">
            {loadingMessages ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                  <MessageSquare className="w-7 h-7 text-slate-300" />
                </div>
                <p className="text-sm text-slate-500">No messages yet. Say hello!</p>
              </div>
            ) : (
              messages.map(msg => {
                const isMine = msg.senderId === currentUser?.id;
                const dateKey = new Date(msg.createdAt).toLocaleDateString();
                const showSep = dateKey !== lastDate;
                if (showSep) lastDate = dateKey;
                return (
                  <div key={msg.id}>
                    {showSep && (
                      <div className="flex items-center justify-center my-4">
                        <div className="bg-white text-xs text-slate-500 px-3 py-1 rounded-full border border-slate-200 shadow-sm">
                          {formatDateSep(msg.createdAt)}
                        </div>
                      </div>
                    )}
                    <div className={cn("flex mb-1.5", isMine ? "justify-end" : "justify-start")}>
                      <div className={cn("max-w-[75%]", isMine ? "items-end" : "items-start")}>
                        {convDetail.type === "GROUP" && !isMine && (
                          <p className="text-[11px] font-medium text-slate-500 mb-0.5 ml-3">{msg.senderName}</p>
                        )}
                        <div className={cn(
                          "px-3.5 py-2 rounded-2xl text-sm leading-relaxed",
                          isMine ? "bg-[#2563eb] text-white rounded-br-md" : "bg-[#f1f5f9] text-slate-800 rounded-bl-md",
                          msg.deleted && "opacity-60 italic"
                        )}>
                          {msg.content}
                          {msg.refType && msg.refLabel && <ReferenceCard refType={msg.refType} refLabel={msg.refLabel} />}
                        </div>
                        <div className={cn("flex items-center gap-1 mt-0.5 px-2", isMine ? "justify-end" : "justify-start")}>
                          <span className="text-[10px] text-slate-400">{formatMsgTime(msg.createdAt)}</span>
                          {msg.editedAt && <span className="text-[10px] text-slate-400">edited</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="px-4 py-3 border-t border-slate-200 bg-white shrink-0">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                placeholder="Type a message…"
                value={messageInput}
                onChange={e => setMessageInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={handleSend}
                disabled={!messageInput.trim() || sending}
                className={cn(
                  "p-2.5 rounded-full transition-colors",
                  messageInput.trim() && !sending ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-slate-100 text-slate-400"
                )}
              >
                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Empty state
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
        <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-5">
          <MessageSquare className="w-10 h-10 text-slate-300" />
        </div>
        <h3 className="text-lg font-semibold text-slate-700 mb-2">Your Messages</h3>
        <p className="text-sm text-slate-500 max-w-xs mb-6">
          Select a conversation or start a new one.
        </p>
        <button
          onClick={() => setShowNewMessage(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Message
        </button>
      </div>
    );
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="h-[calc(100vh-2rem)] lg:h-[calc(100vh-4rem)] flex flex-col">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Messages</h1>
          <p className="text-sm text-slate-500">Communicate with staff, parents, and admin</p>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex min-h-0">
        {/* LEFT — conversation list */}
        <div className={cn(
          "w-full md:w-80 lg:w-96 border-r border-slate-200 flex flex-col shrink-0",
          (showMobileChat || showNewMessage) ? "hidden md:flex" : "flex"
        )}>
          {/* Search + New button */}
          <div className="p-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <button
                onClick={() => { setShowNewMessage(true); setActiveConvId(null); setShowMobileChat(true); }}
                className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shrink-0"
                title="New Message"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Advanced filters */}
          <div className="px-3 pb-2 border-b border-slate-100">
            <Filters
              definitions={MESSAGES_FILTER_DEFS}
              value={activeFilters}
              onChange={setActiveFilters}
            />
          </div>

          {/* Conversation list */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              </div>
            ) : filteredConvs.length === 0 ? (
              <div className="py-14 flex flex-col items-center gap-2" style={{ color: "var(--ink-3)" }}>
                <MessageSquare className="w-10 h-10" style={{ opacity: 0.2 }} />
                <p className="text-sm">
                  {activeFilters.length > 0 || searchQuery
                    ? "No conversations match your filters"
                    : "No conversations yet"}
                </p>
              </div>
            ) : (
              filteredConvs.map(conv => {
                const isActive = conv.id === activeConvId && !showNewMessage;
                const other = conv.members.find(m => m.userId !== currentUser?.id);
                return (
                  <button
                    key={conv.id}
                    onClick={() => { setShowNewMessage(false); setActiveConvId(conv.id); setShowMobileChat(true); }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-3 text-left transition-colors border-b border-slate-50",
                      isActive ? "bg-blue-50" : "hover:bg-slate-50"
                    )}
                  >
                    <div className={cn(
                      "w-11 h-11 rounded-full flex items-center justify-center text-sm font-semibold shrink-0",
                      conv.type === "GROUP" ? "bg-blue-100 text-blue-700" : "bg-slate-200 text-slate-600"
                    )}>
                      {conv.type === "GROUP" ? <Users className="w-5 h-5" /> : initials(conv.name || "?")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={cn("text-sm truncate", conv.unreadCount > 0 ? "font-semibold text-slate-900" : "font-medium text-slate-700")}>
                          {conv.name || "Unknown"}
                        </span>
                        {conv.lastMessage && (
                          <span className="text-[11px] text-slate-400 ml-2 shrink-0">{formatTime(conv.lastMessage.createdAt)}</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className="text-xs text-slate-500 truncate pr-2">
                          {conv.lastMessage
                            ? conv.lastMessage.senderId === currentUser?.id
                              ? `You: ${conv.lastMessage.content}`
                              : conv.lastMessage.content
                            : "No messages yet"}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      {other && <div className="mt-0.5"><RoleBadge role={other.role} /></div>}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT — new conv panel / chat / empty */}
        <div className={cn(
          "flex-1 flex flex-col min-w-0",
          (showMobileChat || showNewMessage) ? "flex" : "hidden md:flex"
        )}>
          <RightPanel />
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense>
      <MessagesPageContent />
    </Suspense>
  );
}
