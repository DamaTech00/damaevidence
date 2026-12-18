/**
 * Typed API client for the Dama FastAPI backend.
 * Base URL from NEXT_PUBLIC_API_URL env var (default: http://localhost:8000).
 */

import { mockApi } from "./mock";

/** When true, the frontend runs fully on seeded mock data (no backend). */
const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ── Token storage (in-memory — no localStorage for security) ─────────────────
let _accessToken: string | null = null;
let _refreshToken: string | null = null;

export function setTokens(access: string, refresh: string) {
  _accessToken = access;
  _refreshToken = refresh;
}

export function clearTokens() {
  _accessToken = null;
  _refreshToken = null;
}

export function getAccessToken() {
  return _accessToken;
}

// ── Core fetch wrapper ────────────────────────────────────────────────────────

async function req<T>(
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (_accessToken) {
    headers["Authorization"] = `Bearer ${_accessToken}`;
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  // Auto-refresh on 401
  if (res.status === 401 && retry && _refreshToken) {
    const refreshed = await tryRefresh();
    if (refreshed) return req<T>(path, options, false);
    clearTokens();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.detail ?? res.statusText);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

async function tryRefresh(): Promise<boolean> {
  if (!_refreshToken) return false;
  try {
    const data = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: _refreshToken }),
    }).then((r) => r.json());
    if (data.access_token) {
      _accessToken = data.access_token;
      return true;
    }
  } catch {}
  return false;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const get  = <T>(path: string) => req<T>(path);
const post = <T>(path: string, body?: unknown) =>
  req<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
const patch = <T>(path: string, body: unknown) =>
  req<T>(path, { method: "PATCH", body: JSON.stringify(body) });
const del  = (path: string) => req<void>(path, { method: "DELETE" });

// ── Types (mirror backend schemas) ───────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface MagicLinkRequestResponse {
  detail: string;
  /** Only set when the backend runs the console email transport in dev. */
  dev_link?: string | null;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  picott: Record<string, string> | null;
  prospero_id: string | null;
  phase: string;
  blind_mode: boolean;
  created_by: string;
  created_at: string;
  member_count: number;
  article_count: number;
}

export interface Article {
  id: string;
  project_id: string;
  title: string;
  abstract: string | null;
  authors: string | null;
  year: number | null;
  journal: string | null;
  doi: string | null;
  pmid: string | null;
  picott_match: Record<string, { text: string; match: boolean }> | null;
  picott_score: number | null;
  queue_position: number | null;
  imported_at: string;
}

export type DecisionValue = "include" | "maybe" | "exclude";

export interface Decision {
  id: string;
  article_id: string;
  project_id: string;
  user_id: string;
  phase: string;
  decision: DecisionValue;
  exclusion_reason: string | null;
  note: string | null;
  decided_at: string;
}

export interface ScreeningStats {
  project_id: string;
  total: number;
  screened: number;
  remaining: number;
  included: number;
  excluded: number;
  conflicts: number;
  my_screened: number;
  kappa: number | null;
  kappa_n: number;
  pace: number | null;
  blind_active: boolean;
}

export interface NextArticleResponse {
  article: Article | null;
  position: number | null;
  total: number;
  my_screened: number;
  my_previous_decision: Decision | null;
}

export interface FullTextDoc {
  id: string;
  article_id: string;
  project_id: string;
  uploaded_by: string;
  original_filename: string;
  file_size_bytes: number | null;
  status: "pending" | "processing" | "done" | "failed";
  markdown: string | null;
  page_count: number | null;
  word_count: number | null;
  image_count: number | null;
  error_message: string | null;
  uploaded_at: string;
  converted_at: string | null;
}

export interface FullTextStatus {
  status: "not_uploaded" | "pending" | "processing" | "done" | "failed";
  page_count: number | null;
  word_count: number | null;
  image_count: number | null;
  error_message: string | null;
}

export interface FullTextQueueItem {
  article_id: string;
  title: string;
  authors: string | null;
  year: number | null;
  journal: string | null;
  fulltext_status: "not_uploaded" | "pending" | "processing" | "done" | "failed";
  page_count: number | null;
}

export interface ReviewerDecision {
  user_id: string;
  name: string;
  role: string;
  decision: DecisionValue;
  exclusion_reason: string | null;
  note: string | null;
  decided_at: string;
}

export interface ConflictItem {
  article: Article;
  reviewer_1: ReviewerDecision;
  reviewer_2: ReviewerDecision;
  ai_summary?: string | null;
}

export interface ConflictListResponse {
  items: ConflictItem[];
  total: number;
  resolved: number;
}

export interface ChecklistItem {
  number: string;
  section: string;
  item: string;
  status: "complete" | "partial" | "pending" | "na";
  auto_assessed: boolean;
  notes: string | null;
}

export interface PrismaChecklist {
  items: ChecklistItem[];
  complete: number;
  partial: number;
  pending: number;
  pct: number;
}

