"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, type FullTextQueueItem } from "@/lib/api";
import { FileText, Upload, CheckCircle, Clock, AlertCircle, Loader } from "lucide-react";

const STATUS_META = {
  not_uploaded: { label: "Sem PDF",       color: "rgba(var(--ink),0.25)", icon: <FileText size={13}/> },
  pending:      { label: "Na fila",        color: "#FBBF24",                icon: <Clock size={13}/> },
  processing:   { label: "Convertendo...", color: "#5B8FCF",                icon: <Loader size={13}/> },
  done:         { label: "Pronto",         color: "#2E8B57",                icon: <CheckCircle size={13}/> },
  failed:       { label: "Erro",           color: "#F87171",                icon: <AlertCircle size={13}/> },
};

export default function FullTextQueuePage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const [articles, setArticles] = useState<FullTextQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadingFor = useRef<string | null>(null);

  useEffect(() => {
    api.fulltext.queue(projectId).then(setArticles).finally(() => setLoading(false));
  }, [projectId]);

  // Poll for status updates while any are processing
  useEffect(() => {
    const hasProcessing = articles.some(
      (a) => a.fulltext_status === "pending" || a.fulltext_status === "processing"
    );
    if (!hasProcessing) return;
    const id = setInterval(() => {
      api.fulltext.queue(projectId).then(setArticles);
    }, 3000);
    return () => clearInterval(id);
  }, [articles, projectId]);

  function triggerUpload(articleId: string) {
    uploadingFor.current = articleId;
    fileInputRef.current?.click();
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const articleId = uploadingFor.current;
    if (!file || !articleId) return;
    e.target.value = "";

    setUploading(articleId);
    try {
      await api.fulltext.upload(projectId, articleId, file);
      const updated = await api.fulltext.queue(projectId);
      setArticles(updated);
    } catch (err: any) {
      alert("Erro ao fazer upload: " + err.message);
    } finally {
      setUploading(null);
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        Carregando...
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex-1">
          <div className="text-sm font-semibold">Full-Text Review</div>
          <div className="text-xs" style={{ color: "rgba(var(--ink),0.3)" }}>
            {articles.filter((a) => a.fulltext_status === "done").length} / {articles.length} PDFs convertidos
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-2xl mx-auto">
          {articles.length === 0 ? (
            <div
              className="text-center py-20 rounded-lg text-sm"
              style={{ border: "1px dashed rgba(var(--ink),0.1)", color: "rgba(var(--ink),0.3)" }}
            >
              Nenhum artigo incluído na triagem ainda.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {articles.map((a) => {
                const meta = STATUS_META[a.fulltext_status];
                const isUploading = uploading === a.article_id;
                const isDone = a.fulltext_status === "done";

                return (
                  <div
                    key={a.article_id}
                    className="rounded-lg px-4 py-3 flex items-center gap-3 transition-all"
                    style={{
                      background: "var(--bg-card)",
                      border: `1px solid ${isDone ? "rgba(46,139,87,0.2)" : "rgba(var(--ink),0.07)"}`,
                      cursor: isDone ? "pointer" : "default",
                    }}
                    onClick={() => isDone && router.push(`/dashboard/${projectId}/fulltext/${a.article_id}`)}
                  >
                    {/* Status icon */}
                    <div style={{ color: meta.color, flexShrink: 0 }}>
                      {isUploading ? <Loader size={13} className="animate-spin" /> : meta.icon}
                    </div>

                    {/* Article info */}
                    <div className="flex-1 min-w-0">
                      <div
                        className="text-sm font-medium truncate"
                        style={{ color: isDone ? "rgba(var(--ink),0.88)" : "rgba(var(--ink),0.65)" }}
                      >
                        {a.title}
                      </div>
                      <div className="text-xs mt-0.5 flex gap-2" style={{ color: "rgba(var(--ink),0.3)" }}>
                        {a.authors && <span>{a.authors}</span>}
                        {a.year && <span>· {a.year}</span>}
                        {a.page_count && <span>· {a.page_count} págs.</span>}
                      </div>
                    </div>

                    {/* Status badge */}
                    <span
                      className="text-xs font-medium px-2 py-0.5 rounded flex-shrink-0 flex items-center gap-1"
                      style={{
                        background: isDone ? "rgba(46,139,87,0.1)" : "rgba(var(--ink),0.05)",
                        color: meta.color,
                      }}
                    >
                      {isUploading ? "Enviando..." : meta.label}
                    </span>

                    {/* Upload button */}
                    {!isDone && a.fulltext_status !== "processing" && a.fulltext_status !== "pending" && (
                      <button
                        onClick={(e) => { e.stopPropagation(); triggerUpload(a.article_id); }}
                        disabled={isUploading}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium flex-shrink-0 transition-all disabled:opacity-40"
                        style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}
                      >
                        <Upload size={12} />
                        PDF
                      </button>
                    )}

                    {isDone && (
                      <span className="text-xs flex-shrink-0" style={{ color: "#5B8FCF" }}>
                        Abrir →
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}
