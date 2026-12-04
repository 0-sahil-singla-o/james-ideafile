export interface ValidationResult {
  status: "verified" | "corrected" | "skipped" | "failed";
  message?: string;
  local_protocol?: string;
}

export interface SubcategoryWeight {
  code: string;
  name: string;
  weight: number;
  is_gemini_prediction?: boolean;
}

export interface ClassificationResponse {
  source?: string;
  thread_id: string;
  raw_query: string;
  context: string;
  global_category: string;
  subcategory_code: string;
  subcategory_name: string;
  routing_tier: string;
  resolution_path: string;
  considered_subcategory_weights: SubcategoryWeight[];
  
  // legacy for fallback compatibility
  selected_protocol?: string;
  confidence_score?: number;
  scores?: Record<string, number>;
  validation?: ValidationResult;
  warnings?: string[];
  telemetry?: {
    geminiCostUsd?: number;
  };
}