export interface PrismaReport {
  flow: PrismaFlow;
  checklist: PrismaChecklist;
  methods_text: string;
  citation: string;
}

export interface PrismaFlow {
  project_id: string;
  identification: {
    records_identified: number;
    by_source: { source: string; n: number }[];
    duplicates_removed: number;
    records_after_dedup: number;
  };
  screening: {
    records_screened: number;
    records_excluded: number;
    exclusion_reasons: { reason: string; n: number }[];
    screened_by_one: number;
    in_progress: boolean;
    progress_pct: number;
  };
  eligibility: {
    fulltext_assessed: number;
    fulltext_excluded: number;
    exclusion_reasons: { reason: string; n: number }[];
    pending: boolean;
  };
  included: {
    studies_included: number;
    qualitative_synthesis: number;
    quantitative_synthesis: number;
  };
}

// ── API calls ─────────────────────────────────────────────────────────────────

const realApi = {
  auth: {
    devLogin: (email: string, name: string) =>
      post<TokenResponse>(`/auth/dev-login?email=${encodeURIComponent(email)}&name=${encodeURIComponent(name)}`),
    me: () => get<User>("/auth/me"),
    refresh: (refresh_token: string) =>
      post<TokenResponse>("/auth/refresh", { refresh_token }),
    googleLoginUrl: () => `${BASE}/auth/google/login`,
    requestMagicLink: (email: string) =>
      post<MagicLinkRequestResponse>("/auth/magic-link/request", { email }),
    verifyMagicLink: (token: string) =>
      post<TokenResponse>("/auth/magic-link/verify", { token }),
  },

  projects: {
    list: () => get<Project[]>("/projects"),
    get: (id: string) => get<Project>(`/projects/${id}`),
    create: (body: { name: string; description?: string; picott?: Record<string, string>; prospero_id?: string }) =>
      post<Project>("/projects", body),
    update: (id: string, body: Partial<Project>) => patch<Project>(`/projects/${id}`, body),
  },

  screening: {
    stats: (projectId: string) =>
      get<ScreeningStats>(`/projects/${projectId}/screening/stats`),
    next: (projectId: string) =>
      get<NextArticleResponse>(`/projects/${projectId}/screening/next`),
    decide: (
      projectId: string,
      articleId: string,
      body: { decision: DecisionValue; exclusion_reason?: string; note?: string; time_ms?: number }
    ) => post<Decision>(`/projects/${projectId}/articles/${articleId}/decision`, body),
  },

  prisma: {
    report: (projectId: string) =>
      get<PrismaReport>(`/projects/${projectId}/prisma`),
    flow: (projectId: string) =>
      get<PrismaFlow>(`/projects/${projectId}/prisma/flow`),
    svgUrl: (projectId: string, token?: string) =>
      `${BASE}/projects/${projectId}/prisma/svg${token ? `?access_token=${token}` : ""}`,
    methodsText: (projectId: string) =>
      get<{ text: string; word_count: number }>(`/projects/${projectId}/prisma/methods-text`),
  },

  fulltext: {
    upload: async (projectId: string, articleId: string, file: File) => {
      const form = new FormData();
      form.append("file", file);
      const headers: Record<string, string> = {};
      const token = getAccessToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(
        `${BASE}/projects/${projectId}/articles/${articleId}/fulltext/upload`,
        { method: "POST", body: form, headers }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.detail ?? res.statusText);
      }
      return res.json() as Promise<FullTextDoc>;
    },
    get: (projectId: string, articleId: string) =>
      get<FullTextDoc>(`/projects/${projectId}/articles/${articleId}/fulltext`),
    status: (projectId: string, articleId: string) =>
      get<FullTextStatus>(`/projects/${projectId}/articles/${articleId}/fulltext/status`),
    queue: (projectId: string) =>
      get<FullTextQueueItem[]>(`/projects/${projectId}/fulltext`),
  },

  conflicts: {
    list: (projectId: string) =>
      get<ConflictListResponse>(`/projects/${projectId}/conflicts`),
    get: (projectId: string, articleId: string) =>
      get<ConflictItem>(`/projects/${projectId}/conflicts/${articleId}`),
    arbitrate: (
      projectId: string,
      articleId: string,
      body: { decision: DecisionValue; exclusion_reason?: string; note?: string }
    ) => post<Decision>(`/projects/${projectId}/conflicts/${articleId}/arbitrate`, body),
    aiAnalysis: (projectId: string, articleId: string) =>
      get<{ analysis: string; recommendation: string | null }>(
        `/projects/${projectId}/conflicts/${articleId}/ai-analysis`
      ),
  },
};

// ── Account-level features (AI connections, team, congresses, voice charts) ──
// These need the real backend; there is no mock for them.

export const DEMO_MODE = DEMO;

export interface AIProvider {
  id: string;
  label: string;
  needs_key: boolean;
  needs_model: boolean;
  needs_base_url: boolean;
  default_base_url: string | null;
  local: boolean;
  available: boolean;
}

