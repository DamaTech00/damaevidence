"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api, type Article, type FullTextDoc, type DecisionValue } from "@/lib/api";
import { CheckCircle, XCircle, MessageSquare, Sparkles, Send, RotateCcw } from "lucide-react";

const PICOTT_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  P:  { bg: "rgba(91,143,207,0.12)",  border: "rgba(91,143,207,0.5)",  text: "#5B8FCF" },
  I:  { bg: "rgba(129,140,248,0.12)", border: "rgba(129,140,248,0.5)", text: "#818CF8" },
  C:  { bg: "rgba(251,191,36,0.12)",  border: "rgba(251,191,36,0.5)",  text: "#FBBF24" },
  O:  { bg: "rgba(46,139,87,0.12)",  border: "rgba(46,139,87,0.5)",  text: "#2E8B57" },
  T:  { bg: "rgba(244,114,182,0.12)", border: "rgba(244,114,182,0.5)", text: "#F472B6" },
  T2: { bg: "rgba(251,146,60,0.12)",  border: "rgba(251,146,60,0.5)",  text: "#FB923C" },
};

const EXCLUSION_REASONS = [
  "Wrong population", "Wrong intervention", "Wrong comparator",
  "Wrong outcome", "Wrong study design", "Not full-text available",
  "Language", "Other",
];

interface ChatMessage {
  role: "user" | "ai";
  text: string;
}

