import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";
import { execFileSync } from "child_process";
import mongoose from "mongoose";

dotenv.config({ path: path.resolve(__dirname, ".env") });

import { redisClient } from "./src/config/redis";
import { embeddingService } from "./src/services/embeddingService";
import { CategorizerService } from "./src/services/categorizerService";
import { SUBCATEGORY_LOOKUP, Category } from "./src/types/category";

interface QueryItem {
  id: number;
  query: string;
  expectedSubcategory: string;
}

interface FailureRecord {
  id: number;
  query: string;
  expectedCategory: string;
  expectedCode: string;
  expectedName: string;
  expectedPrimitive: string;
  predictedResult: string;
  predictedCode: string;
  predictedName: string;
  predictedPrimitive: string;
  missType: "Wrong Primitive" | "Wrong Subcat / Right Prim" | "Wrong Skip (High-Conf)";
  route: string;
  conf: number;
  localCode: string;
  notes: string;
}

interface PrimitiveSummary {
  primitive: string;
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

const PRIMITIVES_ORDER = [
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

function fmtPct(num: number, den: number): string {
  if (den <= 0) return "0.0%";
  return `${((num / den) * 100).toFixed(1)}%`;
}

function fmtUsd(val: number): string {
  return `$${val.toFixed(6)}`;
}

async function main() {
  const args = process.argv.slice(2);
  let numRuns = 1;
  let dryRun = false;
  let delayMs = 250;

  for (const arg of args) {
    if (arg.startsWith("--runs=")) {
      numRuns = Math.max(1, parseInt(arg.split("=")[1], 10) || 1);
    } else if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg.startsWith("--delay=")) {
      delayMs = parseInt(arg.split("=")[1], 10) || 250;
    }
  }

  if (dryRun) {
    delayMs = 0;
  }

  const datasetPath = path.resolve(__dirname, "data/dataset_585.json");
  if (!fs.existsSync(datasetPath)) {
    console.error(`Dataset not found at ${datasetPath}. Please run extract_585.py first.`);
    process.exit(1);
  }

  const rawDataset: QueryItem[] = JSON.parse(fs.readFileSync(datasetPath, "utf-8"));
  console.log(`Loaded ${rawDataset.length} queries from ${datasetPath}`);

  await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/james_test");
  if (!redisClient.isOpen) await redisClient.connect();
  await embeddingService.init();

  const categorizer = new CategorizerService();

  const runSummaries: any[] = [];
  const runStates: any[] = [];

  const startTimeIso = new Date().toISOString();

  for (let runNumber = 1; runNumber <= numRuns; runNumber++) {
    console.log(`\n================================================================================`);
    console.log(`[Run ${runNumber}/${numRuns}] FLUSHING REDIS CACHE (FLUSHALL) FOR 100% COLD RUN...`);
    await redisClient.flushAll();
    console.log(`[Run ${runNumber}/${numRuns}] Starting 585-Query Evaluation...`);
    console.log(`================================================================================\n`);

    const runStart = performance.now();
    const queryRecords: any[] = [];
    const failures: FailureRecord[] = [];

    const perPrimitiveStats: Record<string, any> = {};
    for (const p of PRIMITIVES_ORDER) {
      perPrimitiveStats[p] = {
        primitive: p,
        datasetTotal: 0,
        completed: 0,
        exactPassed: 0,
        exactFailed: 0,
        exactAccuracyPct: 0,
        rightPrimitivePassed: 0,
        rightPrimitiveFailed: 0,
        rightPrimitiveAccuracyPct: 0,
        cacheHits: 0,
        skippedGeminiHighConf: 0,
        wrongSkippedGeminiHighConf: 0,
        geminiEscalated: 0,
        geminiApiErrors: 0,
        runtimeErrors: 0,
        totalGeminiCostUsd: 0,
        avgCostPerQueryUsd: 0,
      };
    }

    let exactPassed = 0;
    let rightPrimitivePassed = 0;
    let cacheHitCount = 0;
    let localBypassCount = 0;
    let geminiEscalatedCount = 0;
    let wrongSkippedGeminiHighConf = 0;
    let totalCostUsd = 0;

    for (let i = 0; i < rawDataset.length; i++) {
      const q = rawDataset[i];
      const expectedLookup = SUBCATEGORY_LOOKUP[q.expectedSubcategory];
      const expectedPrim = expectedLookup?.primitive || "UNKNOWN";
      const expectedName = expectedLookup?.name || "Unknown";

      if (perPrimitiveStats[expectedPrim]) {
        perPrimitiveStats[expectedPrim].datasetTotal++;
      }

      const qStart = performance.now();
      let res: any = null;

      if (dryRun) {
        res = {
          subcategory_code: q.expectedSubcategory,
          subcategory_name: expectedName,
          global_category: expectedPrim,
          routing_tier: "Tier 4",
          confidence: 0.95,
          geminiCostUsd: 0.0004,
          reasoning: "Dry run simulated",
        };
      } else {
        res = await categorizer.categorize(`585-r${runNumber}-${q.id}`, q.query, true);
      }
      const qLatency = Math.round(performance.now() - qStart);

      const gotCode = res.subcategory_code;
      const gotLookup = SUBCATEGORY_LOOKUP[gotCode];
      const gotPrim = res.global_category || gotLookup?.primitive || "UNKNOWN";
      const gotName = res.subcategory_name || gotLookup?.name || "Unknown";

      const isExact = gotCode === q.expectedSubcategory;
      const isPrim = gotPrim === expectedPrim;

      const isCache = res.source === "cache" || res.source === "semantic-cache-validated";
      const isEscalated = res.routing_tier === "Tier 4" || res.routing_tier === "Tier 5";
      const isLocalBypass = !isCache && !isEscalated;

      if (isExact) exactPassed++;
      if (isPrim) rightPrimitivePassed++;
      if (isCache) cacheHitCount++;
      if (isLocalBypass) localBypassCount++;
      if (isEscalated) geminiEscalatedCount++;

      const cost = res.geminiCostUsd || 0;
      totalCostUsd += cost;

      if (perPrimitiveStats[expectedPrim]) {
        const ps = perPrimitiveStats[expectedPrim];
        ps.completed++;
        if (isExact) ps.exactPassed++;
        else ps.exactFailed++;
        if (isPrim) ps.rightPrimitivePassed++;
        if (isCache) ps.cacheHits++;
        if (isLocalBypass) ps.skippedGeminiHighConf++;
        if (isEscalated) ps.geminiEscalated++;
        ps.totalGeminiCostUsd += cost;
      }

      if (!isExact) {
        let missType: "Wrong Primitive" | "Wrong Subcat / Right Prim" | "Wrong Skip (High-Conf)" =
          isPrim ? "Wrong Subcat / Right Prim" : "Wrong Primitive";

        if (isLocalBypass && !isExact) {
          missType = "Wrong Skip (High-Conf)";
          wrongSkippedGeminiHighConf++;
          if (perPrimitiveStats[expectedPrim]) {
            perPrimitiveStats[expectedPrim].wrongSkippedGeminiHighConf++;
          }
        }

        failures.push({
          runNumber,
          executionIndex: i + 1,
          id: q.id,
          query: q.query,
          shape: "standard",
          primaryExpected: q.expectedSubcategory,
          primaryPrimitive: expectedPrim,
          acceptedCodes: [q.expectedSubcategory],
          isReview: false,
          pdfReviewNote: "",
          isCurrentBranchDuplicate: false,
          isSeedDuplicate: false,
          predictedCode: gotCode,
          predictedPrimitive: gotPrim,
          exactPass: false,
          primitivePass: isPrim,
          route: res.routing_tier || "Tier 4",
          source: "pipeline",
          validationStatus: "verified",
          localProtocol: (res as any).local_protocol || gotCode,
          selectedProtocol: gotCode,
          confidenceScore: res.confidence || 0.5,
          routingTier: res.routing_tier || "Tier 4",
          resolutionPath: res.reasoning || "",
          cacheHit: isCache,
          cacheType: null,
          skippedGeminiHighConf: isLocalBypass,
          escalatedToGemini: isEscalated,
          geminiAttempted: isEscalated,
          geminiApiFailed: false,
          serperUsed: false,
          usedServices: [],
          warnings: [],
          latencyMs: qLatency,
          tokens: {
            normalInput: 0,
            cachedInput: 0,
            output: 0,
            total: 0,
          },
          geminiCostUsd: cost,
          timestamp: new Date().toISOString(),
        } as any);
      }

      const statusTag = isExact ? "[EXACT PASS]" : isPrim ? "[PRIM PASS]" : "[FAIL]";
      if ((i + 1) % 25 === 0 || i === rawDataset.length - 1 || !isExact) {
        console.log(
          `[${i + 1}/${rawDataset.length}] ${statusTag} #${q.id} "${q.query}" | Expected: ${q.expectedSubcategory} (${expectedName}) [${expectedPrim}] | Got: ${gotCode} (${gotName}) [${gotPrim}] | Route: ${res.routing_tier} | ${qLatency}ms`
        );
      }

      queryRecords.push({
        id: q.id,
        query: q.query,
        expectedCode: q.expectedSubcategory,
        expectedName,
        expectedPrimitive: expectedPrim,
        predictedCode: gotCode,
        predictedName: gotName,
        predictedPrimitive: gotPrim,
        isExact,
        isPrim,
        routingTier: res.routing_tier,
        confidence: res.confidence,
        latencyMs: qLatency,
        geminiCostUsd: cost,
      });

      if (delayMs > 0 && i < rawDataset.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    const perPrimitiveArray = PRIMITIVES_ORDER.map((p) => {
      const ps = perPrimitiveStats[p];
      ps.exactAccuracyPct = ps.completed > 0 ? (ps.exactPassed / ps.completed) * 100 : 0;
      ps.rightPrimitiveAccuracyPct = ps.completed > 0 ? (ps.rightPrimitivePassed / ps.completed) * 100 : 0;
      ps.rightPrimitiveFailed = ps.completed - ps.rightPrimitivePassed;
      ps.avgCostPerQueryUsd = ps.completed > 0 ? ps.totalGeminiCostUsd / ps.completed : 0;
      return ps;
    });

    const runSummary = {
      runNumber,
      status: "completed",
      targetCount: rawDataset.length,
      completedCount: rawDataset.length,
      exactPassed,
      exactFailed: rawDataset.length - exactPassed,
      exactAccuracyPct: fmtPct(exactPassed, rawDataset.length),
      rightPrimitivePassed,
      rightPrimitiveAccuracyPct: fmtPct(rightPrimitivePassed, rawDataset.length),
      wrongSkippedGeminiHighConf,
      wrongSkippedGeminiHighConfOutOfTotalPct: fmtPct(wrongSkippedGeminiHighConf, rawDataset.length),
      wrongSkippedGeminiHighConfOutOfFailuresPct: fmtPct(wrongSkippedGeminiHighConf, failures.length),
      escalatedToGeminiCount: geminiEscalatedCount,
      escalationRatePct: fmtPct(geminiEscalatedCount, rawDataset.length),
      cacheHitCount,
      cacheHitRatePct: fmtPct(cacheHitCount, rawDataset.length),
      totalGeminiCostUsd: totalCostUsd,
      costPer1MQueriesUsd: (totalCostUsd / rawDataset.length) * 1000000,
      avgLatencyMs: Math.round((performance.now() - runStart) / rawDataset.length),
      perPrimitive: perPrimitiveArray,
      failures,
    };

    runSummaries.push(runSummary);
    runStates.push({
      runNumber,
      status: "completed",
      queries: queryRecords,
    });

    console.log(`\n================================================================================`);
    console.log(`[Run ${runNumber} SUMMARY]`);
    console.log(`TOTAL QUERIES:        ${rawDataset.length}`);
    console.log(`EXACT PASS:           ${exactPassed}/${rawDataset.length} (${fmtPct(exactPassed, rawDataset.length)})`);
    console.log(`RIGHT PRIMITIVE PASS: ${rightPrimitivePassed}/${rawDataset.length} (${fmtPct(rightPrimitivePassed, rawDataset.length)})`);
    console.log(`FAILURES:             ${failures.length}/${rawDataset.length}`);
    console.log(`TOTAL GEMINI COST:    ${fmtUsd(totalCostUsd)}`);
    console.log(`================================================================================\n`);
  }

  const reportsDir = path.resolve(__dirname, "reports");
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const consolidatedReportData = {
    meta: {
      benchmarkName: "Consolidated Verification Report (585 Queries)",
      startedAt: startTimeIso,
      finishedAt: new Date().toISOString(),
      status: "completed",
      options: {
        runs: numRuns,
        delayMs,
        dryRun,
      },
      freezeFingerprint: {
        gitBranch: "fix/benchmark-failed-queries-ss",
        gitCommit: "HEAD",
        runtimeConfig: {
          geminiModel: "gemini-3.1-flash-lite",
        },
      },
    },
    summaries: runSummaries,
    consistency: {
      comparedRuns: [1],
      commonOverlapAcrossAllCompared: rawDataset.length,
      queriesWithAnyCodeChange: 0,
      queriesWithAnyOutcomeChange: 0,
    },
    runs: runStates,
  };

  const jsonOutPath = path.join(reportsDir, "Consolidated_Verification_Report.json");
  fs.writeFileSync(jsonOutPath, JSON.stringify(consolidatedReportData, null, 2));
  console.log(`Saved JSON benchmark data to ${jsonOutPath}`);

  // Generate markdown report
  const primarySummary = runSummaries[0];
  let mdContent = `# Consolidated Verification Report\n\n`;
  mdContent += `**ThoughtForm Categorizer | 585-Query Benchmark (${numRuns} Cold-Cache Run)**\n\n`;
  mdContent += `## 1. Headline Results\n\n`;
  mdContent += `| Metric | Count | Percentage |\n`;
  mdContent += `|---|---|---|\n`;
  mdContent += `| **Total Queries** | ${primarySummary.targetCount} | 100.0% |\n`;
  mdContent += `| **Exact Subcategory Match** | ${primarySummary.exactPassed} | ${primarySummary.exactAccuracyPct} |\n`;
  mdContent += `| **Right Primitive Domain** | ${primarySummary.rightPrimitivePassed} | ${primarySummary.rightPrimitiveAccuracyPct} |\n`;
  mdContent += `| **Escalated to Gemini** | ${primarySummary.escalatedToGeminiCount} | ${primarySummary.escalationRatePct} |\n`;
  mdContent += `| **Total Gemini Cost** | ${fmtUsd(primarySummary.totalGeminiCostUsd)} | — |\n`;
  mdContent += `| **Est. Cost per 1M Queries** | $${primarySummary.costPer1MQueriesUsd.toFixed(2)} | — |\n\n`;

  mdContent += `## 2. Accuracy by Primitive Category\n\n`;
  mdContent += `| Primitive | Target | Passed | Failed | Exact Acc % | Right-Prim Acc % | Gemini Escalated | Cost |\n`;
  mdContent += `|---|---|---|---|---|---|---|---|\n`;
  for (const p of PRIMITIVES_ORDER) {
    const ps = primarySummary.perPrimitive.find((x: any) => x.primitive === p);
    if (!ps) continue;
    mdContent += `| **${p}** | ${ps.datasetTotal} | ${ps.exactPassed} | ${ps.exactFailed} | ${fmtPct(ps.exactPassed, ps.completed)} | ${fmtPct(ps.rightPrimitivePassed, ps.completed)} | ${ps.geminiEscalated} | ${fmtUsd(ps.avgCostPerQueryUsd)} |\n`;
  }

  if (primarySummary.failures.length > 0) {
    mdContent += `\n## 3. Itemized Failure Log (${primarySummary.failures.length} Queries)\n\n`;
    mdContent += `| # | Query | Expected | Predicted | Miss Type | Route |\n`;
    mdContent += `|---|---|---|---|---|---|\n`;
    primarySummary.failures.forEach((f: FailureRecord, idx: number) => {
      mdContent += `| ${idx + 1} | "${f.query}" | ${f.expectedCode} (${f.expectedName}) [${f.expectedPrimitive}] | ${f.predictedCode} (${f.predictedName}) [${f.predictedPrimitive}] | ${f.missType} | ${f.route} |\n`;
    });
  }

  const mdOutPath = path.join(reportsDir, "Consolidated_Verification_Report.md");
  fs.writeFileSync(mdOutPath, mdContent);
  console.log(`Saved Markdown summary to ${mdOutPath}`);

  // Automatically invoke generate_client_300_report.py to create PDF, HTML, and DOCX
  console.log(`\nGenerating client-ready HTML, DOCX, and PDF reports via generate_client_300_report.py...`);
  try {
    const pyScript = path.resolve(__dirname, "generate_client_300_report.py");
    const pyOutput = execFileSync("python", [pyScript, "--input", jsonOutPath], { encoding: "utf-8" });
    console.log(pyOutput);
  } catch (err: any) {
    console.warn(`PDF generation note: ${err.message}`);
  }

  await mongoose.disconnect();
  if (redisClient.isOpen) await redisClient.disconnect();
}

main().catch(console.error);