export interface AIConnection {
  id: string;
  provider: string;
  label: string;
  key_saved: boolean;
  key_hint: string | null;
  model: string | null;
  base_url: string | null;
  is_default: boolean;
  last_used_at: string | null;
}

export interface AIConnectionInput {
  provider: string;
  label?: string;
  api_key?: string;
  model?: string;
  base_url?: string;
  make_default?: boolean;
}

export interface Congress {
  id: string;
  name: string;
  organizer: string | null;
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  format: string | null;
  abstract_deadline: string | null;
  registration_deadline: string | null;
  topics: string[] | null;
  official_url: string;
  status: "confirmed" | "to_verify";
  verified_at: string | null;
  notes: string | null;
  days_to_abstract_deadline: number | null;
  watching: boolean;
}

export interface ChartSpec {
  template: string;
  title?: string | null;
  x_label?: string | null;
  favours_left?: string | null;
  favours_right?: string | null;
  effect_measure?: string | null;
  model?: "common" | "random" | null;
  show_i2?: boolean | null;
  show_weights?: boolean | null;
  show_prediction_interval?: boolean | null;
  sort_by?: string | null;
  color_scheme?: string | null;
  font_size?: number | null;
  width_px?: number | null;
  height_px?: number | null;
  language?: "pt" | "en" | null;
}

export interface VoiceSpecResult {
  spec: ChartSpec;
  understood: string[];
  ignored: string[];
  used_ai: boolean;
}

export interface MetaInputs {
  outcome_type: string;
  k: number;
  design: string;
  i2?: number | null;
  has_zero_cells: boolean;
  rare_events: boolean;
  same_scale: boolean;
  clinical_heterogeneity: boolean;
  has_rob_assessment: boolean;
  pre_specified_subgroups: boolean;
}

export interface MetaSuggestion {
  id: string;
  category: string;
  level: "recommended" | "consider" | "warning";
  title: string;
  why: string;
  r_snippet: string | null;
}

export interface Invitation {
  id: string;
  email: string;
  role: "reviewer" | "observer" | "pi";
  expires_at: string;
  created_at: string;
}

const put = <T>(path: string) => req<T>(path, { method: "PUT" });

export const apiExtra = {
  ai: {
    providers: () => get<AIProvider[]>("/ai/providers"),
    list: () => get<AIConnection[]>("/ai/connections"),
    create: (body: AIConnectionInput) => post<AIConnection>("/ai/connections", body),
    test: (id: string) => post<{ ok: boolean; provider: string; model: string }>(`/ai/connections/${id}/test`),
    makeDefault: (id: string) => req<AIConnection>(`/ai/connections/${id}/default`, { method: "PATCH" }),
    remove: (id: string) => del(`/ai/connections/${id}`),
  },
  congresses: {
    radar: (horizonDays = 180) => get<Congress[]>(`/congresses/radar?horizon_days=${horizonDays}`),
    list: (params: { q?: string; topic?: string; upcoming_only?: boolean } = {}) => {
      const qs = new URLSearchParams();
      if (params.q) qs.set("q", params.q);
      if (params.topic) qs.set("topic", params.topic);
      if (params.upcoming_only === false) qs.set("upcoming_only", "false");
      const s = qs.toString();
      return get<Congress[]>(`/congresses${s ? `?${s}` : ""}`);
    },
    watch: (id: string) => put<void>(`/congresses/${id}/watch`),
    unwatch: (id: string) => del(`/congresses/${id}/watch`),
  },
  charts: {
    templates: () => get<{ id: string; label: string }[]>("/charts/templates"),
    voiceSpec: (transcript: string, opts: { current?: ChartSpec | null; use_ai?: boolean } = {}) =>
      post<VoiceSpecResult>("/charts/voice-spec", { transcript, ...opts }),
  },
  analysis: {
    metaSuggestions: (body: MetaInputs) =>
      post<{ suggestions: MetaSuggestion[]; disclaimer: string }>("/analysis/meta-suggestions", body),
  },
  team: {
    invite: (projectId: string, email: string, role: "reviewer" | "observer") =>
      post<{ status: string; email_sent: boolean }>(`/projects/${projectId}/invitations`, { email, role }),
    invitations: (projectId: string) => get<Invitation[]>(`/projects/${projectId}/invitations`),
    revoke: (projectId: string, id: string) => del(`/projects/${projectId}/invitations/${id}`),
  },
  account: {
    exportData: () => get<Record<string, unknown>>("/account/export"),
    remove: (confirmEmail: string, deleteSoleProjects: boolean) =>
      req<void>("/account", {
        method: "DELETE",
        body: JSON.stringify({ confirm_email: confirmEmail, delete_sole_projects: deleteSoleProjects }),
      }),
  },
};

// In demo mode the app uses seeded mock data; otherwise the real backend.
export const api = DEMO ? (mockApi as unknown as typeof realApi) : realApi;
