import * as crypto from "crypto";
import { execFileSync, execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

// Load Backend/.env before importing runtime modules that evaluate process.env at load time.
dotenv.config({ path: path.resolve(__dirname, ".env") });

import { HEURISTIC_CONFIG } from "./src/config/heuristic";
import { Category, SUBCATEGORY_LOOKUP } from "./src/types/category";
import { SubcategoryCodeEnum } from "./src/validators/categorizerValidator";

// ============================================================================
// 1. CLIENT-CONFIRMED OVERRIDES FOR THE 28 "REVIEW" QUERIES
// ============================================================================
// Once the client finalizes the 28 debatable rows, update the accepted array(s)
// below (e.g., `[ "1B", "2A", "2E" ]` or replace with the single confirmed code).
// Keeping them here avoids touching benchmark logic or any core pipeline file.
// ============================================================================
export const REVIEW_ACCEPTED_CODES: Record<number, string[]> = {
  // #8 "patagonia" (entity) | primary: 1B | PDF note: "REVIEW, also accept 2A or 2E (clothing brand)"
  8: ["1B"],
  // #15 "greenland" (entity) | primary: 1D | PDF note: "REVIEW, also accept 1B"
  15: ["1D"],
  // #26 "lululemon" (brand-activity) | primary: 2A | PDF note: "REVIEW, also accept 2E"
  26: ["2A"],
  // #32 "salesforce" (brand) | primary: 2D | PDF note: "REVIEW, also accept 2K"
  32: ["2D"],
  // #40 "trader joes" (brand) | primary: 2I | PDF note: "REVIEW, also accept 2D"
  40: ["2I"],
  // #49 "nintendo" (brand) | primary: 2L | PDF note: "REVIEW, also accept 2K or 3E"
  49: ["2L"],
  // #56 "the hobbit" (title) | primary: 3A | PDF note: "REVIEW, also accept 3B"
  56: ["3A"],
  // #80 "tesla stock" (phrase) | primary: 4A | PDF note: "REVIEW, also accept 2C"
  80: ["4A"],
  // #84 "commercial office building" (phrase) | primary: 4B | PDF note: "REVIEW, also accept 1C"
  84: ["4B"],
  // #89 "dogecoin" (entity) | primary: 4D | PDF note: "REVIEW, also accept 13G"
  89: ["4D"],
  // #90 "solana" (entity) | primary: 4D | PDF note: "REVIEW, also accept 13G"
  90: ["4D"],
  // #109 "dry ice" (concept) | primary: 5C | PDF note: "REVIEW, also accept 5E"
  109: ["5C"],
  // #116 "natural gas" (concept) | primary: 5E | PDF note: "REVIEW, also accept 4C"
  116: ["5E"],
  // #120 "red blood cells" (phrase) | primary: 5F | PDF note: "REVIEW, also accept 12A"
  120: ["5F"],
  // #124 "y2k aesthetic" (phrase) | primary: 7A | PDF note: "REVIEW, also accept 7E"
  124: ["7A"],
  // #142 "age of exploration" (phrase) | primary: 7G | PDF note: "REVIEW, also accept 7B"
  142: ["7G"],
  // #160 "postmodernism" (concept) | primary: 8F | PDF note: "REVIEW, also accept 8A"
  160: ["8F"],
  // #169 "pastry chef" (profession) | primary: 9A | PDF note: "REVIEW, also accept 11D"
  169: ["9A"],
  // #198 "super bowl halftime show" (phrase) | primary: 10A | PDF note: "REVIEW, also accept 11A"
  198: ["10A"],
  // #210 "hurricane katrina" (entity) | primary: 10E | PDF note: "REVIEW, also accept 10F"
  210: ["10E"],
  // #219 "marathon training" (activity) | primary: 11A | PDF note: "REVIEW, also accept 11B or 11T"
  219: ["11A"],
  // #229 "yoga retreat" (activity) | primary: 11E | PDF note: "REVIEW, also accept 11T"
  229: ["11E"],
  // #233 "comic book collection" (activity) | primary: 11G | PDF note: "REVIEW, also accept 4F"
  233: ["11G"],
  // #246 "twitch streaming setup" (activity) | primary: 11R | PDF note: "REVIEW, also accept 13H or 2K"
  246: ["11R"],
  // #264 "corporate finance" (field) | primary: 12E | PDF note: "REVIEW, also accept 12L"
  264: ["12E"],
  // #295 "decentralized finance" (concept) | primary: 13G | PDF note: "REVIEW, also accept 4D"
  295: ["13G"],
  // #299 "zapier automation" (brand) | primary: 13I | PDF note: "REVIEW, also accept 2K"
  299: ["13I"],
  // #300 "chatgpt" (brand) | primary: 13C | PDF note: "REVIEW, also accept 2K"
  300: ["13C"],
};

// ============================================================================
// 2. TYPES & CLIENT 300-QUERY DATASET (EMBEDDED VERBATIM FROM CLIENT PDF)
// ============================================================================
export interface RawClientQuerySpec {
  id: number;
  query: string;
  primaryExpected: string;
  shape: string;
  isReview: boolean;
  pdfReviewNote: string;
  pdfSuggestedAlternates: string[];
  isCurrentBranchDuplicate: boolean;
  isSeedDuplicate: boolean;
}

export interface ClientQuerySpec extends RawClientQuerySpec {
  primaryPrimitive: Category;
  acceptedCodes: string[];
}

export const EXPECTED_PRIMITIVE_TOTALS: Record<Category, number> = {
  [Category.PLACE]: 22,
  [Category.BRAND]: 30,
  [Category.MEDIA]: 24,
  [Category.ASSETS]: 22,
  [Category.MATTER]: 22,
  [Category.ERA]: 22,
  [Category.THEORY]: 22,
  [Category.PERSONA]: 30,
  [Category.EVENT]: 22,
  [Category.PURSUIT]: 34,
  [Category.FIELD]: 28,
  [Category.TECHNOLOGY]: 22,
};

export const CANONICAL_PRIMITIVE_ORDER: Category[] = [
  Category.PLACE,
  Category.BRAND,
  Category.MEDIA,
  Category.ASSETS,
  Category.MATTER,
  Category.ERA,
  Category.THEORY,
  Category.PERSONA,
  Category.EVENT,
  Category.PURSUIT,
  Category.FIELD,
  Category.TECHNOLOGY,
];

const RAW_CLIENT_300_QUERIES: RawClientQuerySpec[] = [
  {
    id: 1,
    query: "lisbon",
    primaryExpected: "1A",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 2,
    query: "new orleans",
    primaryExpected: "1A",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 3,
    query: "cape town",
    primaryExpected: "1A",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 4,
    query: "reykjavik",
    primaryExpected: "1A",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 5,
    query: "great barrier reef",
    primaryExpected: "1B",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 6,
    query: "mount kilimanjaro",
    primaryExpected: "1B",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 7,
    query: "victoria falls",
    primaryExpected: "1B",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 8,
    query: "patagonia",
    primaryExpected: "1B",
    shape: "entity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 2A or 2E (clothing brand)",
    pdfSuggestedAlternates: ["2A", "2E"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 9,
    query: "log cabin",
    primaryExpected: "1C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 10,
    query: "rooftop terrace",
    primaryExpected: "1C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 11,
    query: "glass atrium",
    primaryExpected: "1C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 12,
    query: "norway",
    primaryExpected: "1D",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 13,
    query: "south korea",
    primaryExpected: "1D",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 14,
    query: "brazil",
    primaryExpected: "1D",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 15,
    query: "greenland",
    primaryExpected: "1D",
    shape: "entity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 1B",
    pdfSuggestedAlternates: ["1B"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 16,
    query: "milky way",
    primaryExpected: "1E",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 17,
    query: "halley's comet",
    primaryExpected: "1E",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 18,
    query: "black hole",
    primaryExpected: "1E",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 19,
    query: "neptune",
    primaryExpected: "1E",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 20,
    query: "british library",
    primaryExpected: "1F",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 21,
    query: "carnegie hall",
    primaryExpected: "1F",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 22,
    query: "guggenheim museum",
    primaryExpected: "1F",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 23,
    query: "hermes",
    primaryExpected: "2A",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 24,
    query: "tiffany and co",
    primaryExpected: "2A",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 25,
    query: "zara",
    primaryExpected: "2A",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 26,
    query: "lululemon",
    primaryExpected: "2A",
    shape: "brand-activity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 2E",
    pdfSuggestedAlternates: ["2E"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 27,
    query: "ford",
    primaryExpected: "2C",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 28,
    query: "airbus",
    primaryExpected: "2C",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 29,
    query: "harley davidson",
    primaryExpected: "2C",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 30,
    query: "goldman sachs",
    primaryExpected: "2D",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 31,
    query: "unilever",
    primaryExpected: "2D",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 32,
    query: "salesforce",
    primaryExpected: "2D",
    shape: "brand",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 2K",
    pdfSuggestedAlternates: ["2K"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 33,
    query: "puma",
    primaryExpected: "2E",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 34,
    query: "gymshark",
    primaryExpected: "2E",
    shape: "brand-activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 35,
    query: "manchester united",
    primaryExpected: "2E",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 36,
    query: "expedia",
    primaryExpected: "2H",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 37,
    query: "emirates airline",
    primaryExpected: "2H",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 38,
    query: "chipotle",
    primaryExpected: "2I",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 39,
    query: "pepsi",
    primaryExpected: "2I",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 40,
    query: "trader joes",
    primaryExpected: "2I",
    shape: "brand",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 2D",
    pdfSuggestedAlternates: ["2D"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 41,
    query: "hbo",
    primaryExpected: "2J",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 42,
    query: "al jazeera",
    primaryExpected: "2J",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 43,
    query: "nvidia",
    primaryExpected: "2K",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 44,
    query: "instagram",
    primaryExpected: "2K",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 45,
    query: "dropbox",
    primaryExpected: "2K",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 46,
    query: "tiktok",
    primaryExpected: "2K",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 47,
    query: "legoland",
    primaryExpected: "2L",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 48,
    query: "pixar",
    primaryExpected: "2L",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 49,
    query: "nintendo",
    primaryExpected: "2L",
    shape: "brand",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 2K or 3E",
    pdfSuggestedAlternates: ["2K", "3E"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 50,
    query: "fenty beauty",
    primaryExpected: "2M",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 51,
    query: "le creuset",
    primaryExpected: "2N",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 52,
    query: "carters",
    primaryExpected: "2O",
    shape: "brand",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 53,
    query: "pride and prejudice",
    primaryExpected: "3A",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 54,
    query: "the great gatsby",
    primaryExpected: "3A",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 55,
    query: "watchmen graphic novel",
    primaryExpected: "3A",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 56,
    query: "the hobbit",
    primaryExpected: "3A",
    shape: "title",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 3B",
    pdfSuggestedAlternates: ["3B"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 57,
    query: "stranger things",
    primaryExpected: "3B",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 58,
    query: "the godfather",
    primaryExpected: "3B",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 59,
    query: "succession tv series",
    primaryExpected: "3B",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 60,
    query: "spirited away",
    primaryExpected: "3B",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 61,
    query: "better call saul",
    primaryExpected: "3B",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 62,
    query: "nevermind album",
    primaryExpected: "3C",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 63,
    query: "rumours fleetwood mac",
    primaryExpected: "3C",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 64,
    query: "bohemian rhapsody song",
    primaryExpected: "3C",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 65,
    query: "motown records",
    primaryExpected: "3C",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 66,
    query: "elden ring",
    primaryExpected: "3E",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 67,
    query: "grand theft auto",
    primaryExpected: "3E",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 68,
    query: "stardew valley",
    primaryExpected: "3E",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 69,
    query: "super mario",
    primaryExpected: "3E",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 70,
    query: "this american life podcast",
    primaryExpected: "3F",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 71,
    query: "kurzgesagt",
    primaryExpected: "3F",
    shape: "creator",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 72,
    query: "crash course youtube channel",
    primaryExpected: "3F",
    shape: "title",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 73,
    query: "loch ness monster",
    primaryExpected: "3G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 74,
    query: "slender man",
    primaryExpected: "3G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: true,
  },
  {
    id: 75,
    query: "baba yaga",
    primaryExpected: "3G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 76,
    query: "jersey devil",
    primaryExpected: "3G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 77,
    query: "treasury bills",
    primaryExpected: "4A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 78,
    query: "index fund",
    primaryExpected: "4A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 79,
    query: "s and p 500",
    primaryExpected: "4A",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 80,
    query: "tesla stock",
    primaryExpected: "4A",
    shape: "phrase",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 2C",
    pdfSuggestedAlternates: ["2C"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 81,
    query: "rental property",
    primaryExpected: "4B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 82,
    query: "reit",
    primaryExpected: "4B",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 83,
    query: "farmland investment",
    primaryExpected: "4B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 84,
    query: "commercial office building",
    primaryExpected: "4B",
    shape: "phrase",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 1C",
    pdfSuggestedAlternates: ["1C"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 85,
    query: "gold bars",
    primaryExpected: "4C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 86,
    query: "copper futures",
    primaryExpected: "4C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 87,
    query: "crude oil",
    primaryExpected: "4C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 88,
    query: "silver bullion",
    primaryExpected: "4C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 89,
    query: "dogecoin",
    primaryExpected: "4D",
    shape: "entity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 13G",
    pdfSuggestedAlternates: ["13G"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 90,
    query: "solana",
    primaryExpected: "4D",
    shape: "entity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 13G",
    pdfSuggestedAlternates: ["13G"],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 91,
    query: "venture capital fund",
    primaryExpected: "4D",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 92,
    query: "staking rewards",
    primaryExpected: "4D",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 93,
    query: "film royalty rights",
    primaryExpected: "4E",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 94,
    query: "franchise licensing",
    primaryExpected: "4E",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 95,
    query: "software licensing deal",
    primaryExpected: "4E",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 96,
    query: "vintage rolex watch",
    primaryExpected: "4F",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 97,
    query: "banksy artwork",
    primaryExpected: "4F",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 98,
    query: "vintage bordeaux",
    primaryExpected: "4F",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 99,
    query: "obsidian",
    primaryExpected: "5A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 100,
    query: "sandstone",
    primaryExpected: "5A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 101,
    query: "iron ore",
    primaryExpected: "5A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 102,
    query: "bamboo",
    primaryExpected: "5B",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 103,
    query: "beeswax",
    primaryExpected: "5B",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 104,
    query: "silk fibers",
    primaryExpected: "5B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 105,
    query: "cork bark",
    primaryExpected: "5B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 106,
    query: "sulfuric acid",
    primaryExpected: "5C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 107,
    query: "hydrogen peroxide",
    primaryExpected: "5C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 108,
    query: "ethanol",
    primaryExpected: "5C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 109,
    query: "dry ice",
    primaryExpected: "5C",
    shape: "concept",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 5E",
    pdfSuggestedAlternates: ["5E"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 110,
    query: "carbon fiber",
    primaryExpected: "5D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 111,
    query: "stainless steel",
    primaryExpected: "5D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 112,
    query: "tempered glass",
    primaryExpected: "5D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 113,
    query: "silicon carbide",
    primaryExpected: "5D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 114,
    query: "morning fog",
    primaryExpected: "5E",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 115,
    query: "water vapor",
    primaryExpected: "5E",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 116,
    query: "natural gas",
    primaryExpected: "5E",
    shape: "concept",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 4C",
    pdfSuggestedAlternates: ["4C"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 117,
    query: "pollen grains",
    primaryExpected: "5F",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 118,
    query: "neutrino",
    primaryExpected: "5F",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 119,
    query: "proton",
    primaryExpected: "5F",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 120,
    query: "red blood cells",
    primaryExpected: "5F",
    shape: "phrase",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 12A",
    pdfSuggestedAlternates: ["12A"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 121,
    query: "mid century modern",
    primaryExpected: "7A",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 122,
    query: "memphis design",
    primaryExpected: "7A",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 123,
    query: "rococo",
    primaryExpected: "7A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 124,
    query: "y2k aesthetic",
    primaryExpected: "7A",
    shape: "phrase",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 7E",
    pdfSuggestedAlternates: ["7E"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 125,
    query: "ming dynasty",
    primaryExpected: "7B",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 126,
    query: "roman republic",
    primaryExpected: "7B",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 127,
    query: "cold war era",
    primaryExpected: "7B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 128,
    query: "prohibition era",
    primaryExpected: "7B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 129,
    query: "triassic period",
    primaryExpected: "7C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 130,
    query: "last glacial maximum",
    primaryExpected: "7C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 131,
    query: "solarpunk",
    primaryExpected: "7D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 132,
    query: "post apocalyptic",
    primaryExpected: "7D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 133,
    query: "alternate history",
    primaryExpected: "7D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 134,
    query: "cottagecore",
    primaryExpected: "7E",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 135,
    query: "dark academia",
    primaryExpected: "7E",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 136,
    query: "normcore",
    primaryExpected: "7E",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 137,
    query: "college years",
    primaryExpected: "7F",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 138,
    query: "high school nostalgia",
    primaryExpected: "7F",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 139,
    query: "second industrial revolution",
    primaryExpected: "7G",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 140,
    query: "dot com boom",
    primaryExpected: "7G",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 141,
    query: "green revolution",
    primaryExpected: "7G",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 142,
    query: "age of exploration",
    primaryExpected: "7G",
    shape: "phrase",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 7B",
    pdfSuggestedAlternates: ["7B"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 143,
    query: "utilitarianism",
    primaryExpected: "8A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 144,
    query: "libertarianism",
    primaryExpected: "8A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 145,
    query: "social contract theory",
    primaryExpected: "8A",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 146,
    query: "habeas corpus",
    primaryExpected: "8B",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 147,
    query: "double jeopardy",
    primaryExpected: "8B",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 148,
    query: "separation of powers",
    primaryExpected: "8B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 149,
    query: "dewey decimal system",
    primaryExpected: "8C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 150,
    query: "linnaean taxonomy",
    primaryExpected: "8C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 151,
    query: "homesickness",
    primaryExpected: "8D",
    shape: "abstract",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 152,
    query: "agoraphobia",
    primaryExpected: "8D",
    shape: "abstract",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 153,
    query: "dread",
    primaryExpected: "8D",
    shape: "abstract",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 154,
    query: "serenity",
    primaryExpected: "8D",
    shape: "abstract",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 155,
    query: "morse code",
    primaryExpected: "8E",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 156,
    query: "musical notation",
    primaryExpected: "8E",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 157,
    query: "roman numerals",
    primaryExpected: "8E",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 158,
    query: "the sublime",
    primaryExpected: "8F",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 159,
    query: "male gaze",
    primaryExpected: "8F",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 160,
    query: "postmodernism",
    primaryExpected: "8F",
    shape: "concept",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 8A",
    pdfSuggestedAlternates: ["8A"],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 161,
    query: "no cap",
    primaryExpected: "8G",
    shape: "slang",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 162,
    query: "yeet",
    primaryExpected: "8G",
    shape: "slang",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 163,
    query: "touch grass",
    primaryExpected: "8G",
    shape: "slang",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 164,
    query: "break a leg",
    primaryExpected: "8G",
    shape: "slang",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 165,
    query: "electrician",
    primaryExpected: "9A",
    shape: "profession",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 166,
    query: "plumber",
    primaryExpected: "9A",
    shape: "profession",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 167,
    query: "pilot",
    primaryExpected: "9A",
    shape: "profession",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 168,
    query: "paramedic",
    primaryExpected: "9A",
    shape: "profession",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 169,
    query: "pastry chef",
    primaryExpected: "9A",
    shape: "profession",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 11D",
    pdfSuggestedAlternates: ["11D"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 170,
    query: "sherlock holmes",
    primaryExpected: "9B",
    shape: "character",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 171,
    query: "darth vader",
    primaryExpected: "9B",
    shape: "character",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 172,
    query: "hermione granger",
    primaryExpected: "9B",
    shape: "character",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 173,
    query: "art critic",
    primaryExpected: "9C",
    shape: "profession",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 174,
    query: "meryl streep",
    primaryExpected: "9F",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 175,
    query: "stand up comedian",
    primaryExpected: "9F",
    shape: "profession",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 176,
    query: "beyonce",
    primaryExpected: "9G",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 177,
    query: "hans zimmer",
    primaryExpected: "9G",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 178,
    query: "serena williams",
    primaryExpected: "9H",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 179,
    query: "usain bolt",
    primaryExpected: "9H",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 180,
    query: "elon musk",
    primaryExpected: "9I",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 181,
    query: "warren buffett",
    primaryExpected: "9I",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 182,
    query: "angela merkel",
    primaryExpected: "9J",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 183,
    query: "barack obama",
    primaryExpected: "9J",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 184,
    query: "greta thunberg",
    primaryExpected: "9K",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 185,
    query: "malala yousafzai",
    primaryExpected: "9K",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 186,
    query: "marie curie",
    primaryExpected: "9N",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 187,
    query: "richard feynman",
    primaryExpected: "9N",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 188,
    query: "dalai lama",
    primaryExpected: "9O",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 189,
    query: "emma chamberlain",
    primaryExpected: "9P",
    shape: "creator",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 190,
    query: "marques brownlee",
    primaryExpected: "9P",
    shape: "creator",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 191,
    query: "charli damelio",
    primaryExpected: "9P",
    shape: "creator",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 192,
    query: "toni morrison",
    primaryExpected: "9Q",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 193,
    query: "haruki murakami",
    primaryExpected: "9Q",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 194,
    query: "naomi campbell",
    primaryExpected: "9R",
    shape: "person",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 195,
    query: "cirque du soleil show",
    primaryExpected: "10A",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 196,
    query: "art basel",
    primaryExpected: "10A",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 197,
    query: "broadway musical opening",
    primaryExpected: "10A",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 198,
    query: "super bowl halftime show",
    primaryExpected: "10A",
    shape: "phrase",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 11A",
    pdfSuggestedAlternates: ["11A"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 199,
    query: "royal wedding",
    primaryExpected: "10B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 200,
    query: "mardi gras",
    primaryExpected: "10B",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 201,
    query: "bar mitzvah",
    primaryExpected: "10B",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 202,
    query: "new years eve party",
    primaryExpected: "10B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 203,
    query: "hurricane relief effort",
    primaryExpected: "10C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 204,
    query: "search and rescue mission",
    primaryExpected: "10C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 205,
    query: "voter registration campaign",
    primaryExpected: "10C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 206,
    query: "blood donation drive",
    primaryExpected: "10C",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 207,
    query: "san francisco earthquake",
    primaryExpected: "10E",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 208,
    query: "mount vesuvius eruption",
    primaryExpected: "10E",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 209,
    query: "2004 indian ocean tsunami",
    primaryExpected: "10E",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 210,
    query: "hurricane katrina",
    primaryExpected: "10E",
    shape: "entity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 10F",
    pdfSuggestedAlternates: ["10F"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 211,
    query: "chernobyl disaster",
    primaryExpected: "10F",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 212,
    query: "covid 19 pandemic",
    primaryExpected: "10F",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 213,
    query: "deepwater horizon spill",
    primaryExpected: "10F",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 214,
    query: "french revolution",
    primaryExpected: "10G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 215,
    query: "vietnam war",
    primaryExpected: "10G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 216,
    query: "treaty of versailles",
    primaryExpected: "10G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 217,
    query: "triathlon",
    primaryExpected: "11A",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 218,
    query: "pickleball tournament",
    primaryExpected: "11A",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 219,
    query: "marathon training",
    primaryExpected: "11A",
    shape: "activity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 11B or 11T",
    pdfSuggestedAlternates: ["11B", "11T"],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 220,
    query: "trail running",
    primaryExpected: "11B",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 221,
    query: "kayaking",
    primaryExpected: "11B",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 222,
    query: "birdwatching",
    primaryExpected: "11B",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 223,
    query: "leatherworking",
    primaryExpected: "11C",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 224,
    query: "blacksmithing",
    primaryExpected: "11C",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 225,
    query: "sourdough starter",
    primaryExpected: "11D",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 226,
    query: "craft cocktails",
    primaryExpected: "11D",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 227,
    query: "fermenting kimchi",
    primaryExpected: "11D",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 228,
    query: "transcendental meditation",
    primaryExpected: "11E",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 229,
    query: "yoga retreat",
    primaryExpected: "11E",
    shape: "activity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 11T",
    pdfSuggestedAlternates: ["11T"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 230,
    query: "violin lessons",
    primaryExpected: "11F",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 231,
    query: "ballroom dancing",
    primaryExpected: "11F",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 232,
    query: "sneaker collecting",
    primaryExpected: "11G",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 233,
    query: "comic book collection",
    primaryExpected: "11G",
    shape: "activity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 4F",
    pdfSuggestedAlternates: ["4F"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 234,
    query: "bonsai trees",
    primaryExpected: "11H",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 235,
    query: "herbal tea remedies",
    primaryExpected: "11EE",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 236,
    query: "dungeons and dragons",
    primaryExpected: "11I",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 237,
    query: "mahjong",
    primaryExpected: "11I",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 238,
    query: "binge watching",
    primaryExpected: "11J",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 239,
    query: "learning french",
    primaryExpected: "11K",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 240,
    query: "vinyl crate digging",
    primaryExpected: "11L",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 241,
    query: "retro console gaming",
    primaryExpected: "11M",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 242,
    query: "writing a novel",
    primaryExpected: "11N",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 243,
    query: "korean skincare routine",
    primaryExpected: "11O",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 244,
    query: "raising toddlers",
    primaryExpected: "11P",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 245,
    query: "paying off student loans",
    primaryExpected: "11Q",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 246,
    query: "twitch streaming setup",
    primaryExpected: "11R",
    shape: "activity",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 13H or 2K",
    pdfSuggestedAlternates: ["13H", "2K"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 247,
    query: "adopting a rescue cat",
    primaryExpected: "11S",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 248,
    query: "intermittent fasting",
    primaryExpected: "11T",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 249,
    query: "engine swap",
    primaryExpected: "11BB",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 250,
    query: "kitchen remodel",
    primaryExpected: "11CC",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 251,
    query: "astrophysics",
    primaryExpected: "12A",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 252,
    query: "molecular biology",
    primaryExpected: "12A",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 253,
    query: "immunology",
    primaryExpected: "12A",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 254,
    query: "cognitive psychology",
    primaryExpected: "12B",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 255,
    query: "social anthropology",
    primaryExpected: "12B",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 256,
    query: "developmental psychology",
    primaryExpected: "12B",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 257,
    query: "linear algebra",
    primaryExpected: "12C",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 258,
    query: "bayesian statistics",
    primaryExpected: "12C",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 259,
    query: "graph theory",
    primaryExpected: "12C",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 260,
    query: "comparative religion",
    primaryExpected: "12D",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 261,
    query: "medieval literature",
    primaryExpected: "12D",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 262,
    query: "civil engineering",
    primaryExpected: "12E",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 263,
    query: "nursing practice",
    primaryExpected: "12E",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 264,
    query: "corporate finance",
    primaryExpected: "12E",
    shape: "field",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 12L",
    pdfSuggestedAlternates: ["12L"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 265,
    query: "ancient greek history",
    primaryExpected: "12F",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 266,
    query: "world war two history",
    primaryExpected: "12F",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 267,
    query: "byzantine studies",
    primaryExpected: "12F",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 268,
    query: "environmental protection agency",
    primaryExpected: "12G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 269,
    query: "nasa",
    primaryExpected: "12G",
    shape: "entity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 270,
    query: "tax code",
    primaryExpected: "12G",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 271,
    query: "montessori method",
    primaryExpected: "12H",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 272,
    query: "early childhood education",
    primaryExpected: "12H",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 273,
    query: "seismology",
    primaryExpected: "12I",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 274,
    query: "climate modeling",
    primaryExpected: "12I",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 275,
    query: "viticulture",
    primaryExpected: "12J",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 276,
    query: "plant pathology",
    primaryExpected: "12J",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 277,
    query: "investigative journalism",
    primaryExpected: "12K",
    shape: "field",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 278,
    query: "consumer price index",
    primaryExpected: "12L",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 279,
    query: "python programming",
    primaryExpected: "13A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 280,
    query: "unit testing",
    primaryExpected: "13A",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 281,
    query: "noise cancelling headphones",
    primaryExpected: "13B",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 282,
    query: "smartwatch",
    primaryExpected: "13B",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: true,
    isSeedDuplicate: false,
  },
  {
    id: 283,
    query: "reinforcement learning",
    primaryExpected: "13C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 284,
    query: "self driving cars",
    primaryExpected: "13C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 285,
    query: "prompt engineering",
    primaryExpected: "13C",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 286,
    query: "kubernetes",
    primaryExpected: "13D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 287,
    query: "penetration testing",
    primaryExpected: "13D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 288,
    query: "vpn",
    primaryExpected: "13D",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 289,
    query: "robotic arm",
    primaryExpected: "13E",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 290,
    query: "lidar sensor",
    primaryExpected: "13E",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 291,
    query: "progressive web app",
    primaryExpected: "13F",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 292,
    query: "ios app development",
    primaryExpected: "13F",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 293,
    query: "proof of stake",
    primaryExpected: "13G",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 294,
    query: "nft marketplace",
    primaryExpected: "13G",
    shape: "phrase",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 295,
    query: "decentralized finance",
    primaryExpected: "13G",
    shape: "concept",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 4D",
    pdfSuggestedAlternates: ["4D"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 296,
    query: "building a gaming pc",
    primaryExpected: "13H",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 297,
    query: "home server build",
    primaryExpected: "13H",
    shape: "activity",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 298,
    query: "etl pipeline",
    primaryExpected: "13I",
    shape: "concept",
    isReview: false,
    pdfReviewNote: "",
    pdfSuggestedAlternates: [],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 299,
    query: "zapier automation",
    primaryExpected: "13I",
    shape: "brand",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 2K",
    pdfSuggestedAlternates: ["2K"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
  {
    id: 300,
    query: "chatgpt",
    primaryExpected: "13C",
    shape: "brand",
    isReview: true,
    pdfReviewNote: "REVIEW, also accept 2K",
    pdfSuggestedAlternates: ["2K"],
    isCurrentBranchDuplicate: false,
    isSeedDuplicate: false,
  },
];

// ============================================================================
// 3. CLI FLAGS & RUNTIME TYPES
// ============================================================================
interface CliOptions {
  dryRun: boolean;
  runs: number;
  delayMs: number;
  sameShuffle: boolean;
  only272: boolean;
  prewarmGeminiCache: boolean;
  outDir: string;
}

type RouteLabel =
  | "Cache (Exact)"
  | "Cache (Semantic)"
  | "Local AI Bypass (High Confidence)"
  | "Gemini Verified (Local Agreed)"
  | "Gemini Corrected"
  | "Local Fallback (Gemini API Error)"
  | "Runtime Error"
  | string;

interface QueryExecutionRecord {
  runNumber: number;
  executionIndex: number; // 1-based position inside this shuffled run
  id: number;
  query: string;
  shape: string;
  primaryExpected: string;
  primaryPrimitive: Category;
  acceptedCodes: string[];
  isReview: boolean;
  pdfReviewNote: string;
  isCurrentBranchDuplicate: boolean;
  isSeedDuplicate: boolean;
  predictedCode: string | null;
  predictedPrimitive: string | null;
  exactPass: boolean;
  primitivePass: boolean;
  route: RouteLabel;
  source: string | null;
  validationStatus: string | null;
  localProtocol: string | null;
  selectedProtocol: string | null;
  confidenceScore: number | null;
  routingTier: string | null;
  resolutionPath: string | null;
  cacheHit: boolean;
  cacheType: "exact" | "semantic" | null;
  skippedGeminiHighConf: boolean;
  escalatedToGemini: boolean;
  geminiAttempted: boolean;
  geminiApiFailed: boolean;
  serperUsed: boolean;
  usedServices: string[];
  warnings: string[];
  latencyMs: number;
  tokens: {
    normalInput: number;
    cachedInput: number;
    output: number;
    total: number;
  };
  geminiCostUsd: number;
  errorMessage?: string;
  timestamp: string;
}

interface PrimitiveBreakdownRow {
  primitive: Category;
  datasetTotal: number;
  completed: number;
  exactPassed: number;
  exactFailed: number;
  exactAccuracyPct: number;
  rightPrimitivePassed: number;
  rightPrimitiveFailed: number;
  rightPrimitiveAccuracyPct: number;
  cacheHits: number;
  skippedGeminiHighConf: number;
  wrongSkippedGeminiHighConf: number;
  geminiEscalated: number;
  geminiApiErrors: number;
  runtimeErrors: number;
  totalGeminiCostUsd: number;
  avgCostPerQueryUsd: number;
}

interface SubsetMetrics {
  label: string;
  totalCompleted: number;
  exactPassed: number;
  exactFailed: number;
  exactAccuracyPct: number;
  rightPrimitivePassed: number;
  rightPrimitiveAccuracyPct: number;
  wrongSkippedGeminiHighConf: number;
}

interface RunSummary {
  runNumber: number;
  status: "pending" | "running" | "completed" | "interrupted" | "error";
  targetCount: number;
  completedCount: number;
  exactPassed: number;
  exactFailed: number;
  exactAccuracyPct: number;
  rightPrimitivePassed: number;
  rightPrimitiveAccuracyPct: number;
  wrongSkippedGeminiHighConf: number;
  wrongSkippedGeminiHighConfOutOfTotalPct: number;
  wrongSkippedGeminiHighConfOutOfFailuresPct: number;
  wrongSkippedHighConfRightPrimitive: number;
  wrongSkippedHighConfWrongPrimitive: number;
  skippedGeminiHighConfTotal: number;
  escalatedToGeminiCount: number;
  escalationRatePct: number;
  geminiVerifiedCount: number;
  geminiCorrectedCount: number;
  geminiAttemptedInclErrorsCount: number;
  geminiApiErrorsCount: number;
  cacheHitCount: number;
  cacheHitRatePct: number;
  exactCacheHitCount: number;
  semanticCacheHitCount: number;
  runtimeErrorCount: number;
  serperUsedCount: number;
  totalGeminiCostUsd: number;
  costPer1MQueriesUsd: number;
  avgLatencyMs: number;
  totalTokens: {
    normalInput: number;
    cachedInput: number;
    output: number;
    total: number;
  };
  perPrimitive: PrimitiveBreakdownRow[];
  subsets: {
    uncontestedNonReview: SubsetMetrics;
    reviewOnly: SubsetMetrics;
    nonDuplicateCurrentBranch: SubsetMetrics;
    duplicateCurrentBranchOnly: SubsetMetrics;
  };
  failures: QueryExecutionRecord[];
}

interface RunState {
  runNumber: number;
  status: "pending" | "running" | "completed" | "interrupted" | "error";
  startedAt: string;
  finishedAt: string | null;
  cacheClearedBeforeRun: boolean;
  cacheDbSizeBeforeRun: number | null;
  geminiStaticPromptCacheStatus: string;
  cacheClearedAfterRun: boolean;
  cacheDbSizeAfterRun: number | null;
  shuffledOrderIds: number[];
  results: QueryExecutionRecord[];
}

interface PairwiseDriftSummary {
  runA: number;
  runB: number;
  overlapCount: number;
  codeChangedCount: number;
  codeChangedPct: number;
  outcomeChangedCount: number;
  primitiveChangedCount: number;
  routeChangedCount: number;
}

interface MultiRunDiffRow {
  id: number;
  query: string;
  primaryExpected: string;
  primaryPrimitive: Category;
  isReview: boolean;
  perRun: Array<{
    runNumber: number;
    predictedCode: string | null;
    predictedPrimitive: string | null;
    exactPass: boolean;
    primitivePass: boolean;
    route: string;
  }>;
  codeChanged: boolean;
  outcomeChanged: boolean;
  primitiveChanged: boolean;
  routeChanged: boolean;
}

interface ConsistencySummary {
  comparedRuns: number[];
  pairwise: PairwiseDriftSummary[];
  commonOverlapAcrossAllCompared: number;
  queriesWithAnyCodeChange: number;
  queriesWithAnyCodeChangePct: number;
  queriesWithAnyOutcomeChange: number;
  queriesWithAnyPrimitiveChange: number;
  queriesWithAnyRouteChange: number;
  diffRows: MultiRunDiffRow[];
}

interface FreezeFingerprint {
  capturedAt: string;
  gitBranch: string;
  gitCommit: string;
  gitSrcDirtyFiles: string[];
  fileHashes: Record<string, string>;
  runtimeConfig: {
    geminiModel: string;
    geminiCacheEnabled: boolean;
    geminiThinkingLevel: string;
    bypassThreshold: number;
    minDeltaThreshold: number;
  };
  integrityVerifiedBeforeRuns: boolean[];
}

interface BenchmarkState {
  benchmarkName: string;
  startedAt: string;
  updatedAt: string;
  finishedAt: string | null;
  status: "running" | "completed" | "interrupted" | "error";
  stopReason: string | null;
  options: CliOptions;
  freezeFingerprint: FreezeFingerprint;
  runs: RunState[];
}

// ============================================================================
// 4. HELPERS: CLI ARGS, DATASET VALIDATION, FREEZE FINGERPRINT & SHUFFLE
// ============================================================================
function parseCliArgs(argv: string[]): CliOptions {
  let dryRun = false;
  let runs = 3;
  let delayMs = 500;
  let sameShuffle = false;
  let only272 = false;
  let prewarmGeminiCache = true;
  let outDir = path.resolve(__dirname, "reports");

  for (const arg of argv) {
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--same-shuffle") {
      sameShuffle = true;
    } else if (arg === "--only-272") {
      only272 = true;
    } else if (arg === "--no-prewarm-gemini-cache") {
      prewarmGeminiCache = false;
    } else if (arg.startsWith("--runs=")) {
      const val = Number(arg.slice("--runs=".length));
      if (!Number.isInteger(val) || val < 1 || val > 10) {
        throw new Error(`Invalid --runs value: "${arg}". Expected integer 1..10.`);
      }
      runs = val;
    } else if (arg.startsWith("--delay=")) {
      const val = Number(arg.slice("--delay=".length));
      if (!Number.isFinite(val) || val < 0) {
        throw new Error(`Invalid --delay value: "${arg}". Expected non-negative number.`);
      }
      delayMs = val;
    } else if (arg.startsWith("--out-dir=")) {
      const rawDir = arg.slice("--out-dir=".length).trim();
      if (!rawDir) throw new Error("--out-dir cannot be empty");
      outDir = path.isAbsolute(rawDir) ? rawDir : path.resolve(process.cwd(), rawDir);
    } else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI argument: "${arg}". Pass --help to see supported flags.`);
    }
  }

  return {
    dryRun,
    runs,
    delayMs,
    sameShuffle,
    only272,
    prewarmGeminiCache,
    outDir,
  };
}

function printHelp(): void {
  console.log(`
Client 300-Query x 3 Cold-Cache Benchmark Runner
================================================
Usage:
  npx ts-node -T run_300_client_benchmark.ts [options]

Options:
  --dry-run                   Validate all 300 queries, taxonomy codes, primitive counts,
                              REVIEW_ACCEPTED_CODES, freeze hashes & shuffler without
                              connecting to Mongo/Redis or spending API credits.
  --runs=<n>                  Number of independent cold-cache runs (default: 3).
  --delay=<ms>                Delay between queries in milliseconds (default: 500).
  --same-shuffle              Reuse Run 1's shuffled order for subsequent runs
                              (default: fresh Fisher-Yates shuffle per run).
  --only-272                  Exclude the 28 REVIEW rows (preliminary sweep).
  --no-prewarm-gemini-cache   Do not pre-warm static Gemini prompt cache after FLUSHALL.
  --out-dir=<path>            Directory for consolidated reports (default: Backend/reports).
  --help, -h                  Show this help text.
`);
}

function assertValidSubcategoryCode(code: string, contextLabel: string): Category {
  const parsed = SubcategoryCodeEnum.safeParse(code);
  const def = SUBCATEGORY_LOOKUP[code];
  if (!parsed.success || !def) {
    throw new Error(`Invalid subcategory code "${code}" at ${contextLabel}.`);
  }
  const matchedPrim = CANONICAL_PRIMITIVE_ORDER.find((p) => p === def.primitive);
  if (!matchedPrim) {
    throw new Error(`Invalid primitive "${def.primitive}" for subcategory "${code}" at ${contextLabel}.`);
  }
  return matchedPrim;
}

export function buildAndValidateDataset(only272: boolean): ClientQuerySpec[] {
  if (RAW_CLIENT_300_QUERIES.length !== 300) {
    throw new Error(`Expected 300 raw queries, got ${RAW_CLIENT_300_QUERIES.length}.`);
  }

  const seenIds = new Set<number>();
  const seenNormalizedQueries = new Set<string>();
  const primitiveCounts: Record<Category, number> = {
    [Category.PLACE]: 0,
    [Category.BRAND]: 0,
    [Category.MEDIA]: 0,
    [Category.ASSETS]: 0,
    [Category.MATTER]: 0,
    [Category.ERA]: 0,
    [Category.THEORY]: 0,
    [Category.PERSONA]: 0,
    [Category.EVENT]: 0,
    [Category.PURSUIT]: 0,
    [Category.FIELD]: 0,
    [Category.TECHNOLOGY]: 0,
  };

  let reviewCount = 0;
  let dupCurrentCount = 0;
  let dupSeedCount = 0;

  const validatedAll: ClientQuerySpec[] = RAW_CLIENT_300_QUERIES.map((raw, idx) => {
    const expectedId = idx + 1;
    if (raw.id !== expectedId) {
      throw new Error(`Sequential ID mismatch at index ${idx}: expected ${expectedId}, found ${raw.id}.`);
    }
    if (seenIds.has(raw.id)) {
      throw new Error(`Duplicate ID #${raw.id} in embedded dataset.`);
    }
    seenIds.add(raw.id);

    const normQ = raw.query.toLowerCase().trim();
    if (seenNormalizedQueries.has(normQ)) {
      throw new Error(`Internal duplicate query "${raw.query}" at #${raw.id}.`);
    }
    seenNormalizedQueries.add(normQ);

    const primaryPrimitive = assertValidSubcategoryCode(
      raw.primaryExpected,
      `query #${raw.id} ("${raw.query}") primaryExpected`
    );
    primitiveCounts[primaryPrimitive] += 1;

    let acceptedCodes: string[];
    if (raw.isReview) {
      reviewCount += 1;
      const override = REVIEW_ACCEPTED_CODES[raw.id];
      if (!override || override.length === 0) {
        throw new Error(
          `REVIEW_ACCEPTED_CODES[${raw.id}] is missing or empty for REVIEW query "${raw.query}".`
        );
      }
      for (const code of override) {
        assertValidSubcategoryCode(code, `REVIEW_ACCEPTED_CODES[${raw.id}] ("${raw.query}")`);
      }
      acceptedCodes = Array.from(new Set(override));
    } else {
      if (REVIEW_ACCEPTED_CODES[raw.id]) {
        throw new Error(
          `REVIEW_ACCEPTED_CODES has entry for #${raw.id} ("${raw.query}"), which is NOT a REVIEW row.`
        );
      }
      acceptedCodes = [raw.primaryExpected];
    }

    if (raw.isCurrentBranchDuplicate) dupCurrentCount += 1;
    if (raw.isSeedDuplicate) dupSeedCount += 1;

    return {
      ...raw,
      primaryPrimitive,
      acceptedCodes,
    };
  });

  if (reviewCount !== 28) {
    throw new Error(`Expected exactly 28 REVIEW queries, found ${reviewCount}.`);
  }
  for (const reviewIdStr of Object.keys(REVIEW_ACCEPTED_CODES)) {
    const reviewId = Number(reviewIdStr);
    const match = validatedAll.find((q) => q.id === reviewId);
    if (!match || !match.isReview) {
      throw new Error(`Stray REVIEW_ACCEPTED_CODES key: #${reviewId}`);
    }
  }
  for (const prim of CANONICAL_PRIMITIVE_ORDER) {
    if (primitiveCounts[prim] !== EXPECTED_PRIMITIVE_TOTALS[prim]) {
      throw new Error(
        `Primitive count mismatch for ${prim}: expected ${EXPECTED_PRIMITIVE_TOTALS[prim]}, got ${primitiveCounts[prim]}.`
      );
    }
  }
  if (dupCurrentCount !== 35) {
    throw new Error(`Expected 35 current-branch duplicate metadata tags, got ${dupCurrentCount}.`);
  }
  if (dupSeedCount !== 1) {
    throw new Error(`Expected 1 seed duplicate metadata tag, got ${dupSeedCount}.`);
  }

  return only272 ? validatedAll.filter((q) => !q.isReview) : validatedAll;
}

function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const FROZEN_PIPELINE_FILES = [
  "src/types/category.ts",
  "src/config/tieBreakers.ts",
  "src/config/heuristic.ts",
  "src/services/categorizerService.ts",
  "src/services/geminiValidationService.ts",
];

function computeFrozenFileHashes(): Record<string, string> {
  const hashes: Record<string, string> = {};
  for (const rel of FROZEN_PIPELINE_FILES) {
    const fullPath = path.resolve(__dirname, rel);
    const buf = fs.readFileSync(fullPath);
    hashes[rel] = crypto.createHash("sha256").update(buf).digest("hex");
  }
  return hashes;
}

function safeGitCmd(cmd: string): string {
  try {
    return execSync(cmd, { cwd: path.resolve(__dirname, ".."), encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

function captureFreezeFingerprint(runtimeConfig: FreezeFingerprint["runtimeConfig"]): FreezeFingerprint {
  const dirtyRaw = safeGitCmd("git status --porcelain Backend/src");
  const dirtyFiles = dirtyRaw && dirtyRaw !== "unknown"
    ? dirtyRaw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    : [];
  return {
    capturedAt: new Date().toISOString(),
    gitBranch: safeGitCmd("git rev-parse --abbrev-ref HEAD"),
    gitCommit: safeGitCmd("git rev-parse HEAD"),
    gitSrcDirtyFiles: dirtyFiles,
    fileHashes: computeFrozenFileHashes(),
    runtimeConfig,
    integrityVerifiedBeforeRuns: [],
  };
}

function verifyFreezeFingerprintUnchanged(baseline: FreezeFingerprint, runNum: number): boolean {
  const current = computeFrozenFileHashes();
  for (const rel of FROZEN_PIPELINE_FILES) {
    if (current[rel] !== baseline.fileHashes[rel]) {
      throw new Error(
        `FREEZE VIOLATION before Run ${runNum}: "${rel}" changed hash (${baseline.fileHashes[rel]} -> ${current[rel]})!`
      );
    }
  }
  return true;
}

// ============================================================================
// 5. ROUTE CLASSIFICATION, SCORING & REPORT AGGREGATION
// ============================================================================
function pct(num: number, den: number): number {
  if (den <= 0) return 0;
  return (num / den) * 100;
}

function fmtPct(num: number, den: number): string {
  if (den <= 0) return "0.00%";
  return `${((num / den) * 100).toFixed(2)}%`;
}

function fmtUsd(val: number, decimals = 6): string {
  return `$${val.toFixed(decimals)}`;
}

export function classifyPipelineOutcome(res: any): {
  route: RouteLabel;
  cacheHit: boolean;
  cacheType: "exact" | "semantic" | null;
  skippedGeminiHighConf: boolean;
  escalatedToGemini: boolean;
  geminiAttempted: boolean;
  geminiApiFailed: boolean;
} {
  const source: string = res?.source ?? "unknown";
  const validationStatus: string = res?.validation?.status ?? "unknown";
  const warnings: string[] = Array.isArray(res?.warnings) ? res.warnings : [];
  const geminiApiFailed = warnings.some((w) => w.includes("Gemini Layer Failed"));

  if (source === "cache") {
    return {
      route: "Cache (Exact)",
      cacheHit: true,
      cacheType: "exact",
      skippedGeminiHighConf: false,
      escalatedToGemini: false,
      geminiAttempted: false,
      geminiApiFailed: false,
    };
  }
  if (source === "semantic-cache-validated") {
    return {
      route: "Cache (Semantic)",
      cacheHit: true,
      cacheType: "semantic",
      skippedGeminiHighConf: false,
      escalatedToGemini: false,
      geminiAttempted: false,
      geminiApiFailed: false,
    };
  }
  if (source === "pipeline") {
    if (validationStatus === "verified") {
      return {
        route: "Gemini Verified (Local Agreed)",
        cacheHit: false,
        cacheType: null,
        skippedGeminiHighConf: false,
        escalatedToGemini: true,
        geminiAttempted: true,
        geminiApiFailed: false,
      };
    }
    if (validationStatus === "corrected") {
      return {
        route: "Gemini Corrected",
        cacheHit: false,
        cacheType: null,
        skippedGeminiHighConf: false,
        escalatedToGemini: true,
        geminiAttempted: true,
        geminiApiFailed: false,
      };
    }
    if (geminiApiFailed) {
      return {
        route: "Local Fallback (Gemini API Error)",
        cacheHit: false,
        cacheType: null,
        skippedGeminiHighConf: false,
        escalatedToGemini: false,
        geminiAttempted: true,
        geminiApiFailed: true,
      };
    }
    if (validationStatus === "skipped") {
      return {
        route: "Local AI Bypass (High Confidence)",
        cacheHit: false,
        cacheType: null,
        skippedGeminiHighConf: true,
        escalatedToGemini: false,
        geminiAttempted: false,
        geminiApiFailed: false,
      };
    }
    return {
      route: `Pipeline (${validationStatus})`,
      cacheHit: false,
      cacheType: null,
      skippedGeminiHighConf: false,
      escalatedToGemini: false,
      geminiAttempted: false,
      geminiApiFailed: false,
    };
  }

  return {
    route: `Other (${source}/${validationStatus})`,
    cacheHit: false,
    cacheType: null,
    skippedGeminiHighConf: false,
    escalatedToGemini: false,
    geminiAttempted: false,
    geminiApiFailed: false,
  };
}

function summarizeSubset(label: string, records: QueryExecutionRecord[]): SubsetMetrics {
  const n = records.length;
  const exactPassed = records.filter((r) => r.exactPass).length;
  const exactFailed = n - exactPassed;
  const rightPrimitivePassed = records.filter((r) => r.primitivePass).length;
  const wrongSkippedGeminiHighConf = records.filter(
    (r) => !r.exactPass && r.skippedGeminiHighConf
  ).length;

  return {
    label,
    totalCompleted: n,
    exactPassed,
    exactFailed,
    exactAccuracyPct: pct(exactPassed, n),
    rightPrimitivePassed,
    rightPrimitiveAccuracyPct: pct(rightPrimitivePassed, n),
    wrongSkippedGeminiHighConf,
  };
}

export function summarizeRun(run: RunState, only272: boolean): RunSummary {
  const recs = run.results;
  const completedCount = recs.length;
  const targetCount = run.shuffledOrderIds.length || (only272 ? 272 : 300);

  const exactPassed = recs.filter((r) => r.exactPass).length;
  const exactFailed = completedCount - exactPassed;
  const rightPrimitivePassed = recs.filter((r) => r.primitivePass).length;

  const wrongSkippedRows = recs.filter((r) => !r.exactPass && r.skippedGeminiHighConf);
  const wrongSkippedGeminiHighConf = wrongSkippedRows.length;
  const wrongSkippedHighConfRightPrimitive = wrongSkippedRows.filter((r) => r.primitivePass).length;
  const wrongSkippedHighConfWrongPrimitive = wrongSkippedRows.filter((r) => !r.primitivePass).length;

  const skippedGeminiHighConfTotal = recs.filter((r) => r.skippedGeminiHighConf).length;
  const geminiVerifiedCount = recs.filter((r) => r.route === "Gemini Verified (Local Agreed)").length;
  const geminiCorrectedCount = recs.filter((r) => r.route === "Gemini Corrected").length;
  const escalatedToGeminiCount = recs.filter((r) => r.escalatedToGemini).length;
  const geminiApiErrorsCount = recs.filter((r) => r.geminiApiFailed).length;
  const geminiAttemptedInclErrorsCount = recs.filter((r) => r.geminiAttempted).length;

  const exactCacheHitCount = recs.filter((r) => r.cacheType === "exact").length;
  const semanticCacheHitCount = recs.filter((r) => r.cacheType === "semantic").length;
  const cacheHitCount = exactCacheHitCount + semanticCacheHitCount;
  const runtimeErrorCount = recs.filter((r) => r.route === "Runtime Error").length;
  const serperUsedCount = recs.filter((r) => r.serperUsed).length;

  const totalGeminiCostUsd = recs.reduce((acc, r) => acc + r.geminiCostUsd, 0);
  const costPer1MQueriesUsd =
    completedCount > 0 ? (totalGeminiCostUsd / completedCount) * 1_000_000 : 0;
  const avgLatencyMs =
    completedCount > 0 ? recs.reduce((acc, r) => acc + r.latencyMs, 0) / completedCount : 0;

  const totalTokens = recs.reduce(
    (acc, r) => ({
      normalInput: acc.normalInput + r.tokens.normalInput,
      cachedInput: acc.cachedInput + r.tokens.cachedInput,
      output: acc.output + r.tokens.output,
      total: acc.total + r.tokens.total,
    }),
    { normalInput: 0, cachedInput: 0, output: 0, total: 0 }
  );

  // Per-primitive breakdown grouped by query's PDF primaryPrimitive
  const targetByPrim = new Map<Category, number>();
  for (const prim of CANONICAL_PRIMITIVE_ORDER) {
    if (only272) {
      const count272 = RAW_CLIENT_300_QUERIES.filter(
        (q) => !q.isReview && SUBCATEGORY_LOOKUP[q.primaryExpected]?.primitive === prim
      ).length;
      targetByPrim.set(prim, count272);
    } else {
      targetByPrim.set(prim, EXPECTED_PRIMITIVE_TOTALS[prim]);
    }
  }

  const perPrimitive: PrimitiveBreakdownRow[] = CANONICAL_PRIMITIVE_ORDER.map((prim) => {
    const pRecs = recs.filter((r) => r.primaryPrimitive === prim);
    const completed = pRecs.length;
    const pExactPass = pRecs.filter((r) => r.exactPass).length;
    const pExactFail = completed - pExactPass;
    const pPrimPass = pRecs.filter((r) => r.primitivePass).length;
    const pPrimFail = completed - pPrimPass;
    const pCacheHits = pRecs.filter((r) => r.cacheHit).length;
    const pSkipped = pRecs.filter((r) => r.skippedGeminiHighConf).length;
    const pWrongSkipped = pRecs.filter((r) => !r.exactPass && r.skippedGeminiHighConf).length;
    const pEscalated = pRecs.filter((r) => r.escalatedToGemini).length;
    const pApiErr = pRecs.filter((r) => r.geminiApiFailed).length;
    const pRunErr = pRecs.filter((r) => r.route === "Runtime Error").length;
    const pCost = pRecs.reduce((acc, r) => acc + r.geminiCostUsd, 0);

    return {
      primitive: prim,
      datasetTotal: targetByPrim.get(prim) ?? 0,
      completed,
      exactPassed: pExactPass,
      exactFailed: pExactFail,
      exactAccuracyPct: pct(pExactPass, completed),
      rightPrimitivePassed: pPrimPass,
      rightPrimitiveFailed: pPrimFail,
      rightPrimitiveAccuracyPct: pct(pPrimPass, completed),
      cacheHits: pCacheHits,
      skippedGeminiHighConf: pSkipped,
      wrongSkippedGeminiHighConf: pWrongSkipped,
      geminiEscalated: pEscalated,
      geminiApiErrors: pApiErr,
      runtimeErrors: pRunErr,
      totalGeminiCostUsd: pCost,
      avgCostPerQueryUsd: completed > 0 ? pCost / completed : 0,
    };
  });

  const failures = [...recs]
    .filter((r) => !r.exactPass)
    .sort((a, b) => a.id - b.id);

  return {
    runNumber: run.runNumber,
    status: run.status,
    targetCount,
    completedCount,
    exactPassed,
    exactFailed,
    exactAccuracyPct: pct(exactPassed, completedCount),
    rightPrimitivePassed,
    rightPrimitiveAccuracyPct: pct(rightPrimitivePassed, completedCount),
    wrongSkippedGeminiHighConf,
    wrongSkippedGeminiHighConfOutOfTotalPct: pct(wrongSkippedGeminiHighConf, completedCount),
    wrongSkippedGeminiHighConfOutOfFailuresPct: pct(wrongSkippedGeminiHighConf, exactFailed),
    wrongSkippedHighConfRightPrimitive,
    wrongSkippedHighConfWrongPrimitive,
    skippedGeminiHighConfTotal,
    escalatedToGeminiCount,
    escalationRatePct: pct(escalatedToGeminiCount, completedCount),
    geminiVerifiedCount,
    geminiCorrectedCount,
    geminiAttemptedInclErrorsCount,
    geminiApiErrorsCount,
    cacheHitCount,
    cacheHitRatePct: pct(cacheHitCount, completedCount),
    exactCacheHitCount,
    semanticCacheHitCount,
    runtimeErrorCount,
    serperUsedCount,
    totalGeminiCostUsd,
    costPer1MQueriesUsd,
    avgLatencyMs,
    totalTokens,
    perPrimitive,
    subsets: {
      uncontestedNonReview: summarizeSubset(
        "Uncontested (Non-REVIEW)",
        recs.filter((r) => !r.isReview)
      ),
      reviewOnly: summarizeSubset(
        "REVIEW Rows Only",
        recs.filter((r) => r.isReview)
      ),
      nonDuplicateCurrentBranch: summarizeSubset(
        "Clean Slice (Non-Duplicate on Current Branch)",
        recs.filter((r) => !r.isCurrentBranchDuplicate)
      ),
      duplicateCurrentBranchOnly: summarizeSubset(
        "Current-Branch Duplicate Slice",
        recs.filter((r) => r.isCurrentBranchDuplicate)
      ),
    },
    failures,
  };
}

export function analyzeConsistency(runs: RunState[]): ConsistencySummary {
  const startedRuns = runs.filter((r) => r.results.length > 0);
  const runMaps = new Map<number, Map<number, QueryExecutionRecord>>();
  for (const r of startedRuns) {
    const m = new Map<number, QueryExecutionRecord>();
    for (const rec of r.results) {
      m.set(rec.id, rec);
    }
    runMaps.set(r.runNumber, m);
  }

  const runNums = startedRuns.map((r) => r.runNumber);
  const pairwise: PairwiseDriftSummary[] = [];

  for (let i = 0; i < runNums.length; i++) {
    for (let j = i + 1; j < runNums.length; j++) {
      const aNum = runNums[i];
      const bNum = runNums[j];
      const mapA = runMaps.get(aNum)!;
      const mapB = runMaps.get(bNum)!;

      let overlapCount = 0;
      let codeChangedCount = 0;
      let outcomeChangedCount = 0;
      let primitiveChangedCount = 0;
      let routeChangedCount = 0;

      for (const [id, recA] of mapA.entries()) {
        const recB = mapB.get(id);
        if (!recB) continue;
        overlapCount++;
        if (recA.predictedCode !== recB.predictedCode) codeChangedCount++;
        if (recA.exactPass !== recB.exactPass) outcomeChangedCount++;
        if (recA.predictedPrimitive !== recB.predictedPrimitive) primitiveChangedCount++;
        if (recA.route !== recB.route) routeChangedCount++;
      }

      pairwise.push({
        runA: aNum,
        runB: bNum,
        overlapCount,
        codeChangedCount,
        codeChangedPct: pct(codeChangedCount, overlapCount),
        outcomeChangedCount,
        primitiveChangedCount,
        routeChangedCount,
      });
    }
  }

  const diffRows: MultiRunDiffRow[] = [];
  let commonOverlapAcrossAllCompared = 0;
  let queriesWithAnyCodeChange = 0;
  let queriesWithAnyOutcomeChange = 0;
  let queriesWithAnyPrimitiveChange = 0;
  let queriesWithAnyRouteChange = 0;

  if (runNums.length >= 2) {
    // Check every query present in at least 2 started runs
    const allIds = Array.from(
      new Set(startedRuns.flatMap((r) => r.results.map((x) => x.id)))
    ).sort((a, b) => a - b);

    for (const id of allIds) {
      const present = runNums
        .map((rn) => runMaps.get(rn)!.get(id))
        .filter((x): x is QueryExecutionRecord => Boolean(x));
      if (present.length < 2) continue;
      if (present.length === runNums.length) {
        commonOverlapAcrossAllCompared++;
      }

      const codes = new Set(present.map((x) => x.predictedCode ?? "ERR"));
      const outcomes = new Set(present.map((x) => x.exactPass));
      const prims = new Set(present.map((x) => x.predictedPrimitive ?? "ERR"));
      const routes = new Set(present.map((x) => x.route));

      const codeChanged = codes.size > 1;
      const outcomeChanged = outcomes.size > 1;
      const primitiveChanged = prims.size > 1;
      const routeChanged = routes.size > 1;

      if (codeChanged) queriesWithAnyCodeChange++;
      if (outcomeChanged) queriesWithAnyOutcomeChange++;
      if (primitiveChanged) queriesWithAnyPrimitiveChange++;
      if (routeChanged) queriesWithAnyRouteChange++;

      if (codeChanged || outcomeChanged || routeChanged) {
        diffRows.push({
          id,
          query: present[0].query,
          primaryExpected: present[0].primaryExpected,
          primaryPrimitive: present[0].primaryPrimitive,
          isReview: present[0].isReview,
          perRun: present.map((x) => ({
            runNumber: x.runNumber,
            predictedCode: x.predictedCode,
            predictedPrimitive: x.predictedPrimitive,
            exactPass: x.exactPass,
            primitivePass: x.primitivePass,
            route: x.route,
          })),
          codeChanged,
          outcomeChanged,
          primitiveChanged,
          routeChanged,
        });
      }
    }
  }

  return {
    comparedRuns: runNums,
    pairwise,
    commonOverlapAcrossAllCompared,
    queriesWithAnyCodeChange,
    queriesWithAnyCodeChangePct: pct(queriesWithAnyCodeChange, commonOverlapAcrossAllCompared),
    queriesWithAnyOutcomeChange,
    queriesWithAnyPrimitiveChange,
    queriesWithAnyRouteChange,
    diffRows,
  };
}

// ============================================================================
// 6. MARKDOWN CONSOLIDATED REPORT GENERATOR
// ============================================================================
export function renderMarkdownReport(
  state: BenchmarkState,
  summaries: RunSummary[],
  consistency: ConsistencySummary
): string {
  const lines: string[] = [];
  const totalCompletedAcrossRuns = summaries.reduce((a, s) => a + s.completedCount, 0);
  const totalTargetAcrossRuns = state.runs.reduce((a, r) => a + (r.shuffledOrderIds.length || (state.options.only272 ? 272 : 300)), 0);
  const isPartial =
    state.status !== "completed" ||
    summaries.some((s) => s.completedCount < s.targetCount) ||
    summaries.length < state.options.runs;

  // Pick Run 1 (or the run with the most completed queries if Run 1 somehow had 0) as Primary Reference Run
  const primarySummary =
    summaries.find((s) => s.completedCount > 0) ??
    summaries[0];

  lines.push("# Consolidated Client Benchmark Report (300 Queries × 3 Cold-Cache Runs)");
  lines.push("");
  if (isPartial) {
    lines.push(
      `> **[PARTIAL / EARLY-STOP SNAPSHOT]** Status: \`${state.status}\` (${
        state.stopReason ?? "in progress"
      }) — **${totalCompletedAcrossRuns} / ${totalTargetAcrossRuns}** total query evaluations completed so far.`
    );
    lines.push("");
  }

  lines.push("## 1. Execution & Freeze Audit");
  lines.push("");
  lines.push(`- **Status:** \`${state.status}\`${state.stopReason ? ` (${state.stopReason})` : ""}`);
  lines.push(`- **Started / Updated / Finished:** \`${state.startedAt}\` / \`${state.updatedAt}\` / \`${state.finishedAt ?? "in-progress"}\``);
  lines.push(`- **Git Branch & Commit:** \`${state.freezeFingerprint.gitBranch}\` @ \`${state.freezeFingerprint.gitCommit}\``);
  lines.push(
    `- **Core \`Backend/src\` Clean Check:** ${
      state.freezeFingerprint.gitSrcDirtyFiles.length === 0
        ? "Clean (no uncommitted edits to Backend/src)"
        : `${state.freezeFingerprint.gitSrcDirtyFiles.length} modified file(s): ${state.freezeFingerprint.gitSrcDirtyFiles.join(", ")}`
    }`
  );
  lines.push(
    `- **Dataset Scope:** ${state.options.only272 ? "272 non-REVIEW queries (--only-272)" : "All 300 PDF queries retained (272 uncontested + 28 REVIEW; 35 current-branch duplicate-tagged rows kept per TL)"}`
  );
  lines.push(
    `- **Frozen Runtime Config:** Model=\`${state.freezeFingerprint.runtimeConfig.geminiModel}\`, GeminiContextCache=\`${state.freezeFingerprint.runtimeConfig.geminiCacheEnabled}\`, ThinkingLevel=\`${state.freezeFingerprint.runtimeConfig.geminiThinkingLevel}\`, BypassThreshold=\`${state.freezeFingerprint.runtimeConfig.bypassThreshold}\``
  );
  lines.push("");
  lines.push("**Cache Reset & Order Log Per Run:**");
  lines.push("");
  lines.push("| Run | Status | Completed | Pre-Run FLUSHALL (dbSize) | Post-Run FLUSHALL (dbSize) | Static Prompt Cache | Shuffle Preview (First 5 IDs) |");
  lines.push("|---|---|---:|---|---|---|----|");
  for (const r of state.runs) {
    const pre = r.cacheClearedBeforeRun ? `Yes (dbSize=${r.cacheDbSizeBeforeRun ?? "?"})` : "No";
    const post = r.cacheClearedAfterRun ? `Yes (dbSize=${r.cacheDbSizeAfterRun ?? "?"})` : "Pending";
    const target = r.shuffledOrderIds.length || (state.options.only272 ? 272 : 300);
    const preview = r.shuffledOrderIds.slice(0, 5).join(", ");
    lines.push(
      `| Run ${r.runNumber} | ${r.status} | ${r.results.length} / ${target} | ${pre} | ${post} | ${r.geminiStaticPromptCacheStatus} | \`[${preview}, ...]\` |`
    );
  }
  lines.push("");

  // Section 2: Headline Summary across runs + Primary Reference Run
  lines.push("## 2. Client Required Metrics — Top-Line Summary");
  lines.push("");
  lines.push("| Metric | " + summaries.map((s) => `Run ${s.runNumber} (${s.completedCount}/${s.targetCount})`).join(" | ") + " |");
  lines.push("|---|" + summaries.map(() => "---:").join("|") + "|");
  lines.push(
    "| **Exact Subcategory Accuracy** | " +
      summaries.map((s) => `${s.exactPassed} / ${s.completedCount} (**${fmtPct(s.exactPassed, s.completedCount)}**)`) .join(" | ") +
      " |"
  );
  lines.push(
    "| **Right Primitive Accuracy** | " +
      summaries.map((s) => `${s.rightPrimitivePassed} / ${s.completedCount} (**${fmtPct(s.rightPrimitivePassed, s.completedCount)}**)`) .join(" | ") +
      " |"
  );
  lines.push(
    "| **Wrong Answers Skipping Gemini at High Conf (of Total)** | " +
      summaries
        .map(
          (s) =>
            `${s.wrongSkippedGeminiHighConf} / ${s.completedCount} (${fmtPct(
              s.wrongSkippedGeminiHighConf,
              s.completedCount
            )})`
        )
        .join(" | ") +
      " |"
  );
  lines.push(
    "| Wrong High-Conf Skips (of Failures) | " +
      summaries
        .map(
          (s) =>
            `${s.wrongSkippedGeminiHighConf} / ${s.exactFailed} (${fmtPct(
              s.wrongSkippedGeminiHighConf,
              s.exactFailed
            )})`
        )
        .join(" | ") +
      " |"
  );
  lines.push(
    "| Wrong High-Conf Skips (Right Prim / Wrong Prim) | " +
      summaries
        .map((s) => `${s.wrongSkippedHighConfRightPrimitive} right / ${s.wrongSkippedHighConfWrongPrimitive} wrong`)
        .join(" | ") +
      " |"
  );
  lines.push(
    "| **Escalation Rate (Gemini Verified + Corrected)** | " +
      summaries
        .map(
          (s) =>
            `${s.escalatedToGeminiCount} / ${s.completedCount} (**${fmtPct(
              s.escalatedToGeminiCount,
              s.completedCount
            )}**)`
        )
        .join(" | ") +
      " |"
  );
  lines.push(
    "| Gemini Verified / Corrected / API Error | " +
      summaries
        .map((s) => `${s.geminiVerifiedCount} / ${s.geminiCorrectedCount} / ${s.geminiApiErrorsCount}`)
        .join(" | ") +
      " |"
  );
  lines.push(
    "| **Cache Hit Rate (Exact + Semantic)** | " +
      summaries
        .map(
          (s) =>
            `${s.cacheHitCount} / ${s.completedCount} (**${fmtPct(
              s.cacheHitCount,
              s.completedCount
            )}**; ${s.exactCacheHitCount} exact, ${s.semanticCacheHitCount} sem)`
        )
        .join(" | ") +
      " |"
  );
  lines.push(
    "| **Gemini Run Cost (Actual)** | " +
      summaries.map((s) => fmtUsd(s.totalGeminiCostUsd, 6)).join(" | ") +
      " |"
  );
  lines.push(
    "| **Cost per 1M Queries (Extrapolated from Same Run)** | " +
      summaries.map((s) => `**${fmtUsd(s.costPer1MQueriesUsd, 2)}**`).join(" | ") +
      " |"
  );
  lines.push(
    "| Tokens (Normal In / Cached In / Out / Total) | " +
      summaries
        .map(
          (s) =>
            `${s.totalTokens.normalInput.toLocaleString()} / ${s.totalTokens.cachedInput.toLocaleString()} / ${s.totalTokens.output.toLocaleString()} / ${s.totalTokens.total.toLocaleString()}`
        )
        .join(" | ") +
      " |"
  );
  lines.push(
    "| Serper Search Fallbacks Used | " +
      summaries.map((s) => `${s.serperUsedCount}`).join(" | ") +
      " |"
  );
  lines.push(
    "| Runtime Exceptions | " +
      summaries.map((s) => `${s.runtimeErrorCount}`).join(" | ") +
      " |"
  );
  lines.push("");

  // Section 3: 3-Run Consistency / Drift Analysis
  lines.push("## 3. Multi-Run Consistency & Result Changes Between Runs");
  lines.push("");
  if (consistency.comparedRuns.length < 2) {
    lines.push("_At least 2 started runs with completed queries are required to compute cross-run drift._");
    lines.push("");
  } else {
    lines.push(
      `- **Queries Completed Across All Compared Runs (Runs ${consistency.comparedRuns.join(", ")}):** ${consistency.commonOverlapAcrossAllCompared}`
    );
    lines.push(
      `- **Queries Whose Predicted Code Changed Between Runs:** **${consistency.queriesWithAnyCodeChange} / ${consistency.commonOverlapAcrossAllCompared}** (${fmtPct(
        consistency.queriesWithAnyCodeChange,
        consistency.commonOverlapAcrossAllCompared
      )})`
    );
    lines.push(
      `- **Queries Whose Pass/Fail Outcome Flipped:** ${consistency.queriesWithAnyOutcomeChange} / ${consistency.commonOverlapAcrossAllCompared}`
    );
    lines.push(
      `- **Queries Whose Primitive Changed:** ${consistency.queriesWithAnyPrimitiveChange} / ${consistency.commonOverlapAcrossAllCompared}`
    );
    lines.push(
      `- **Queries Whose Route Changed:** ${consistency.queriesWithAnyRouteChange} / ${consistency.commonOverlapAcrossAllCompared}`
    );
    lines.push("");
    lines.push("| Pair | Overlap | Code Changes | Pass/Fail Flips | Primitive Changes | Route Changes |");
    lines.push("|---|---:|---:|---:|---:|---:|");
    for (const p of consistency.pairwise) {
      lines.push(
        `| Run ${p.runA} vs Run ${p.runB} | ${p.overlapCount} | ${p.codeChangedCount} (${p.codeChangedPct.toFixed(2)}%) | ${p.outcomeChangedCount} | ${p.primitiveChangedCount} | ${p.routeChangedCount} |`
      );
    }
    lines.push("");
    const codeDiffRows = consistency.diffRows.filter((d) => d.codeChanged || d.outcomeChanged);
    if (codeDiffRows.length === 0) {
      lines.push("_Zero predicted subcategory code changes observed across runs._");
      lines.push("");
    } else {
      lines.push("### Queries Whose Predicted Code or Outcome Changed Across Runs");
      lines.push("");
      lines.push(
        "| # | Query | Expected | " +
          consistency.comparedRuns.map((rn) => `Run ${rn} (Code / Pass / Route)`).join(" | ") +
          " |"
      );
      lines.push("|---:|---|---|" + consistency.comparedRuns.map(() => "---").join("|") + "|");
      for (const d of codeDiffRows) {
        const perRunCells = consistency.comparedRuns.map((rn) => {
          const entry = d.perRun.find((p) => p.runNumber === rn);
          if (!entry) return "_not reached_";
          const passBadge = entry.exactPass ? "PASS" : entry.primitivePass ? "FAIL(PrimOK)" : "FAIL";
          return `\`${entry.predictedCode ?? "ERR"}\` (${passBadge}; ${entry.route})`;
        });
        lines.push(
          `| ${d.id} | ${d.query}${d.isReview ? " *(REVIEW)*" : ""} | \`${d.primaryExpected}\` | ${perRunCells.join(" | ")} |`
        );
      }
      lines.push("");
    }
  }

  // Section 4: Per-Primitive Tables (for every started run, starting with Reference Run)
  lines.push("## 4. Per-Primitive Breakdown");
  lines.push("");
  for (const s of summaries) {
    if (s.completedCount === 0 && s.runNumber > 1) continue;
    lines.push(
      `### Run ${s.runNumber} (${s.completedCount} / ${s.targetCount} Completed${
        s.runNumber === primarySummary?.runNumber ? " — Primary Reference Run" : ""
      })`
    );
    lines.push("");
    lines.push(
      "| Primitive | Target | Completed | Passed | Failed | Exact Acc % | Right-Prim Pass | Right-Prim Acc % | Cache Hits | High-Conf Bypass (Wrong) | Gemini Escalated | Avg Cost ($/q) |"
    );
    lines.push("|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
    for (const row of s.perPrimitive) {
      lines.push(
        `| ${row.primitive} | ${row.datasetTotal} | ${row.completed} | ${row.exactPassed} | ${row.exactFailed} | ${fmtPct(
          row.exactPassed,
          row.completed
        )} | ${row.rightPrimitivePassed} | ${fmtPct(
          row.rightPrimitivePassed,
          row.completed
        )} | ${row.cacheHits} | ${row.skippedGeminiHighConf} (${row.wrongSkippedGeminiHighConf}) | ${row.geminiEscalated} | ${fmtUsd(
          row.avgCostPerQueryUsd,
          6
        )} |`
      );
    }
    const targetSum = s.perPrimitive.reduce((a, r) => a + r.datasetTotal, 0);
    lines.push(
      `| **TOTAL** | **${targetSum}** | **${s.completedCount}** | **${s.exactPassed}** | **${s.exactFailed}** | **${fmtPct(
        s.exactPassed,
        s.completedCount
      )}** | **${s.rightPrimitivePassed}** | **${fmtPct(
        s.rightPrimitivePassed,
        s.completedCount
      )}** | **${s.cacheHitCount}** | **${s.skippedGeminiHighConfTotal} (${s.wrongSkippedGeminiHighConf})** | **${s.escalatedToGeminiCount}** | **${fmtUsd(
        s.completedCount > 0 ? s.totalGeminiCostUsd / s.completedCount : 0,
        6
      )}** |`
    );
    lines.push("");
  }

  // Section 5: Subset Appendix (Clean vs Duplicate, Uncontested vs REVIEW)
  lines.push("## 5. Appendix: Subset Breakdown (272 Uncontested / 28 REVIEW / 265 Non-Duplicate)");
  lines.push("");
  if (primarySummary) {
    lines.push(`_(Shown for Reference Run ${primarySummary.runNumber}; computed from the same run data without altering headline 300-query totals.)_`);
    lines.push("");
    const subsets = [
      primarySummary.subsets.uncontestedNonReview,
      primarySummary.subsets.reviewOnly,
      primarySummary.subsets.nonDuplicateCurrentBranch,
      primarySummary.subsets.duplicateCurrentBranchOnly,
    ];
    lines.push("| Subset | Completed | Exact Passed | Exact Failed | Exact Acc % | Right-Prim Pass | Right-Prim Acc % | Wrong High-Conf Skips |");
    lines.push("|---|---:|---:|---:|---:|---:|---:|---:|");
    for (const sub of subsets) {
      lines.push(
        `| ${sub.label} | ${sub.totalCompleted} | ${sub.exactPassed} | ${sub.exactFailed} | ${fmtPct(
          sub.exactPassed,
          sub.totalCompleted
        )} | ${sub.rightPrimitivePassed} | ${fmtPct(
          sub.rightPrimitivePassed,
          sub.totalCompleted
        )} | ${sub.wrongSkippedGeminiHighConf} |`
      );
    }
    lines.push("");
  }

  // Section 6: Full List of Failures with Route (per run)
  lines.push("## 6. Full List of Failures With Route");
  lines.push("");
  for (const s of summaries) {
    if (s.completedCount === 0) continue;
    lines.push(
      `### Run ${s.runNumber} Failures (${s.failures.length} failed out of ${s.completedCount} completed)`
    );
    lines.push("");
    if (s.failures.length === 0) {
      lines.push("_Zero failures recorded in this run._");
      lines.push("");
      continue;
    }
    lines.push(
      "| # | Query | Primitive | Accepted Code(s) | Predicted | Right Prim? | Route | Conf | Local Proto | Notes |"
    );
    lines.push("|---:|---|---|---|---|---|---|---:|---|---|");
    for (const f of s.failures) {
      const notes: string[] = [];
      if (f.isReview) notes.push("REVIEW");
      if (f.isCurrentBranchDuplicate) notes.push("CurDup");
      if (f.geminiApiFailed) notes.push("GeminiError");
      if (f.errorMessage) notes.push(`Err: ${f.errorMessage.slice(0, 60)}`);
      const confStr = f.confidenceScore !== null ? f.confidenceScore.toFixed(3) : "-";
      lines.push(
        `| ${f.id} | ${f.query} | ${f.primaryPrimitive} | \`${f.acceptedCodes.join(",")}\` | \`${
          f.predictedCode ?? "ERR"
        }\` (${f.predictedPrimitive ?? "ERR"}) | ${f.primitivePass ? "Yes" : "No"} | ${f.route} | ${confStr} | ${
          f.localProtocol ?? "-"
        } | ${notes.join("; ") || "-"} |`
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}

function buildConsolidatedPayload(state: BenchmarkState) {
  const summaries = state.runs.map((r) => summarizeRun(r, state.options.only272));
  const consistency = analyzeConsistency(state.runs);
  const markdown = renderMarkdownReport(state, summaries, consistency);
  return { summaries, consistency, markdown };
}

function writeFileSyncSafe(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

export function generateFormattedReportsSync(
  jsonPath: string,
  outDir: string,
  archiveDir: string | null
): { htmlPath: string | null; docxPath: string | null; pdfPath: string | null } {
  const scriptPath = path.resolve(__dirname, "generate_client_300_report.py");
  if (!fs.existsSync(scriptPath) || !fs.existsSync(jsonPath)) {
    return { htmlPath: null, docxPath: null, pdfPath: null };
  }

  for (const pyBin of ["python", "py"]) {
    try {
      execFileSync(pyBin, [scriptPath, "--input", jsonPath, "--out-dir", outDir], {
        stdio: "pipe",
        timeout: 30000,
      });
      const htmlCand = path.join(outDir, "client_300_consolidated_report.html");
      const docxCand = path.join(outDir, "client_300_consolidated_report.docx");
      const pdfCand = path.join(outDir, "client_300_consolidated_report.pdf");

      const htmlPath = fs.existsSync(htmlCand) ? htmlCand : null;
      const docxPath = fs.existsSync(docxCand) ? docxCand : null;
      const pdfPath = fs.existsSync(pdfCand) ? pdfCand : null;

      if (archiveDir) {
        fs.mkdirSync(archiveDir, { recursive: true });
        for (const p of [htmlPath, docxPath, pdfPath]) {
          if (p) {
            fs.copyFileSync(p, path.join(archiveDir, path.basename(p)));
          }
        }
      }
      return { htmlPath, docxPath, pdfPath };
    } catch {
      // try next python launcher
    }
  }
  return { htmlPath: null, docxPath: null, pdfPath: null };
}

export function persistReportsSync(
  state: BenchmarkState,
  archiveDir: string | null,
  statusOverride?: BenchmarkState["status"],
  stopReasonOverride?: string,
  generateVisualReports: boolean = false
): {
  mdPath: string;
  jsonPath: string;
  archiveMdPath: string | null;
  htmlPath: string | null;
  docxPath: string | null;
  pdfPath: string | null;
} {
  state.updatedAt = new Date().toISOString();
  if (statusOverride) state.status = statusOverride;
  if (stopReasonOverride) state.stopReason = stopReasonOverride;
  if (statusOverride && statusOverride !== "running" && !state.finishedAt) {
    state.finishedAt = state.updatedAt;
  }

  const { summaries, consistency, markdown } = buildConsolidatedPayload(state);
  const fullJsonPayload = {
    meta: {
      benchmarkName: state.benchmarkName,
      startedAt: state.startedAt,
      updatedAt: state.updatedAt,
      finishedAt: state.finishedAt,
      status: state.status,
      stopReason: state.stopReason,
      options: state.options,
      freezeFingerprint: state.freezeFingerprint,
    },
    summaries,
    consistency,
    runs: state.runs,
  };

  const outDir = state.options.outDir;
  const mdPath = path.join(outDir, "client_300_consolidated_report.md");
  const jsonPath = path.join(outDir, "client_300_consolidated_report.json");

  writeFileSyncSafe(mdPath, markdown);
  writeFileSyncSafe(jsonPath, JSON.stringify(fullJsonPayload, null, 2));

  for (const run of state.runs) {
    if (run.results.length > 0 || run.status !== "pending") {
      const runJsonPath = path.join(outDir, `run_${run.runNumber}.json`);
      const runSummary = summaries.find((s) => s.runNumber === run.runNumber);
      writeFileSyncSafe(
        runJsonPath,
        JSON.stringify({ run, summary: runSummary ?? null }, null, 2)
      );
    }
  }

  let archiveMdPath: string | null = null;
  if (archiveDir) {
    archiveMdPath = path.join(archiveDir, "client_300_consolidated_report.md");
    writeFileSyncSafe(archiveMdPath, markdown);
    writeFileSyncSafe(
      path.join(archiveDir, "client_300_consolidated_report.json"),
      JSON.stringify(fullJsonPayload, null, 2)
    );
  }

  let visual = { htmlPath: null as string | null, docxPath: null as string | null, pdfPath: null as string | null };
  if (generateVisualReports) {
    visual = generateFormattedReportsSync(jsonPath, outDir, archiveDir);
  }

  return { mdPath, jsonPath, archiveMdPath, ...visual };
}

function printConsoleConsolidatedSummary(
  state: BenchmarkState,
  paths: {
    mdPath: string;
    jsonPath: string;
    htmlPath?: string | null;
    docxPath?: string | null;
    pdfPath?: string | null;
  }
): void {
  const { summaries, consistency } = buildConsolidatedPayload(state);
  console.log("\n==========================================================================");
  console.log(`CONSOLIDATED CLIENT REPORT [${state.status.toUpperCase()}]`);
  if (state.stopReason) {
    console.log(`Stop Reason: ${state.stopReason}`);
  }
  console.log("==========================================================================");

  for (const s of summaries) {
    if (s.completedCount === 0 && s.runNumber > 1 && state.status !== "completed") continue;
    console.log(`\n--- Run ${s.runNumber} (${s.status} | ${s.completedCount}/${s.targetCount} completed) ---`);
    console.log(`  Exact Subcategory Accuracy : ${s.exactPassed}/${s.completedCount} (${fmtPct(s.exactPassed, s.completedCount)})`);
    console.log(`  Right Primitive Accuracy   : ${s.rightPrimitivePassed}/${s.completedCount} (${fmtPct(s.rightPrimitivePassed, s.completedCount)})`);
    console.log(
      `  Wrong High-Conf Gemini Skip: ${s.wrongSkippedGeminiHighConf}/${s.completedCount} (${fmtPct(
        s.wrongSkippedGeminiHighConf,
        s.completedCount
      )} of total | ${fmtPct(s.wrongSkippedGeminiHighConf, s.exactFailed)} of failures; ${s.wrongSkippedHighConfRightPrimitive} right prim / ${s.wrongSkippedHighConfWrongPrimitive} wrong prim)`
    );
    console.log(
      `  Escalation Rate            : ${s.escalatedToGeminiCount}/${s.completedCount} (${fmtPct(
        s.escalatedToGeminiCount,
        s.completedCount
      )}) [Verified: ${s.geminiVerifiedCount}, Corrected: ${s.geminiCorrectedCount}, API Err: ${s.geminiApiErrorsCount}]`
    );
    console.log(
      `  Cache Hit Rate             : ${s.cacheHitCount}/${s.completedCount} (${fmtPct(
        s.cacheHitCount,
        s.completedCount
      )}) [Exact: ${s.exactCacheHitCount}, Semantic: ${s.semanticCacheHitCount}]`
    );
    console.log(
      `  Gemini Cost                : ${fmtUsd(s.totalGeminiCostUsd, 6)} actual | ${fmtUsd(s.costPer1MQueriesUsd, 2)} per 1M queries`
    );
  }

  if (consistency.comparedRuns.length >= 2) {
    console.log("\n--- Cross-Run Consistency / Drift ---");
    console.log(
      `  Overlap Across Runs ${consistency.comparedRuns.join(",")}: ${consistency.commonOverlapAcrossAllCompared} queries | Code changed: ${consistency.queriesWithAnyCodeChange} (${fmtPct(
        consistency.queriesWithAnyCodeChange,
        consistency.commonOverlapAcrossAllCompared
      )}) | Pass/Fail flipped: ${consistency.queriesWithAnyOutcomeChange}`
    );
    for (const p of consistency.pairwise) {
      console.log(
        `  Run ${p.runA} vs Run ${p.runB}: overlap=${p.overlapCount}, codeChanged=${p.codeChangedCount} (${p.codeChangedPct.toFixed(
          2
        )}%), flips=${p.outcomeChangedCount}`
      );
    }
  }

  console.log("\nSaved Consolidated Reports:");
  if (paths.pdfPath) console.log(`  PDF      : ${paths.pdfPath}`);
  if (paths.docxPath) console.log(`  Word     : ${paths.docxPath}`);
  if (paths.htmlPath) console.log(`  HTML     : ${paths.htmlPath}`);
  console.log(`  Markdown : ${paths.mdPath}`);
  console.log(`  JSON     : ${paths.jsonPath}`);
  console.log("==========================================================================\n");
}

// ============================================================================
// 7. MAIN EXECUTION WITH COLD-CACHE RESET PER RUN & INTERRUPT-SAFE REPORTING
// ============================================================================
async function main(): Promise<void> {
  const options = parseCliArgs(process.argv.slice(2));
  const dataset = buildAndValidateDataset(options.only272);

  console.log("==========================================================================");
  console.log("CLIENT 300-QUERY BENCHMARK RUNNER (Branch: tiebreaker-updates-09-09)");
  console.log("==========================================================================");
  console.log(`Dataset validated : 300 PDF rows verified, 28 REVIEW rows verified, 12 primitive totals verified.`);
  console.log(`Active scope      : ${dataset.length} queries (${options.only272 ? "excluding 28 REVIEW" : "all 300 including 28 REVIEW + 35 dup tags"})`);
  console.log(`Runs configured   : ${options.runs} | Delay: ${options.delayMs}ms | Shuffle: ${options.sameShuffle ? "same shuffle across runs" : "fresh Fisher-Yates per run"}`);

  if (options.dryRun) {
    const freezeCheck = captureFreezeFingerprint({
      geminiModel: process.env.GEMINI_MODEL ?? "gemini-3.1-flash",
      geminiCacheEnabled: process.env.GEMINI_CACHE_ENABLED === "true",
      geminiThinkingLevel: process.env.GEMINI_THINKING_LEVEL ?? "default",
      bypassThreshold: HEURISTIC_CONFIG.BYPASS_THRESHOLD,
      minDeltaThreshold: HEURISTIC_CONFIG.MIN_DELTA_THRESHOLD,
    });
    console.log("\n[DRY-RUN] Git Branch / Commit:", `${freezeCheck.gitBranch} @ ${freezeCheck.gitCommit}`);
    console.log("[DRY-RUN] Frozen Pipeline File SHA-256 Checksums:");
    for (const [f, h] of Object.entries(freezeCheck.fileHashes)) {
      console.log(`  - ${f}: ${h}`);
    }
    for (let r = 1; r <= options.runs; r++) {
      const shuf = fisherYatesShuffle(dataset);
      console.log(
        `[DRY-RUN] Run ${r} shuffle test (${shuf.length} items): first 8 IDs = [${shuf
          .slice(0, 8)
          .map((x) => x.id)
          .join(", ")}]`
      );
    }
    console.log("\n[DRY-RUN PASSED] Zero DB/Redis/API calls made. Ready for live execution.");
    return;
  }

  // Dynamically import runtime services only for live runs (after dotenv.config)
  const { env } = await import("./src/config/env");
  const { connectDatabase } = await import("./src/config/database");
  const { connectRedis, redisClient } = await import("./src/config/redis");
  const { embeddingService } = await import("./src/services/embeddingService");
  const { CategorizerService } = await import("./src/services/categorizerService");
  const { cacheManager } = await import("./src/services/cacheManager");
  const mongoose = (await import("mongoose")).default;

  const freezeFingerprint = captureFreezeFingerprint({
    geminiModel: env.geminiModel,
    geminiCacheEnabled: env.geminiCacheEnabled,
    geminiThinkingLevel: String(env.geminiThinkingLevel ?? "default"),
    bypassThreshold: HEURISTIC_CONFIG.BYPASS_THRESHOLD,
    minDeltaThreshold: HEURISTIC_CONFIG.MIN_DELTA_THRESHOLD,
  });

  const runTimestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const archiveDir = path.join(options.outDir, `archive_${runTimestamp}`);

  // Clean stale per-run checkpoint files in outDir before a fresh live sweep
  for (let r = 1; r <= 10; r++) {
    const oldRunPath = path.join(options.outDir, `run_${r}.json`);
    if (fs.existsSync(oldRunPath)) {
      fs.unlinkSync(oldRunPath);
    }
  }

  const state: BenchmarkState = {
    benchmarkName: "Client 300-Query x 3 Cold-Cache Benchmark",
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    finishedAt: null,
    status: "running",
    stopReason: null,
    options,
    freezeFingerprint,
    runs: Array.from({ length: options.runs }, (_, idx) => ({
      runNumber: idx + 1,
      status: "pending",
      startedAt: "",
      finishedAt: null,
      cacheClearedBeforeRun: false,
      cacheDbSizeBeforeRun: null,
      geminiStaticPromptCacheStatus: "not-run",
      cacheClearedAfterRun: false,
      cacheDbSizeAfterRun: null,
      shuffledOrderIds: [],
      results: [],
    })),
  };

  let stopRequested = false;
  let stopSignalReason = "";
  let signalCount = 0;
  let sleepWakeup: (() => void) | null = null;
  let cleanupDone = false;

  const interruptibleSleep = (ms: number): Promise<void> => {
    if (ms <= 0 || stopRequested) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        sleepWakeup = null;
        resolve();
      }, ms);
      sleepWakeup = () => {
        clearTimeout(timer);
        sleepWakeup = null;
        resolve();
      };
    });
  };

  const cleanupConnections = async (): Promise<void> => {
    if (cleanupDone) return;
    cleanupDone = true;
    const timeout = (ms: number) => new Promise((r) => setTimeout(r, ms));
    try {
      await Promise.race([
        Promise.allSettled([
          mongoose.connection.readyState !== 0 ? mongoose.disconnect() : Promise.resolve(),
          redisClient.isOpen ? redisClient.quit() : Promise.resolve(),
        ]),
        timeout(3500),
      ]);
    } catch {
      // ignore teardown errors
    }
  };

  const handleStopSignal = (signalName: string): void => {
    signalCount++;
    stopRequested = true;
    stopSignalReason = `${signalName} (stopped early by user/signal)`;
    if (sleepWakeup) {
      sleepWakeup();
    }

    if (signalCount === 1) {
      console.warn(
        `\n[STOP SIGNAL: ${signalName}] Finishing any single in-flight query and generating consolidated partial report... (Press Ctrl+C again to snapshot immediately & exit)`
      );
    } else {
      console.error(
        `\n[FORCE STOP: ${signalName} x${signalCount}] Saving synchronous snapshot of all completed queries right now...`
      );
      for (const r of state.runs) {
        if (r.status === "running") {
          r.status = "interrupted";
          r.finishedAt = new Date().toISOString();
        }
      }
      const paths = persistReportsSync(state, archiveDir, "interrupted", `${signalName} (force-stop)`);
      printConsoleConsolidatedSummary(state, paths);
      process.exit(130);
    }
  };

  process.on("SIGINT", () => handleStopSignal("SIGINT"));
  process.on("SIGTERM", () => handleStopSignal("SIGTERM"));
  if (process.platform === "win32") {
    process.on("SIGBREAK", () => handleStopSignal("SIGBREAK"));
  }

  const handleFatalAsync = async (label: string, err: unknown): Promise<never> => {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\n[FATAL ${label}] ${msg}`);
    for (const r of state.runs) {
      if (r.status === "running") {
        r.status = "error";
        r.finishedAt = new Date().toISOString();
      }
    }
    const paths = persistReportsSync(state, archiveDir, "error", `${label}: ${msg}`, true);
    printConsoleConsolidatedSummary(state, paths);
    await cleanupConnections();
    process.exit(1);
  };

  process.on("uncaughtException", (err) => {
    void handleFatalAsync("uncaughtException", err);
  });
  process.on("unhandledRejection", (reason) => {
    void handleFatalAsync("unhandledRejection", reason);
  });

  try {
    console.log("\nConnecting to MongoDB, Redis & initializing EmbeddingService...");
    await connectDatabase();
    await connectRedis();
    await embeddingService.init();
    console.log("Infrastructure initialized cleanly.\n");

    let sharedRun1Order: ClientQuerySpec[] | null = null;

    for (let runIdx = 0; runIdx < options.runs; runIdx++) {
      if (stopRequested) break;

      const runNumber = runIdx + 1;
      const runState = state.runs[runIdx];
      runState.startedAt = new Date().toISOString();
      runState.status = "running";

      // Verify code freeze before every run
      const verified = verifyFreezeFingerprintUnchanged(state.freezeFingerprint, runNumber);
      state.freezeFingerprint.integrityVerifiedBeforeRuns.push(verified);

      // 1) Clear ALL Redis caches BEFORE starting this run
      console.log(`\n[Run ${runNumber}/${options.runs}] Flushing all Redis caches (FLUSHALL) before start...`);
      await redisClient.flushAll();
      const dbSizeBefore = await redisClient.dbSize();
      runState.cacheClearedBeforeRun = true;
      runState.cacheDbSizeBeforeRun = dbSizeBefore;
      console.log(`[Run ${runNumber}/${options.runs}] Pre-run Redis dbSize = ${dbSizeBefore}`);
      if (dbSizeBefore !== 0) {
        throw new Error(`Expected Redis dbSize === 0 after FLUSHALL before Run ${runNumber}, got ${dbSizeBefore}`);
      }

      // 2) Pre-warm static Gemini system-prompt cache if enabled
      if (env.geminiCacheEnabled && options.prewarmGeminiCache) {
        try {
          await cacheManager.ensureGeminiCache();
          runState.geminiStaticPromptCacheStatus = "prewarmed-static-system-prompt";
          console.log(`[Run ${runNumber}/${options.runs}] Static Gemini prompt cache ready.`);
        } catch (warmErr: unknown) {
          const warmMsg = warmErr instanceof Error ? warmErr.message : String(warmErr);
          runState.geminiStaticPromptCacheStatus = `prewarm-warning: ${warmMsg}`;
          console.warn(`[Run ${runNumber}/${options.runs}] Warning prewarming Gemini static cache: ${warmMsg}`);
        }
      } else {
        runState.geminiStaticPromptCacheStatus = env.geminiCacheEnabled
          ? "skipped-by-flag (--no-prewarm-gemini-cache)"
          : "disabled (GEMINI_CACHE_ENABLED=false)";
      }

      // 3) Instantiate fresh CategorizerService so SemanticCacheService RAM localCache starts empty []
      const categorizer = new CategorizerService();

      // 4) Shuffle order
      let orderedQueries: ClientQuerySpec[];
      if (options.sameShuffle && sharedRun1Order) {
        orderedQueries = [...sharedRun1Order];
      } else {
        orderedQueries = fisherYatesShuffle(dataset);
        if (runIdx === 0) sharedRun1Order = orderedQueries;
      }
      runState.shuffledOrderIds = orderedQueries.map((q) => q.id);

      // Write initial state so report exists even if interrupted on query #1
      persistReportsSync(state, archiveDir);

      // 5) Execute queries sequentially
      for (let qIdx = 0; qIdx < orderedQueries.length; qIdx++) {
        if (stopRequested) break;

        const item = orderedQueries[qIdx];
        const execStart = Date.now();
        let record: QueryExecutionRecord;

        try {
          const res = await categorizer.categorize(`client-300-run-${runNumber}`, item.query);
          const elapsedMs = res.telemetry?.totalMs ?? Date.now() - execStart;
          const predictedCode: string | null = res.subcategory_code ?? null;
          const predictedPrimitive: string | null =
            (predictedCode ? SUBCATEGORY_LOOKUP[predictedCode]?.primitive : undefined) ??
            res.global_category ??
            null;

          const exactPass = predictedCode !== null && item.acceptedCodes.includes(predictedCode);
          const primitivePass =
            predictedPrimitive !== null &&
            item.acceptedCodes.some(
              (code) => SUBCATEGORY_LOOKUP[code]?.primitive === predictedPrimitive
            );

          const routeInfo = classifyPipelineOutcome(res);
          const usedServices: string[] = Array.isArray(res.used_services) ? res.used_services : [];
          const warnings: string[] = Array.isArray(res.warnings) ? res.warnings : [];

          record = {
            runNumber,
            executionIndex: qIdx + 1,
            id: item.id,
            query: item.query,
            shape: item.shape,
            primaryExpected: item.primaryExpected,
            primaryPrimitive: item.primaryPrimitive,
            acceptedCodes: item.acceptedCodes,
            isReview: item.isReview,
            pdfReviewNote: item.pdfReviewNote,
            isCurrentBranchDuplicate: item.isCurrentBranchDuplicate,
            isSeedDuplicate: item.isSeedDuplicate,
            predictedCode,
            predictedPrimitive,
            exactPass,
            primitivePass,
            route: routeInfo.route,
            source: res.source ?? null,
            validationStatus: res.validation?.status ?? null,
            localProtocol: res.validation?.local_protocol ?? null,
            selectedProtocol: res.selected_protocol ?? null,
            confidenceScore:
              typeof res.confidence_score === "number" ? res.confidence_score : null,
            routingTier: res.routing_tier ?? null,
            resolutionPath: res.resolution_path ?? null,
            cacheHit: routeInfo.cacheHit,
            cacheType: routeInfo.cacheType,
            skippedGeminiHighConf: routeInfo.skippedGeminiHighConf,
            escalatedToGemini: routeInfo.escalatedToGemini,
            geminiAttempted: routeInfo.geminiAttempted,
            geminiApiFailed: routeInfo.geminiApiFailed,
            serperUsed: usedServices.some((s) => s.toLowerCase().includes("serper")),
            usedServices,
            warnings,
            latencyMs: elapsedMs,
            tokens: {
              normalInput: res.telemetry?.geminiTokens?.normalInput ?? 0,
              cachedInput: res.telemetry?.geminiTokens?.cachedInput ?? 0,
              output: res.telemetry?.geminiTokens?.output ?? 0,
              total: res.telemetry?.geminiTokens?.total ?? 0,
            },
            geminiCostUsd: res.telemetry?.geminiCostUsd ?? 0,
            timestamp: new Date().toISOString(),
          };
        } catch (err: unknown) {
          const elapsedMs = Date.now() - execStart;
          const errMsg = err instanceof Error ? err.message : String(err);
          record = {
            runNumber,
            executionIndex: qIdx + 1,
            id: item.id,
            query: item.query,
            shape: item.shape,
            primaryExpected: item.primaryExpected,
            primaryPrimitive: item.primaryPrimitive,
            acceptedCodes: item.acceptedCodes,
            isReview: item.isReview,
            pdfReviewNote: item.pdfReviewNote,
            isCurrentBranchDuplicate: item.isCurrentBranchDuplicate,
            isSeedDuplicate: item.isSeedDuplicate,
            predictedCode: null,
            predictedPrimitive: null,
            exactPass: false,
            primitivePass: false,
            route: "Runtime Error",
            source: null,
            validationStatus: null,
            localProtocol: null,
            selectedProtocol: null,
            confidenceScore: null,
            routingTier: null,
            resolutionPath: null,
            cacheHit: false,
            cacheType: null,
            skippedGeminiHighConf: false,
            escalatedToGemini: false,
            geminiAttempted: false,
            geminiApiFailed: false,
            serperUsed: false,
            usedServices: [],
            warnings: [],
            latencyMs: elapsedMs,
            tokens: { normalInput: 0, cachedInput: 0, output: 0, total: 0 },
            geminiCostUsd: 0,
            errorMessage: errMsg,
            timestamp: new Date().toISOString(),
          };
        }

        runState.results.push(record);
        // Synchronous incremental persistence after EVERY completed query so zero progress is ever lost
        persistReportsSync(state, archiveDir);

        const confStr = record.confidenceScore !== null ? record.confidenceScore.toFixed(2) : "n/a";
        const statusTag = record.exactPass ? "PASS" : record.primitivePass ? "FAIL(PrimOK)" : "FAIL";
        console.log(
          `[Run ${runNumber}/${options.runs} | ${String(qIdx + 1).padStart(3, "0")}/${orderedQueries.length}] #${String(
            item.id
          ).padStart(3, "0")} "${item.query}" -> ${record.predictedCode ?? "ERR"} (exp ${item.acceptedCodes.join(
            "/"
          )}) | ${statusTag} | ${record.route} | conf=${confStr} | ${fmtUsd(record.geminiCostUsd)} | ${record.latencyMs}ms`
        );

        if ((qIdx + 1) % 25 === 0 && qIdx + 1 < orderedQueries.length) {
          const snap = summarizeRun(runState, options.only272);
          console.log(
            `  [Checkpoint Run ${runNumber} @ ${snap.completedCount}/${snap.targetCount}] Exact=${fmtPct(
              snap.exactPassed,
              snap.completedCount
            )}, RightPrim=${fmtPct(
              snap.rightPrimitivePassed,
              snap.completedCount
            )}, WrongHighConfSkip=${snap.wrongSkippedGeminiHighConf}, Escalation=${fmtPct(
              snap.escalatedToGeminiCount,
              snap.completedCount
            )}, Cost=${fmtUsd(snap.totalGeminiCostUsd, 5)}`
          );
        }

        if (stopRequested) break;
        if (qIdx + 1 < orderedQueries.length) {
          await interruptibleSleep(options.delayMs);
        }
      }

      runState.finishedAt = new Date().toISOString();

      if (stopRequested) {
        runState.status = "interrupted";
        // Clear Redis on stop only? Wait: clearing cache on normal completed run always; on interrupt we still leave/clear? Let's clear safely without blocking exit.
        break;
      }

      runState.status = "completed";

      // 6) Clear ALL Redis cache AFTER every completed 300-query run (per TL requirement)
      console.log(`\n[Run ${runNumber}/${options.runs}] Run completed. Clearing Redis caches (FLUSHALL)...`);
      await redisClient.flushAll();
      const dbSizeAfter = await redisClient.dbSize();
      runState.cacheClearedAfterRun = true;
      runState.cacheDbSizeAfterRun = dbSizeAfter;
      console.log(`[Run ${runNumber}/${options.runs}] Post-run Redis dbSize = ${dbSizeAfter}`);
      if (dbSizeAfter !== 0) {
        throw new Error(`Expected Redis dbSize === 0 after post-run FLUSHALL on Run ${runNumber}, got ${dbSizeAfter}`);
      }

      const paths = persistReportsSync(state, archiveDir);
      const snap = summarizeRun(runState, options.only272);
      console.log(
        `[Run ${runNumber} COMPLETE] Exact: ${snap.exactPassed}/${snap.completedCount} (${fmtPct(
          snap.exactPassed,
          snap.completedCount
        )}) | Prim: ${snap.rightPrimitivePassed}/${snap.completedCount} (${fmtPct(
          snap.rightPrimitivePassed,
          snap.completedCount
        )}) | WrongHighConfSkip: ${snap.wrongSkippedGeminiHighConf} | Cost/1M: ${fmtUsd(
          snap.costPer1MQueriesUsd,
          2
        )} | Saved -> ${paths.mdPath}`
      );
    }

    const finalStatus: BenchmarkState["status"] = stopRequested ? "interrupted" : "completed";
    const finalPaths = persistReportsSync(
      state,
      archiveDir,
      finalStatus,
      stopRequested ? stopSignalReason : undefined,
      true
    );
    printConsoleConsolidatedSummary(state, finalPaths);
    if (finalPaths.archiveMdPath) {
      console.log(`Archived Snapshot : ${finalPaths.archiveMdPath}`);
    }
  } catch (runErr: unknown) {
    const errMsg = runErr instanceof Error ? runErr.message : String(runErr);
    console.error(`\n[RUN ABORTED WITH ERROR] ${errMsg}`);
    for (const r of state.runs) {
      if (r.status === "running") {
        r.status = "error";
        r.finishedAt = new Date().toISOString();
      }
    }
    const errPaths = persistReportsSync(state, archiveDir, "error", errMsg, true);
    printConsoleConsolidatedSummary(state, errPaths);
    if (errPaths.archiveMdPath) {
      console.log(`Archived Snapshot : ${errPaths.archiveMdPath}`);
    }
    process.exitCode = 1;
  } finally {
    await cleanupConnections();
  }
}

if (require.main === module) {
  void main()
    .then(() => {
      process.exit(process.exitCode ?? 0);
    })
    .catch((err) => {
      console.error("Unhandled fatal error in benchmark:", err);
      process.exit(1);
    });
}
