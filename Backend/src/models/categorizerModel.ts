import { Schema, model } from "mongoose";
import { SubcategoryCodeEnum } from "../validators/categorizerValidator";

const threadTopicSchema = new Schema(
  {
    thread_id: {
      type: String,
      required: true,
      index: true, // fast retrieval per workspace session
    },

    raw_query: {
      type: String,
      required: true,
      trim: true,
    },

    selected_protocol: {
      type: String,
      enum: SubcategoryCodeEnum.options,
      required: true,
    },

    confidence_score: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },

    // Outcome of the optional Gemini validation step (verified/corrected/
    // failed/skipped). Absent on rows written before this existed.
    validation: {
      type: Schema.Types.Mixed,
      default: null,
    },

    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

// Enforce atomic unique pairing to prevent race-condition duplicates
// within a single thread session.
threadTopicSchema.index({ thread_id: 1, raw_query: 1 }, { unique: true });

export const ThreadTopic = model("ThreadTopic", threadTopicSchema);