export default function FullTextViewerPage() {
  const { projectId, articleId } = useParams<{ projectId: string; articleId: string }>();

  const [doc, setDoc] = useState<FullTextDoc | null>(null);
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);

  const [decision, setDecision] = useState<DecisionValue | null>(null);
  const [exclReason, setExclReason] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [activeHL, setActiveHL] = useState<string | null>(null);  // PICOTT key or null
  const [chat, setChat] = useState<ChatMessage[]>([
    { role: "ai", text: "Hi! I can answer questions about this article — methodology, results, limitations, or comparison with the PICOTT protocol." },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load article info
  useEffect(() => {
    api.screening.next(projectId);  // just to keep stats fresh
    api.projects.get(projectId).then(() => {});

    // Fetch article detail
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/projects/${projectId}/articles/${articleId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("dama_access") ?? ""}` },
    })
      .then((r) => r.json())
      .then(setArticle)
      .catch(() => {});
  }, [projectId, articleId]);

  const loadDoc = useCallback(async () => {
    try {
      const d = await api.fulltext.get(projectId, articleId);
      setDoc(d);
      if (d.status === "pending" || d.status === "processing") {
        setPolling(true);
      } else {
        setPolling(false);
      }
    } catch {
      setPolling(false);
    } finally {
      setLoading(false);
    }
  }, [projectId, articleId]);

  useEffect(() => { loadDoc(); }, [loadDoc]);

  // Poll while converting
  useEffect(() => {
    if (!polling) return;
    const id = setInterval(loadDoc, 2500);
    return () => clearInterval(id);
  }, [polling, loadDoc]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  async function submitDecision() {
    if (!decision) return;
    if (decision === "exclude" && !exclReason) return;
    setSubmitting(true);
    try {
      await api.screening.decide(projectId, articleId, {
        decision,
        exclusion_reason: exclReason ?? undefined,
      });
      // Show success
      setChat((c) => [...c, {
        role: "ai",
        text: `✓ Decision recorded: **${decision === "include" ? "Included" : "Excluded"}**${exclReason ? ` — ${exclReason}` : ""}. You can navigate back to the list.`,
      }]);
    } finally {
      setSubmitting(false);
    }
  }

  async function sendChat() {
    const msg = chatInput.trim();
    if (!msg || chatLoading) return;
    setChatInput("");
    const userMsg: ChatMessage = { role: "user", text: msg };
    setChat((c) => [...c, userMsg]);
    setChatLoading(true);

    // AI stub — replace with real Claude call when ANTHROPIC_API_KEY is set
    await new Promise((r) => setTimeout(r, 800));
    const aiResponse = generateAiResponse(msg, article);
    setChat((c) => [...c, { role: "ai", text: aiResponse }]);
    setChatLoading(false);
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        Loading article...
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        PDF not found. Upload it from the list.
      </div>
    );
  }

  const picott = article?.picott_match ?? {};

  return (
    <div className="flex-1 flex overflow-hidden">

      {/* ── Article reader ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top bar */}
        <div
          className="flex-shrink-0 px-5 py-3 flex items-start gap-4"
          style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-base)" }}
        >
          <div className="flex-1 min-w-0">
            <h1
              className="text-sm font-semibold leading-snug mb-1"
              style={{ color: "rgba(var(--ink),0.9)" }}
            >
              {article?.title ?? "Article"}
            </h1>
            <div className="text-xs flex flex-wrap gap-1" style={{ color: "rgba(var(--ink),0.3)" }}>
              {article?.authors && <span>{article.authors}</span>}
              {article?.year && <><span>·</span><span>{article.year}</span></>}
              {article?.journal && <><span>·</span><em style={{ color: "rgba(var(--ink),0.48)" }}>{article.journal}</em></>}
              {doc.page_count && <><span>·</span><span>{doc.page_count} pp.</span></>}
              {doc.image_count && doc.image_count > 0 && <><span>·</span><span>{doc.image_count} figures</span></>}
            </div>
          </div>

          {/* PICOTT highlight toggles */}
          <div className="flex gap-1 flex-shrink-0">
            {Object.keys(PICOTT_COLORS).filter((k) => picott[k]).map((k) => (
              <button
                key={k}
                onClick={() => setActiveHL(activeHL === k ? null : k)}
                className="px-2 py-1 rounded text-xs font-bold transition-all"
                style={{
                  background: activeHL === k ? PICOTT_COLORS[k].bg : "rgba(var(--ink),0.05)",
                  color: activeHL === k ? PICOTT_COLORS[k].text : "rgba(var(--ink),0.35)",
                  borderBottom: activeHL === k ? `2px solid ${PICOTT_COLORS[k].border}` : "2px solid transparent",
                }}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        {/* Conversion states */}
        {(doc.status === "pending" || doc.status === "processing") && (
          <div
            className="mx-5 mt-4 px-4 py-3 rounded flex items-center gap-3 text-sm"
            style={{ background: "rgba(46,95,163,0.1)", border: "1px solid rgba(46,95,163,0.3)" }}
          >
            <RotateCcw size={14} className="animate-spin" style={{ color: "#5B8FCF" }} />
            <span style={{ color: "#5B8FCF" }}>
              {doc.status === "pending" ? "Queued for conversion..." : "Converting PDF — extracting images and text..."}
            </span>
          </div>
        )}

        {doc.status === "failed" && (
          <div
            className="mx-5 mt-4 px-4 py-3 rounded text-sm"
            style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171" }}
          >
            Conversion failed: {doc.error_message ?? "unknown error"}
          </div>
        )}

        {/* Markdown content */}
        {doc.status === "done" && doc.markdown && (
          <div className="flex-1 overflow-y-auto px-6 py-5">
            <div className="max-w-[700px] mx-auto">
              <MarkdownContent markdown={doc.markdown} highlightKey={activeHL} picott={picott} />
            </div>
          </div>
        )}

        {/* Decision bar */}
        <div
          className="flex-shrink-0 px-5 py-3 flex items-center gap-3"
          style={{ borderTop: "1px solid var(--border)", background: "var(--bg-surface)" }}
        >
          <div
            className="text-xs font-semibold uppercase tracking-wider flex-shrink-0"
            style={{ color: "rgba(var(--ink),0.28)" }}
          >
            Full-text decision
          </div>

          <button
            onClick={() => { setDecision("include"); setExclReason(null); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-all"
            style={{
              background: decision === "include" ? "rgba(46,139,87,0.2)" : "rgba(46,139,87,0.08)",
              color: "#2E8B57",
            }}
          >
            <CheckCircle size={13} /> Include
          </button>

          <button
            onClick={() => setDecision("exclude")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-all"
            style={{
              background: decision === "exclude" ? "rgba(248,113,113,0.2)" : "rgba(248,113,113,0.08)",
              color: "#F87171",
            }}
          >
            <XCircle size={13} /> Exclude
          </button>

          {decision === "exclude" && (
            <select
              value={exclReason ?? ""}
              onChange={(e) => setExclReason(e.target.value || null)}
              className="text-xs px-2 py-1.5 rounded outline-none"
              style={{
                background: "rgba(var(--ink),0.07)",
                color: "rgba(var(--ink),0.7)",
                border: "1px solid rgba(var(--ink),0.1)",
              }}
            >
              <option value="">Reason...</option>
              {EXCLUSION_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          )}

          <button
            onClick={submitDecision}
            disabled={!decision || (decision === "exclude" && !exclReason) || submitting}
            className="ml-auto px-4 py-1.5 rounded text-xs font-semibold transition-all disabled:opacity-30"
            style={{ background: "rgba(46,95,163,0.2)", color: "#5B8FCF" }}
          >
            {submitting ? "Saving..." : "Confirm →"}
          </button>
        </div>
      </div>

      {/* ── AI Chat panel ─────────────────────────────────────────────────── */}
      <aside
        className="flex-shrink-0 flex flex-col overflow-hidden"
        style={{
          width: 320,
          background: "var(--bg-surface)",
          borderLeft: "1px solid var(--border)",
        }}
      >
        {/* Chat header */}
        <div
          className="flex items-center gap-2 px-4 py-3 flex-shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div
            className="w-6 h-6 rounded flex items-center justify-center text-xs flex-shrink-0"
            style={{ background: "#244E86", color: "#fff" }}
          >
            ✦
          </div>
          <div>
            <div className="text-xs font-semibold" style={{ color: "#5B8FCF" }}>Dama ✦</div>
            <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>Ask about the article</div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-3">
          {chat.map((msg, i) => (
            <div key={i} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
              <div
                className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold"
                style={{
                  background: msg.role === "ai" ? "#244E86" : "#374151",
                  color: "#fff",
                  marginTop: 2,
                }}
              >
                {msg.role === "ai" ? "✦" : "F"}
              </div>
              <div
                className="text-xs leading-relaxed px-2.5 py-2 max-w-[85%]"
                style={{
                  background: msg.role === "ai" ? "rgba(var(--ink),0.06)" : "#1F3864",
                  color: msg.role === "user" ? "rgba(255,255,255,0.92)" : "rgba(var(--ink),0.75)",
                  borderRadius: msg.role === "ai" ? "3px 10px 10px 10px" : "10px 3px 10px 10px",
                }}
                dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>") }}
              />
            </div>
          ))}
          {chatLoading && (
            <div className="flex gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-700 flex items-center justify-center text-xs text-white">✦</div>
              <div className="px-2.5 py-2 rounded-lg text-xs" style={{ background: "rgba(var(--ink),0.06)", color: "rgba(var(--ink),0.4)" }}>
                Analyzing...
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Suggested questions */}
        <div className="px-3 py-2 flex-shrink-0" style={{ borderTop: "1px solid rgba(var(--ink),0.05)" }}>
          <div className="text-[9px] font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: "rgba(var(--ink),0.22)" }}>
            Suggestions
          </div>
          {[
            "What is the sample size?",
            "What were the primary outcomes?",
            "Does the study have risk of bias?",
          ].map((q) => (
            <button
              key={q}
              onClick={() => { setChatInput(q); }}
              className="block w-full text-left text-xs px-2.5 py-1.5 rounded mb-1 transition-all"
              style={{
                background: "rgba(var(--ink),0.04)",
                color: "rgba(var(--ink),0.42)",
              }}
              onMouseOver={(e) => (e.currentTarget.style.background = "rgba(46,95,163,0.1)")}
              onMouseOut={(e) => (e.currentTarget.style.background = "rgba(var(--ink),0.04)")}
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input */}
        <div
          className="flex gap-2 px-3 py-2.5 flex-shrink-0"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <textarea
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
            placeholder="Ask about the article..."
            rows={2}
            className="flex-1 text-xs rounded px-2.5 py-2 resize-none outline-none"
            style={{
              background: "rgba(var(--ink),0.07)",
              color: "rgba(var(--ink),0.88)",
              border: "none",
            }}
          />
          <button
            onClick={sendChat}
            disabled={!chatInput.trim() || chatLoading}
            className="w-8 rounded flex items-center justify-center flex-shrink-0 transition-all disabled:opacity-40"
            style={{ background: "#244E86", color: "#fff" }}
          >
            <Send size={13} />
          </button>
        </div>
      </aside>
    </div>
  );
}

// ── Markdown renderer ─────────────────────────────────────────────────────────

function MarkdownContent({
  markdown,
  highlightKey,
  picott,
}: {
  markdown: string;
  highlightKey: string | null;
  picott: Record<string, any>;
}) {
  // If a PICOTT key is active, highlight matching terms in the markdown
  let processedMd = markdown;
  if (highlightKey && picott[highlightKey]) {
    const term = typeof picott[highlightKey] === "object"
      ? picott[highlightKey].text
      : String(picott[highlightKey]);
    if (term && term.length > 3) {
      const hl = PICOTT_COLORS[highlightKey];
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      processedMd = processedMd.replace(
        new RegExp(`(${escaped})`, "gi"),
        `**$1**`
      );
    }
  }

  return (
    <div className="fulltext-md">
      <style>{`
        .fulltext-md { font-size: 13px; line-height: 1.85; color: rgba(var(--ink),0.72); }
        .fulltext-md h1 { font-size: 17px; font-weight: 700; color: rgba(var(--ink),0.92); margin: 28px 0 10px; letter-spacing: -0.02em; }
        .fulltext-md h2 { font-size: 14px; font-weight: 600; color: rgba(var(--ink),0.85); margin: 22px 0 8px; letter-spacing: -0.01em; }
        .fulltext-md h3 { font-size: 13px; font-weight: 600; color: rgba(var(--ink),0.78); margin: 18px 0 6px; }
        .fulltext-md p { margin: 0 0 10px; }
        .fulltext-md strong { color: rgba(var(--ink),0.9); font-weight: 600; }
        .fulltext-md em { color: rgba(var(--ink),0.65); font-style: italic; }
        .fulltext-md img {
          max-width: 100%;
          height: auto;
          border-radius: 6px;
          margin: 18px 0 6px;
          display: block;
          border: 1px solid rgba(var(--ink),0.08);
        }
        .fulltext-md hr { border: none; border-top: 1px solid rgba(var(--ink),0.07); margin: 20px 0; }
        .fulltext-md table { width: 100%; border-collapse: collapse; font-size: 12px; margin: 14px 0; }
        .fulltext-md th { background: rgba(46,95,163,0.15); color: rgba(var(--ink),0.75); padding: 6px 10px; text-align: left; border-bottom: 1px solid rgba(46,95,163,0.3); font-weight: 600; font-size: 11px; }
        .fulltext-md td { padding: 5px 10px; border-bottom: 1px solid rgba(var(--ink),0.05); color: rgba(var(--ink),0.6); }
        .fulltext-md blockquote { border-left: 2px solid rgba(46,95,163,0.4); margin: 12px 0; padding: 8px 14px; background: rgba(46,95,163,0.06); border-radius: 0 4px 4px 0; font-size: 12px; color: rgba(var(--ink),0.55); }
      `}</style>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {processedMd}
      </ReactMarkdown>
    </div>
  );
}

// ── AI stub responses ─────────────────────────────────────────────────────────
function generateAiResponse(question: string, article: Article | null): string {
  const q = question.toLowerCase();
  const title = article?.title ?? "this article";

  if (q.includes("sample size") || q.includes("sample") || q.includes("participants") || q.includes("n=") || q.includes("patients")) {
    return `Based on the title and abstract of **${title.slice(0, 60)}...**, the reported sample size is extracted automatically during the data extraction phase. Check the "Total N" field in the extraction form.`;
  }
  if (q.includes("outcome") || q.includes("result")) {
    return `The study's outcomes will be mapped automatically by the AI during PICOTT extraction. The primary outcome (the O in PICOTT) may be described in the Methods or Objectives section of the article.`;
  }
  if (q.includes("risk of bias") || q.includes("bias") || q.includes("rob")) {
    return `The risk-of-bias assessment (RoB-2) will be performed during the data extraction phase. I can pre-fill it automatically when you open this article's extraction form. The domains assessed are: randomization, deviations from intended interventions, missing data, measurement, and selection of the reported result.`;
  }
  if (q.includes("methodolog") || q.includes("design") || q.includes("study type")) {
    return `The study design can be identified from the title/abstract. For this article, check whether it is an RCT, cohort, or another design — this will be filled in during extraction. The "Study design" field in the template already includes the standard options.`;
  }

  return `Good question about **${title.slice(0, 50)}...**. For a precise answer, add the **ANTHROPIC_API_KEY** to the backend .env — then I can analyze the article's full text and answer based on the real content of the PDF.`;
}
