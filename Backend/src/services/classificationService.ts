import { AppError } from "../utils/AppError";
import { getZeroShotClassifier } from "../config/nli";
import { SubcategoryCodeEnum } from "../validators/categorizerValidator";
import { SUBCATEGORY_LOOKUP } from "../types/category";

const PRIMITIVE_TEMPLATES: Record<string, string> = {
  "PLACE": "This text is about a location or place such as {}.",
  "BRAND": "This text is about the brand or company {}.",
  "MEDIA": "This text refers to a media property such as a {}.",
  "ASSETS": "This text refers to a financial asset or property such as {}.",
  "MATTER": "This text refers to a physical object or substance such as {}.",
  "ERA": "This text discusses a time period, aesthetic, or movement related to {}.",
  "THEORY": "This text discusses a concept or theory related to {}.",
  "PERSONA": "The person or figure mentioned in this text is a {}.",
  "EVENT": "This text discusses an event related to {}.",
  "PURSUIT": "This text is about a hobby or pursuit related to {}.",
  "FIELD": "This text is about the field of {}.",
  "TECHNOLOGY": "This text refers to a technology or software such as {}.",
  "DEFAULT": "This text is about {}."
};

const CODE_BY_HYPOTHESIS = new Map<string, string>();

for (const [code, lookup] of Object.entries(SUBCATEGORY_LOOKUP)) {
  CODE_BY_HYPOTHESIS.set(lookup.name, code);
}

export interface ClassificationResult {
  category: string;
  confidence: number;
  secondConfidence: number;
  scores: Record<string, number>;
}

export class ClassificationService {
  async classify(
    rawQuery: string,
    context: string,
    topCategories?: {code: string, score: number}[],
    mobileBertWeight: number = 0.6,
  ): Promise<ClassificationResult> {
    let premise = context?.trim() ? `Topic: "${rawQuery}". Context: ${context.trim()}` : rawQuery;

    // Safety check: MobileBERT has a strict 512 token limit (~2000 chars max).
    // We must leave room for the hypothesis labels, so we hard-cap the premise at 1000 characters.
    const MAX_PREMISE_CHARS = 1000;
    if (premise.length > MAX_PREMISE_CHARS) {
      premise = premise.slice(0, MAX_PREMISE_CHARS);
    }

    const activeLabels = topCategories
      ? topCategories.map((c) => SUBCATEGORY_LOOKUP[c.code].name)
      : Object.values(SUBCATEGORY_LOOKUP).map((lookup) => lookup.name);

    let topPrimitive = "DEFAULT";
    if (topCategories && topCategories.length > 0) {
      const firstPrimitive = SUBCATEGORY_LOOKUP[topCategories[0].code]?.primitive;
      const isMixed = topCategories.some(c => SUBCATEGORY_LOOKUP[c.code]?.primitive !== firstPrimitive);

      // If we are evaluating a mixed bag of primitives (especially common during Gemini anchor injection),
      // we MUST use the DEFAULT template to avoid grammatically penalizing the outliers.
      topPrimitive = isMixed ? "DEFAULT" : (firstPrimitive || "DEFAULT");
    }

    const hypothesisTemplate = PRIMITIVE_TEMPLATES[topPrimitive] || PRIMITIVE_TEMPLATES["DEFAULT"];

    const classifier = await getZeroShotClassifier();

    const output = await classifier(premise, activeLabels, {
      hypothesis_template: hypothesisTemplate,
      multi_label: false,
    });

    const scores = SubcategoryCodeEnum.options.reduce((acc, c) => {
      acc[c] = 0;
      return acc;
    }, {} as Record<string, number>);

    let currentWeight = 0.5; // Default: 50% MobileBERT / 50% MiniLM
    // if (topPrimitive === 'TECHNOLOGY' || topPrimitive === 'BRAND' || topPrimitive === 'ERA') {
    //     currentWeight = 0.3; // 30% MobileBERT / 70% MiniLM
    // }
    const minilmWeight = 1.0 - currentWeight;

    output.labels.forEach((label: string, index: number) => {
      const code = CODE_BY_HYPOTHESIS.get(label);
      if (code) {
        const mobilebertScore = output.scores[index];
        let minilmScore = 0;
        if (topCategories) {
           const candidate = topCategories.find(c => c.code === code);
           if (candidate) minilmScore = candidate.score;
        }

        let compositeScore = (mobilebertScore * currentWeight) + (minilmScore * minilmWeight);

        const primitive = SUBCATEGORY_LOOKUP[code]?.primitive;
        if (primitive === 'PURSUIT') {
           compositeScore -= 0.10;
        }

        scores[code] = compositeScore;
      }
    });

    // Sort scores to get the new top code based on composite scores
    const sortedScores = Object.entries(scores).sort((a, b) => b[1] - a[1]);

    const topCode = sortedScores[0][0];
    if (!topCode) {
      throw new AppError(500, "Classifier returned an unrecognized hypothesis");
    }

    const secondConfidence = sortedScores.length > 1 ? sortedScores[1][1] : 0;

    return {
      category: topCode,
      confidence: sortedScores[0][1],
      secondConfidence,
      scores,
    };
  }
}
