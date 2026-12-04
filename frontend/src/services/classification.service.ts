import { api } from "../api/api";
import type {
  ClassificationResponse,
  ValidationResult,
} from "../types/classification";

const THREAD_KEY = "thread_id";

// crypto.randomUUID is exposed ONLY in secure contexts (HTTPS / localhost), so
// it throws on plain-HTTP deployments. crypto.getRandomValues works everywhere,
// so fall back to a manual RFC-4122 v4 that still satisfies the backend .uuid().
const uuidv4 = (): string => {
  const c = globalThis.crypto;
  // Cast the feature check so TS doesn't narrow `c` to `never` below: the DOM
  // lib types declare randomUUID as always-present, but at runtime it isn't.
  if (typeof (c as { randomUUID?: unknown }).randomUUID === "function") {
    return c.randomUUID();
  }
  const b = new Uint8Array(16);
  c.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // variant 10
  const h = [...b].map((x) => x.toString(16).padStart(2, "0"));
  return `${h[0]}${h[1]}${h[2]}${h[3]}-${h[4]}${h[5]}-${h[6]}${h[7]}-${h[8]}${h[9]}-${h[10]}${h[11]}${h[12]}${h[13]}${h[14]}${h[15]}`;
};

// One stable UUID per workspace session, used to isolate classifications
// per thread on the backend (and to satisfy the {thread_id, raw_query} upsert).
const getThreadId = (): string => {
  let id = sessionStorage.getItem(THREAD_KEY);

  if (!id) {
    id = uuidv4();
    sessionStorage.setItem(THREAD_KEY, id);
  }

  return id;
};

// The backend exists in two response shapes: the nli-model build
// ({ raw_query, selected_protocol, confidence_score }) and the older Gemini
// build ({ query, category, confidence, pipeline }). Normalize either into the
// canonical frontend type so a backend/frontend version skew can't break the UI.
const normalize = (raw: Record<string, unknown>): ClassificationResponse => {
  const r = raw ?? {};
  return {
    source: r.source as string | undefined,
    thread_id: (r.thread_id as string) ?? "",
    raw_query: (r.raw_query as string) ?? (r.query as string) ?? "",
    context: (r.context as string) ?? "",
    
    // New fields
    global_category: (r.global_category as string) ?? "",
    subcategory_code: (r.subcategory_code as string) ?? "",
    subcategory_name: (r.subcategory_name as string) ?? "",
    routing_tier: (r.routing_tier as string) ?? "",
    resolution_path: (r.resolution_path as string) ?? "",
    considered_subcategory_weights: (r.considered_subcategory_weights as any[]) ?? [],

    // Legacy fallbacks
    selected_protocol:
      (r.selected_protocol as string) ?? (r.category as string) ?? "",
    confidence_score:
      (r.confidence_score as number) ?? (r.confidence as number),
    scores: r.scores as Record<string, number> | undefined,
    validation: r.validation as ValidationResult | undefined,
    warnings: r.warnings as string[] | undefined,
    telemetry: r.telemetry as { geminiCostUsd?: number } | undefined,
  };
};

export const classifyQuery = async (
  rawQuery: string,
  useScraping: boolean = true
): Promise<ClassificationResponse> => {
  const response = await api.post<Record<string, unknown>>("/classify", {
    thread_id: getThreadId(),
    raw_query: rawQuery,
    use_scraping: useScraping,
  });

  return normalize(response.data);
};
