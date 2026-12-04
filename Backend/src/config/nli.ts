// @xenova/transformers is ESM-only. Under "module": "CommonJS" TypeScript would
// downlevel a normal dynamic import() to require(), which cannot load an ESM-only
// package. Wrapping it in `new Function` preserves a native dynamic import at runtime.
const dynamicImport = new Function(
  "specifier",
  "return import(specifier)",
) as (specifier: string) => Promise<typeof import("@xenova/transformers")>;

export type ZeroShotPipeline = (
  text: string,
  labels: string[],
  options?: { hypothesis_template?: string; multi_label?: boolean },
) => Promise<{ sequence: string; labels: string[]; scores: number[] }>;

// The cross-encoder is heavyweight: load it once and reuse across requests.
let pipelinePromise: Promise<ZeroShotPipeline> | null = null;

export const getZeroShotClassifier = (): Promise<ZeroShotPipeline> => {
  if (!pipelinePromise) {
    pipelinePromise = dynamicImport("@xenova/transformers")
      .then(
        ({ pipeline }) =>
          // quantized:false loads full-precision weights. The int8-quantized
          // default collapses confidence to ~0.18 and misclassifies the
          // fine-grained 7-way taxonomy; full precision clears the matrix 7/7.
          pipeline("zero-shot-classification", "Xenova/mobilebert-uncased-mnli", {
            quantized: false,
          }) as unknown as Promise<ZeroShotPipeline>,
      )
      .catch((error) => {
        // Never cache a rejected promise. The first load downloads ~1.6GB from
        // the HF Hub; a transient network blip or momentary memory pressure
        // would otherwise poison this singleton and break EVERY future request
        // until the process restarts. Reset so the next request retries.
        pipelinePromise = null;
        throw error;
      });
  }

  return pipelinePromise;
};
