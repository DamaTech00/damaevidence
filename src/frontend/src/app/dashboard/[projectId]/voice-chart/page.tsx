"use client";

import { useEffect, useRef, useState } from "react";
import { apiExtra, DEMO_MODE, type ChartSpec, type VoiceSpecResult } from "@/lib/api";
import { Notice, buttonStyle, card, errMsg, inputStyle } from "@/components/account/AccountShell";

/* Minimal typing for the browser speech API (not in lib.dom for all setups). */
interface SpeechResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognizerCtor = new () => Recognizer;

function getRecognizerCtor(): RecognizerCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const EXAMPLE =
  "Forest plot estilo RevMan, título Mortalidade em 28 dias, favorece tratamento à esquerda e favorece controle à direita, risco relativo, efeitos aleatórios, mostrar I2, sem pesos, ordenar por ano, fonte 14";

const LABELS: Record<string, string> = {
  template: "Template", title: "Title", x_label: "X axis", favours_left: "Favours (left)", favours_right: "Favours (right)",
  effect_measure: "Effect measure", model: "Model", show_i2: "Show I²", show_weights: "Show weights",
  show_prediction_interval: "Prediction interval", sort_by: "Sort by", color_scheme: "Colours",
  font_size: "Font size", width_px: "Width (px)", height_px: "Height (px)", language: "Language",
};

export default function VoiceChartPage() {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const supported = typeof window !== "undefined" && getRecognizerCtor() !== null;
  const [useAi, setUseAi] = useState(false);
  const [result, setResult] = useState<VoiceSpecResult | null>(null);
  const [spec, setSpec] = useState<ChartSpec | null>(null);
  const [templates, setTemplates] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rec = useRef<Recognizer | null>(null);

  useEffect(() => {
    if (DEMO_MODE) return;
    apiExtra.charts.templates()
      .then((t) => setTemplates(Object.fromEntries(t.map((x) => [x.id, x.label]))))
      .catch(() => {});
    return () => rec.current?.stop();
  }, []);

  function toggleMic() {
    if (listening) { rec.current?.stop(); return; }
    const Ctor = getRecognizerCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "pt-BR";
    r.continuous = false;
    r.interimResults = true;
    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      setText(t);
    };
    r.onerror = (e) => {
      setError(e.error === "not-allowed" ? "Microphone blocked. Allow it in the browser, or type instead." : `Voice input failed (${e.error}). You can type instead.`);
      setListening(false);
    };
    r.onend = () => setListening(false);
    rec.current = r;
    setError(null);
    setListening(true);
    r.start();
  }

  async function apply() {
    if (text.trim().length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiExtra.charts.voiceSpec(text.trim(), { current: spec, use_ai: useAi });
      setResult(res);
      setSpec(res.spec);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const entries = spec ? Object.entries(spec).filter(([, v]) => v !== null && v !== undefined) : [];

  return (
    <div className="h-full overflow-y-auto p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-xl font-bold tracking-tight">Chart by voice</h1>
        <p className="text-sm mt-1 mb-4" style={{ color: "rgba(var(--ink),0.45)" }}>
          Say or type how the chart should look; Dama turns it into a template. You can keep adjusting (&ldquo;agora fonte 16&rdquo;).
        </p>
        {DEMO_MODE && <Notice tone="warn">Demo mode: this screen needs the real backend.</Notice>}

        <div style={card} className="space-y-3 text-sm">
          <textarea
            style={{ ...inputStyle, minHeight: 90 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            placeholder={EXAMPLE}
            aria-label="Chart instruction"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              style={{ ...buttonStyle, background: listening ? "#F87171" : undefined, color: listening ? "white" : undefined }}
              onClick={toggleMic}
              disabled={!supported}
              aria-pressed={listening}
              title={supported ? "Speak" : "This browser has no voice input"}
            >
              {listening ? "● Listening... (click to stop)" : "🎤 Speak"}
            </button>
            <button type="button" style={{ ...buttonStyle, background: "#244E86", color: "white" }} onClick={apply} disabled={busy || DEMO_MODE}>
              {busy ? "Working..." : "Apply"}
            </button>
            <button type="button" style={buttonStyle} onClick={() => setText(EXAMPLE)}>Example</button>
            <label className="flex items-center gap-2 ml-auto">
              <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} />
              Let my AI fill gaps
            </label>
          </div>
          <p className="text-xs" style={{ color: "rgba(var(--ink),0.45)" }}>
            {supported
              ? "Voice uses your browser&apos;s speech service (in Chrome, audio is sent to Google). Do not dictate patient data; typing keeps everything on your side."
              : "This browser has no voice input: type the instruction instead."}
            {useAi && " With “my AI”, the sentence (not your data) is sent to the provider set in AI connections."}
          </p>
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        {result && spec && (
          <div className="mt-6">
            <h2 className="font-semibold text-sm uppercase tracking-widest mb-2" style={{ color: "rgba(var(--ink),0.4)" }}>
              What Dama understood {result.used_ai && "(with AI help)"}
            </h2>
            <ul className="text-sm list-disc pl-5 mb-2">
              {result.understood.map((u) => <li key={u}>{u}</li>)}
            </ul>
            {result.ignored.length > 0 && (
              <Notice tone="warn">Not understood: {result.ignored.join("; ")}</Notice>
            )}

            <div style={card} className="mt-3">
              <table className="text-sm w-full">
                <tbody>
                  {entries.map(([k, v]) => (
                    <tr key={k}>
                      <td className="py-0.5 pr-4" style={{ color: "rgba(var(--ink),0.5)" }}>{LABELS[k] ?? k}</td>
                      <td>{k === "template" ? templates[String(v)] ?? String(v) : String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-3 flex gap-2">
                <button
                  style={buttonStyle}
                  onClick={() => navigator.clipboard.writeText(JSON.stringify(spec, null, 2))}
                >
                  Copy template (JSON)
                </button>
                <button style={buttonStyle} onClick={() => { setSpec(null); setResult(null); }}>Start over</button>
              </div>
              <p className="text-xs mt-3" style={{ color: "rgba(var(--ink),0.45)" }}>
                This is the chart template only. Drawing the chart from your extracted data is the next step and is not built yet.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
