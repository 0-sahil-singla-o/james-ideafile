export const HEURISTIC_CONFIG = {
  // ── Full bypass: local model answer used directly, Gemini is NOT called ──
  // Safe on real-traffic benchmark (150 queries): max wrong score = 0.644.
  // Ambiguous queries (Grunge, Calm, Vaporwave) may occasionally bypass
  // incorrectly — accepted trade-off for ~52% bypass rate on real traffic.
  BYPASS_THRESHOLD: 0.85,


  // ── Signal weights (calibrated against 204 queries — do not change lightly) ──
  ROUTER_AGREEMENT_BONUS: 0.10,
  ROUTER_DISAGREEMENT_PENALTY: -0.50,
  DELTA_MULTIPLIER: 0.2,
  SHORT_QUERY_PENALTY: -0.10,

  // ── Absolute floors ──
  MIN_RAW_CONFIDENCE: 0.20,
  MIN_DELTA_THRESHOLD: 0.25,
};
