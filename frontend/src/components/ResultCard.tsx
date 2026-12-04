import type { ReactNode } from "react";
import type {
  ClassificationResponse,
  ValidationResult,
} from "../types/classification";
import {
  Brain,
  Target,
  FileText,
  CheckCircle2,
  BarChart3,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

interface Props {
  data: ClassificationResponse;
}

// Surface the optional Gemini validation step. Renders nothing when validation
// was skipped (no key) so the local-only flow looks unchanged.
function ValidationNotice({ validation }: { validation?: ValidationResult }) {
  if (!validation) return null;

  const styles: Record<
    string,
    { wrap: string; icon: ReactNode; text: string }
  > = {
    verified: {
      wrap: "border-green-200 bg-green-50 text-green-700",
      icon: <ShieldCheck className="h-4 w-4 text-green-600" />,
      text: "Verified by Gemini",
    },
    corrected: {
      wrap: "border-blue-200 bg-blue-50 text-blue-700",
      icon: <Sparkles className="h-4 w-4 text-blue-600" />,
      text: validation.message ?? "Adjusted by Gemini",
    },
    failed: {
      wrap: "border-amber-200 bg-amber-50 text-amber-800",
      icon: <ShieldAlert className="h-4 w-4 text-amber-600" />,
      text:
        validation.message ??
        "Gemini failed to validate — showing local result.",
    },
  };

  const style = styles[validation.status];
  if (!style) return null; // skipped → nothing

  return (
    <div
      className={`mt-3 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium ${style.wrap}`}
    >
      {style.icon}
      <span>{style.text}</span>
    </div>
  );
}

// Coerce a possibly-undefined number to a percentage string. Older cached
// responses (e.g. from the previous Gemini build sharing the same Redis) can
// arrive without confidence_score/scores, so every numeric read is guarded.
const toPercent = (value: number | undefined, digits: number): string => {
  if (typeof value !== "number" || Number.isNaN(value)) return "0";
  return (value <= 1 ? value * 100 : value).toFixed(digits);
};

export default function ResultCard({ data }: Props) {
  const confidencePercentage = toPercent(data.confidence_score, 2);

  // Softmax distribution across primitives, sorted high -> low. (Legacy fallback)
  const legacyDistribution = Object.entries(data.scores ?? {})
    .filter(([, score]) => typeof score === "number")
    .sort((a, b) => b[1] - a[1]);

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg">
      {/* Header */}
      <div className="border-b border-gray-100 bg-gray-50 px-6 py-4">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">
            Classification Result
          </h2>
        </div>
      </div>

      <div className="space-y-6 p-6">
        {/* Query */}
        <div>
          <p className="mb-2 text-sm font-medium text-gray-500">Query</p>
          <div className="rounded-xl bg-gray-50 px-4 py-3 text-gray-900">
            {data.raw_query}
          </div>
        </div>

        {/* Category */}
        <div>
          <div className="mb-2 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <p className="text-sm font-medium text-gray-500">
              Selected Protocol
            </p>
          </div>

          {data.subcategory_code ? (
            <div className="inline-flex flex-col gap-1 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
              <span className="text-xs font-semibold text-blue-500 uppercase tracking-wider">{data.global_category}</span>
              <span className="text-sm font-bold text-blue-800">{data.subcategory_code} — {data.subcategory_name}</span>
            </div>
          ) : (
            <span className="inline-flex rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
              {data.selected_protocol}
            </span>
          )}

          <ValidationNotice validation={data.validation} />
        </div>
        
        {/* Routing Tier */}
        {data.routing_tier && (
          <div>
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-purple-600" />
              <p className="text-sm font-medium text-gray-500">
                Resolution Engine
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
              <p className="font-semibold text-gray-900">{data.routing_tier}</p>
              <p className="mt-1 text-gray-600">{data.resolution_path}</p>
            </div>
          </div>
        )}



        {/* Confidence */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-orange-500" />
              <p className="text-sm font-medium text-gray-500">Confidence</p>
            </div>
            <span className="font-semibold text-gray-900">
              {confidencePercentage}%
            </span>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{
                width: `${confidencePercentage}%`,
              }}
            />
          </div>
        </div>

        {/* Considered Candidates (New) */}
        {data.considered_subcategory_weights && data.considered_subcategory_weights.length > 0 && (
          <div>
            <div className="mb-3 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-600" />
              <p className="text-sm font-medium text-gray-500">
                Considered Candidates
              </p>
            </div>
            <div className="space-y-2">
              {data.considered_subcategory_weights.map((item) => {
                const isGemini = item.is_gemini_prediction;
                const pct = toPercent(item.weight, 1);
                return (
                  <div key={item.code} className="flex items-center gap-3">
                    <span className="w-20 text-xs font-medium text-gray-600 truncate" title={item.name}>
                      {item.code}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full ${isGemini ? 'bg-purple-500' : 'bg-blue-400'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {isGemini && (
                      <span className="text-xs font-semibold text-purple-600 whitespace-nowrap mr-2">
                        Gemini Override
                      </span>
                    )}
                    <span className="w-12 text-right text-xs tabular-nums text-gray-500">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Score distribution (Legacy fallback) */}
        {(!data.considered_subcategory_weights || data.considered_subcategory_weights.length === 0) && legacyDistribution.length > 0 && (
          <div>
            <div className="mb-3 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-600" />
              <p className="text-sm font-medium text-gray-500">
                Probability Distribution
              </p>
            </div>
            <div className="space-y-2">
              {legacyDistribution.map(([primitive, score]) => {
                const pct = toPercent(score, 1);
                return (
                  <div key={primitive} className="flex items-center gap-3">
                    <span className="w-20 text-xs font-medium text-gray-600">
                      {primitive}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-blue-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-12 text-right text-xs tabular-nums text-gray-500">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Context */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <FileText className="h-4 w-4 text-purple-600" />
            <p className="text-sm font-medium text-gray-500">Search Context</p>
          </div>
          <div className="max-h-96 overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 p-4">
            <pre className="whitespace-pre-wrap wrap-break-words text-sm text-gray-700">
              {data.context}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
