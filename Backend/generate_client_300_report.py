"""
Generates client-ready consolidated reports (.html, .pdf, .docx) from
Backend/reports/client_300_consolidated_report.json (partial or complete runs).

Usage:
  python generate_client_300_report.py
  python generate_client_300_report.py --input reports/client_300_consolidated_report.json
"""

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Pt, RGBColor


BACKEND_DIR = Path(__file__).resolve().parent
CATEGORY_TS = BACKEND_DIR / "src" / "types" / "category.ts"

BROWSER_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    shutil.which("chrome"),
    shutil.which("msedge"),
]


def load_subcategory_names() -> Dict[str, str]:
    """Extract human-readable subcategory names (e.g. 4F -> 'Luxury & Collectible Assets') from category.ts."""
    names: Dict[str, str] = {}
    if not CATEGORY_TS.exists():
        return names
    text = CATEGORY_TS.read_text(encoding="utf-8", errors="ignore")
    # Match entries like: "4F": { ... name: "Luxury & Collectible Assets", ...
    pattern = re.compile(
        r'"([0-9]+[A-Z]+)"\s*:\s*\{[^}]*?name\s*:\s*"([^"]+)"',
        re.DOTALL,
    )
    for m in pattern.finditer(text):
        names[m.group(1)] = m.group(2)
    return names


def fmt_code_with_name(code: Optional[str], names: Dict[str, str]) -> str:
    if not code:
        return "ERR"
    n = names.get(code)
    return f"{code} ({n})" if n else code


def fmt_pct(num: float, den: float, decimals: int = 1) -> str:
    if den <= 0:
        return f"0.{'0' * decimals}%"
    return f"{(num / den) * 100:.{decimals}f}%"


def fmt_usd(val: float, decimals: int = 4) -> str:
    return f"${val:.{decimals}f}"


def find_headless_browsers() -> List[str]:
    seen = set()
    found: List[str] = []
    for cand in BROWSER_CANDIDATES:
        if cand and os.path.exists(cand) and cand not in seen:
            seen.add(cand)
            found.append(cand)
    return found


def build_html_report(data: Dict[str, Any], names: Dict[str, str]) -> str:
    meta = data.get("meta", {})
    summaries: List[Dict[str, Any]] = data.get("summaries", [])
    consistency: Dict[str, Any] = data.get("consistency", {})
    runs: List[Dict[str, Any]] = data.get("runs", [])
    freeze = meta.get("freezeFingerprint", {})
    rconf = freeze.get("runtimeConfig", {})

    active_runs = [s for s in summaries if s.get("completedCount", 0) > 0]
    primary = active_runs[0] if active_runs else (summaries[0] if summaries else {})

    total_completed = sum(s.get("completedCount", 0) for s in summaries)
    total_target = sum(s.get("targetCount", 0) for s in summaries) or 900
    status = meta.get("status", "unknown")
    stop_reason = meta.get("stopReason")
    title_text = meta.get("benchmarkName") or "Consolidated Client Benchmark Report"
    is_partial = status != "completed" or any(
        s.get("completedCount", 0) < s.get("targetCount", 300) for s in summaries
    )

    p_comp = primary.get("completedCount", 0)
    p_target = primary.get("targetCount", 300)
    p_exact = primary.get("exactPassed", 0)
    p_exact_fail = primary.get("exactFailed", 0)
    p_prim = primary.get("rightPrimitivePassed", 0)
    p_wrong_skip = primary.get("wrongSkippedGeminiHighConf", 0)
    p_esc = primary.get("escalatedToGeminiCount", 0)
    p_ver = primary.get("geminiVerifiedCount", 0)
    p_cor = primary.get("geminiCorrectedCount", 0)
    p_api_err = primary.get("geminiApiErrorsCount", 0)
    p_cache = primary.get("cacheHitCount", 0)
    p_exact_cache = primary.get("exactCacheHitCount", 0)
    p_sem_cache = primary.get("semanticCacheHitCount", 0)
    p_cost = primary.get("totalGeminiCostUsd", 0.0)
    p_cost_1m = primary.get("costPer1MQueriesUsd", 0.0)
    p_tokens = primary.get("totalTokens", {})
    p_serper = primary.get("serperUsedCount", 0)

    compared_runs = consistency.get("comparedRuns", [])
    if len(compared_runs) >= 2:
        overlap_n = consistency.get("commonOverlapAcrossAllCompared", 0)
        changed_n = consistency.get("queriesWithAnyCodeChange", 0)
        drift_headline = f"{changed_n} / {overlap_n}"
        drift_caption = (
            f"Queries changed across {len(compared_runs)} runs "
            f"({fmt_pct(changed_n, overlap_n)}; "
            f"{consistency.get('queriesWithAnyOutcomeChange', 0)} pass/fail flips)"
        )
    else:
        drift_headline = "Pending"
        drift_caption = "Needs >= 2 runs (currently 1 started run)"

    partial_banner_html = ""
    if is_partial:
        partial_banner_html = f"""
        <div class="partial-banner">
          <strong>PARTIAL / EARLY-STOP SNAPSHOT ({html.escape(status.upper())}):</strong>
          {html.escape(stop_reason or "Run in progress")} &mdash;
          <strong>{total_completed} / {total_target}</strong> query evaluations completed so far.
          Figures below reflect completed queries in Reference Run {primary.get("runNumber", 1)} ({p_comp} / {p_target}).
        </div>
        """

    title_text = meta.get("benchmarkName") or "Consolidated Client Benchmark Report"
    subtitle = (
        f"ThoughtForm Categorizer | {title_text} ({len(summaries)} Cold-Cache Runs) | "
        f"Branch: {freeze.get('gitBranch', 'unknown')} @ {str(freeze.get('gitCommit', ''))[:8]} | "
        f"Model: {rconf.get('geminiModel', 'gemini-3.1-flash-lite')}"
    )

    # Section 2: Per-Primitive Rows for Reference Run
    prim_rows_html = []
    for row in primary.get("perPrimitive", []):
        comp = row.get("completed", 0)
        ex_acc = fmt_pct(row.get("exactPassed", 0), comp, 1) if comp > 0 else "0.0%"
        rp_acc = fmt_pct(row.get("rightPrimitivePassed", 0), comp, 1) if comp > 0 else "0.0%"
        avg_cost = fmt_usd(row.get("avgCostPerQueryUsd", 0.0), 6) if comp > 0 else "$0.000000"
        prim_rows_html.append(
            f"<tr>"
            f"<td class='bold'>{html.escape(row.get('primitive', ''))}</td>"
            f"<td class='num'>{row.get('datasetTotal', 0)}</td>"
            f"<td class='num'>{comp}</td>"
            f"<td class='num'>{row.get('exactPassed', 0)}</td>"
            f"<td class='num'>{row.get('exactFailed', 0)}</td>"
            f"<td class='num bold'>{ex_acc}</td>"
            f"<td class='num'>{row.get('rightPrimitivePassed', 0)}</td>"
            f"<td class='num'>{rp_acc}</td>"
            f"<td class='num'>{row.get('cacheHits', 0)}</td>"
            f"<td class='num'>{row.get('skippedGeminiHighConf', 0)} ({row.get('wrongSkippedGeminiHighConf', 0)})</td>"
            f"<td class='num'>{row.get('geminiEscalated', 0)}</td>"
            f"<td class='num'>{avg_cost}</td>"
            f"</tr>"
        )

    target_sum = sum(r.get("datasetTotal", 0) for r in primary.get("perPrimitive", []))
    total_avg_cost = fmt_usd((p_cost / p_comp) if p_comp > 0 else 0.0, 6)
    prim_rows_html.append(
        f"<tr class='total-row'>"
        f"<td>TOTAL</td>"
        f"<td class='num'>{target_sum}</td>"
        f"<td class='num'>{p_comp}</td>"
        f"<td class='num'>{p_exact}</td>"
        f"<td class='num'>{p_exact_fail}</td>"
        f"<td class='num'>{fmt_pct(p_exact, p_comp, 1)}</td>"
        f"<td class='num'>{p_prim}</td>"
        f"<td class='num'>{fmt_pct(p_prim, p_comp, 1)}</td>"
        f"<td class='num'>{p_cache}</td>"
        f"<td class='num'>{primary.get('skippedGeminiHighConfTotal', 0)} ({p_wrong_skip})</td>"
        f"<td class='num'>{p_esc}</td>"
        f"<td class='num'>{total_avg_cost}</td>"
        f"</tr>"
    )

    # Section 3: Multi-Run Comparison & Consistency
    run_comp_rows = []
    run_state_by_num = {r.get("runNumber"): r for r in runs}
    for s in summaries:
        rn = s.get("runNumber")
        rs = run_state_by_num.get(rn, {})
        c = s.get("completedCount", 0)
        t = s.get("targetCount", 300)
        pre_clear = f"Yes (db={rs.get('cacheDbSizeBeforeRun')})" if rs.get("cacheClearedBeforeRun") else "No"
        post_clear = f"Yes (db={rs.get('cacheDbSizeAfterRun')})" if rs.get("cacheClearedAfterRun") else "Pending"
        run_comp_rows.append(
            f"<tr>"
            f"<td class='bold'>Run {rn}</td>"
            f"<td>{html.escape(str(s.get('status', '')))}</td>"
            f"<td class='num'>{c} / {t}</td>"
            f"<td class='num'>{s.get('exactPassed', 0)} ({fmt_pct(s.get('exactPassed', 0), c, 1)})</td>"
            f"<td class='num'>{s.get('rightPrimitivePassed', 0)} ({fmt_pct(s.get('rightPrimitivePassed', 0), c, 1)})</td>"
            f"<td class='num'>{s.get('wrongSkippedGeminiHighConf', 0)} / {c}</td>"
            f"<td class='num'>{fmt_pct(s.get('escalatedToGeminiCount', 0), c, 1)}</td>"
            f"<td class='num'>{fmt_pct(s.get('cacheHitCount', 0), c, 1)}</td>"
            f"<td class='num'>{fmt_usd(s.get('costPer1MQueriesUsd', 0.0), 2)}</td>"
            f"<td>{html.escape(pre_clear)} / {html.escape(post_clear)}</td>"
            f"</tr>"
        )

    drift_block_html = ""
    if len(compared_runs) >= 2:
        pair_rows = []
        for p in consistency.get("pairwise", []):
            pair_rows.append(
                f"<tr>"
                f"<td class='bold'>Run {p['runA']} vs Run {p['runB']}</td>"
                f"<td class='num'>{p['overlapCount']}</td>"
                f"<td class='num bold'>{p['codeChangedCount']} ({p['codeChangedPct']:.2f}%)</td>"
                f"<td class='num'>{p['outcomeChangedCount']}</td>"
                f"<td class='num'>{p['primitiveChangedCount']}</td>"
                f"<td class='num'>{p['routeChangedCount']}</td>"
                f"</tr>"
            )
        diff_rows_html = []
        code_diffs = [d for d in consistency.get("diffRows", []) if d.get("codeChanged") or d.get("outcomeChanged")]
        for d in code_diffs:
            cells = []
            for rn in compared_runs:
                found = next((x for x in d.get("perRun", []) if x.get("runNumber") == rn), None)
                if not found:
                    cells.append("<td class='muted'>not reached</td>")
                else:
                    badge = "PASS" if found.get("exactPass") else ("PrimOK" if found.get("primitivePass") else "FAIL")
                    cells.append(
                        f"<td><code>{html.escape(str(found.get('predictedCode') or 'ERR'))}</code> "
                        f"({badge}; {html.escape(str(found.get('route', '')))})</td>"
                    )
            diff_rows_html.append(
                f"<tr>"
                f"<td class='num'>{d['id']}</td>"
                f"<td>\"{html.escape(d['query'])}\"</td>"
                f"<td><code>{html.escape(d['primaryExpected'])}</code></td>"
                f"{''.join(cells)}"
                f"</tr>"
            )
        drift_table_html = ""
        if diff_rows_html:
            run_hdrs = "".join(f"<th>Run {rn} (Code / Status / Route)</th>" for rn in compared_runs)
            drift_table_html = f"""
            <p class="sub-label">Queries Whose Predicted Subcategory or Pass/Fail Changed Across Runs ({len(diff_rows_html)})</p>
            <table>
              <thead><tr><th class="num">#</th><th>Query</th><th>Expected</th>{run_hdrs}</tr></thead>
              <tbody>{''.join(diff_rows_html)}</tbody>
            </table>
            """
        drift_block_html = f"""
        <p class="sub-label">Pairwise Cross-Run Consistency</p>
        <table>
          <thead><tr><th>Run Pair</th><th class="num">Overlap</th><th class="num">Code Changed</th><th class="num">Pass/Fail Flips</th><th class="num">Primitive Changed</th><th class="num">Route Changed</th></tr></thead>
          <tbody>{''.join(pair_rows)}</tbody>
        </table>
        {drift_table_html}
        """
    else:
        drift_block_html = "<p class='note-muted'>Cross-run drift comparison will populate once Run 2 and Run 3 execute.</p>"

    # Section 4: Full List of Failures With Route (for every run that has failures, grouped by primitive)
    failures_sections_html = []
    for s in summaries:
        if s.get("completedCount", 0) == 0:
            continue
        rn = s.get("runNumber")
        failures = s.get("failures", [])
        if not failures:
            failures_sections_html.append(
                f"<h3>Run {rn} ({s.get('completedCount')} completed) &mdash; 0 Failures</h3>"
            )
            continue

        grouped: Dict[str, List[Dict[str, Any]]] = {}
        for f in failures:
            grouped.setdefault(f.get("primaryPrimitive", "UNKNOWN"), []).append(f)

        f_rows = []
        row_seq = 0
        for prim, items in grouped.items():
            f_rows.append(
                f"<tr class='group-row'><td colspan='9'>[{html.escape(prim)}] {len(items)} failed quer{'y' if len(items) == 1 else 'ies'}</td></tr>"
            )
            for f in items:
                row_seq += 1
                exp_str = ", ".join(fmt_code_with_name(c, names) for c in f.get("acceptedCodes", []))
                pred_str = fmt_code_with_name(f.get("predictedCode"), names)
                prim_ok = f.get("primitivePass", False)
                skipped = f.get("skippedGeminiHighConf", False)

                if skipped:
                    row_cls = "row-skip-wrong"
                    status_pill = "<span class='pill pill-warn'>Wrong Skip (High-Conf)</span>"
                elif prim_ok:
                    row_cls = "row-prim-ok"
                    status_pill = "<span class='pill pill-blue'>Wrong Subcat / Right Prim</span>"
                else:
                    row_cls = "row-fail"
                    status_pill = "<span class='pill pill-red'>Wrong Primitive</span>"

                conf = f.get("confidenceScore")
                conf_str = f"{conf:.3f}" if isinstance(conf, (int, float)) else "-"
                local_proto = f.get("localProtocol") or "-"
                notes = []
                if f.get("isReview"):
                    notes.append("REVIEW")
                if f.get("isCurrentBranchDuplicate"):
                    notes.append("CurDup")
                if f.get("geminiApiFailed"):
                    notes.append("GeminiError")
                if f.get("errorMessage"):
                    notes.append(str(f["errorMessage"])[:50])
                note_str = "; ".join(notes) if notes else "-"

                f_rows.append(
                    f"<tr class='{row_cls}'>"
                    f"<td class='num'>{row_seq} <span class='muted'>(#{f.get('id')})</span></td>"
                    f"<td class='bold'>\"{html.escape(str(f.get('query', '')))}\"</td>"
                    f"<td>{html.escape(exp_str)}</td>"
                    f"<td>{html.escape(pred_str)}</td>"
                    f"<td>{status_pill}</td>"
                    f"<td>{html.escape(str(f.get('route', '')))}</td>"
                    f"<td class='num'>{conf_str}</td>"
                    f"<td>{html.escape(str(local_proto))}</td>"
                    f"<td>{html.escape(note_str)}</td>"
                    f"</tr>"
                )

        failures_sections_html.append(
            f"<h3>Run {rn} Failures ({len(failures)} failed out of {s.get('completedCount')} completed)</h3>"
            f"<table>"
            f"<thead><tr>"
            f"<th class='num'># (ID)</th><th>Query</th><th>Expected Category</th><th>Predicted Result</th>"
            f"<th>Miss Type</th><th>Route</th><th class='num'>Conf</th><th>Local</th><th>Notes</th>"
            f"</tr></thead>"
            f"<tbody>{''.join(f_rows)}</tbody>"
            f"</table>"
        )

    # Section 5: Subset Appendix & Audit Notes
    subsets = primary.get("subsets", {})
    subset_list = [
        subsets.get("uncontestedNonReview"),
        subsets.get("reviewOnly"),
        subsets.get("nonDuplicateCurrentBranch"),
        subsets.get("duplicateCurrentBranchOnly"),
    ]
    subset_rows_html = []
    for sub in subset_list:
        if not sub:
            continue
        c = sub.get("totalCompleted", 0)
        subset_rows_html.append(
            f"<tr>"
            f"<td class='bold'>{html.escape(sub.get('label', ''))}</td>"
            f"<td class='num'>{c}</td>"
            f"<td class='num'>{sub.get('exactPassed', 0)}</td>"
            f"<td class='num'>{sub.get('exactFailed', 0)}</td>"
            f"<td class='num bold'>{fmt_pct(sub.get('exactPassed', 0), c, 1)}</td>"
            f"<td class='num'>{sub.get('rightPrimitivePassed', 0)} ({fmt_pct(sub.get('rightPrimitivePassed', 0), c, 1)})</td>"
            f"<td class='num'>{sub.get('wrongSkippedGeminiHighConf', 0)}</td>"
            f"</tr>"
        )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>{html.escape(title_text)} | ThoughtForm Categorizer</title>
<style>
  @page {{
    size: letter landscape;
    margin: 0.45in 0.5in 0.55in 0.5in;
    @bottom-left {{
      content: "{html.escape(title_text)} | ThoughtForm Categorizer";
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 8pt;
      color: #64748B;
    }}
    @bottom-right {{
      content: "Page " counter(page) " of " counter(pages);
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 8pt;
      color: #64748B;
    }}
  }}
  * {{ box-sizing: border-box; }}
  body {{
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Arial, sans-serif;
    color: #0F172A;
    margin: 0;
    padding: 18px 24px;
    background: #FFFFFF;
    font-size: 9.5pt;
    line-height: 1.38;
  }}
  @media print {{
    body {{ padding: 0; }}
  }}
  h1 {{
    font-size: 18.5pt;
    margin: 0 0 3px 0;
    color: #0F172A;
    font-weight: 700;
    letter-spacing: -0.2px;
  }}
  .subtitle {{
    color: #64748B;
    font-size: 9.2pt;
    margin: 0 0 12px 0;
  }}
  .partial-banner {{
    background: #FEF3C7;
    border-left: 4px solid #D97706;
    color: #78350F;
    padding: 6px 10px;
    border-radius: 4px;
    font-size: 8.6pt;
    margin-bottom: 10px;
  }}
  h2 {{
    font-size: 11pt;
    color: #1D4ED8;
    margin: 11px 0 6px 0;
    font-weight: 700;
    border-bottom: 1px solid #E2E8F0;
    padding-bottom: 2px;
    page-break-after: avoid;
  }}
  h3 {{
    font-size: 9.8pt;
    color: #1E3A8A;
    margin: 10px 0 5px 0;
    font-weight: 700;
    page-break-after: avoid;
  }}
  .kpi-grid {{
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
    margin-bottom: 6px;
  }}
  .kpi-card {{
    background: #F8FAFC;
    border: 1px solid #CBD5E1;
    border-radius: 4px;
    padding: 7px 10px;
  }}
  .kpi-val {{
    font-size: 13.5pt;
    font-weight: 700;
    color: #0F172A;
    margin-bottom: 1px;
  }}
  .kpi-lbl {{
    font-size: 7.9pt;
    color: #64748B;
    line-height: 1.22;
  }}
  .footnote {{
    font-size: 8pt;
    color: #475569;
    margin: 4px 0 8px 0;
  }}
  .keep-together {{
    break-inside: avoid;
  }}
  .sub-label {{
    font-size: 9pt;
    font-weight: 700;
    color: #334155;
    margin: 10px 0 4px 0;
    page-break-after: avoid;
  }}
  .note-muted {{
    font-size: 8.6pt;
    color: #64748B;
    font-style: italic;
  }}
  table {{
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 10px;
    font-size: 8.3pt;
  }}
  thead {{ display: table-header-group; }}
  tr {{ break-inside: avoid; }}
  th {{
    background: #1D4ED8;
    color: #FFFFFF;
    text-align: left;
    padding: 4.5px 6px;
    font-weight: 700;
    border: 1px solid #1E40AF;
  }}
  th.num, td.num {{ text-align: right; }}
  td {{
    padding: 3.8px 6px;
    border: 1px solid #CBD5E1;
    vertical-align: top;
  }}
  tbody tr:nth-child(even) {{ background: #F8FAFC; }}
  tr.total-row td {{
    background: #E2E8F0 !important;
    font-weight: 700;
    border-top: 2px solid #94A3B8;
  }}
  tr.group-row td {{
    background: #EFF6FF !important;
    color: #1D4ED8;
    font-weight: 700;
    font-size: 8.5pt;
  }}
  tr.row-prim-ok td {{ background: #EFF6FF; }}
  tr.row-fail td {{ background: #FEF2F2; }}
  tr.row-skip-wrong td {{ background: #FEF3C7; }}
  .bold {{ font-weight: 700; }}
  .muted {{ color: #64748B; font-weight: 400; font-size: 7.8pt; }}
  code {{
    font-family: Consolas, monospace;
    background: #F1F5F9;
    padding: 1px 4px;
    border-radius: 3px;
    font-size: 8pt;
  }}
  .pill {{
    display: inline-block;
    padding: 1px 6px;
    border-radius: 999px;
    font-size: 7.5pt;
    font-weight: 700;
    white-space: nowrap;
  }}
  .pill-blue {{ background: #DBEAFE; color: #1E40AF; }}
  .pill-red {{ background: #FEE2E2; color: #991B1B; }}
  .pill-warn {{ background: #FDE68A; color: #92400E; }}
  .legend {{
    font-size: 8pt;
    color: #64748B;
    margin-top: 4px;
  }}
  .audit-box {{
    background: #F8FAFC;
    border: 1px solid #CBD5E1;
    border-radius: 4px;
    padding: 8px 11px;
    font-size: 8.3pt;
    color: #334155;
  }}
  .audit-box p {{ margin: 3px 0; }}
</style>
</head>
<body>
  <h1>{html.escape(title_text)}</h1>
  <p class="subtitle">{html.escape(subtitle)}</p>
  {partial_banner_html}

  <h2>1. Headline results (Reference Run {primary.get("runNumber", 1)}: {p_comp} / {p_target} queries)</h2>
  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-val">{fmt_pct(p_exact, p_comp, 1)}</div>
      <div class="kpi-lbl">Exact subcategory accuracy ({p_exact} / {p_comp} passed; {p_exact_fail} failed)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">{fmt_pct(p_prim, p_comp, 1)}</div>
      <div class="kpi-lbl">Right-primitive accuracy ({p_prim} / {p_comp}; misses inside right primitive pass)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">{p_wrong_skip} / {p_comp}</div>
      <div class="kpi-lbl">Wrong answers skipping Gemini at high confidence ({fmt_pct(p_wrong_skip, p_comp, 1)} of total; {fmt_pct(p_wrong_skip, p_exact_fail, 1)} of failures)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">{fmt_pct(p_esc, p_comp, 1)}</div>
      <div class="kpi-lbl">Escalation rate ({p_esc} / {p_comp}: {p_ver} verified, {p_cor} corrected, {p_api_err} err)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">{fmt_pct(p_cache, p_comp, 1)}</div>
      <div class="kpi-lbl">Cache hit rate ({p_exact_cache} exact, {p_sem_cache} semantic after FLUSHALL)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">{fmt_usd(p_cost, 6)}</div>
      <div class="kpi-lbl">Actual Gemini API cost ({p_tokens.get('normalInput', 0):,} normal in / {p_tokens.get('cachedInput', 0):,} cached in / {p_tokens.get('output', 0):,} out)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">{fmt_usd(p_cost_1m, 2)}</div>
      <div class="kpi-lbl">Cost per 1M queries (extrapolated from this run's {p_comp} queries)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-val">{html.escape(drift_headline)}</div>
      <div class="kpi-lbl">{html.escape(drift_caption)}</div>
    </div>
  </div>
  <p class="footnote">
    Rules enforced: Redis FLUSHALL (dbSize=0) + fresh CategorizerService RAM cache before Run 1 and after each completed run; shuffled order per run;
    core pipeline code &amp; prompts frozen; strict exact subcategory matching; Serper external searches used on {p_serper} / {p_comp} queries.
  </p>

  <h2>2. Accuracy &amp; routing by primitive (Run {primary.get("runNumber", 1)})</h2>
  <table>
    <thead>
      <tr>
        <th>Primitive</th>
        <th class="num">Target</th>
        <th class="num">Completed</th>
        <th class="num">Passed</th>
        <th class="num">Failed</th>
        <th class="num">Exact Acc %</th>
        <th class="num">Right-Prim</th>
        <th class="num">Prim Acc %</th>
        <th class="num">Cache Hits</th>
        <th class="num">High-Conf Bypass (Wrong)</th>
        <th class="num">Gemini Escalated</th>
        <th class="num">Avg Cost ($/q)</th>
      </tr>
    </thead>
    <tbody>
      {''.join(prim_rows_html)}
    </tbody>
  </table>

  <h2>3. Multi-run summary &amp; consistency across runs</h2>
  <table>
    <thead>
      <tr>
        <th>Run</th><th>Status</th><th class="num">Completed</th><th class="num">Exact Pass (%)</th>
        <th class="num">Right-Prim (%)</th><th class="num">Wrong High-Conf Skip</th>
        <th class="num">Escalation %</th><th class="num">Cache Hit %</th><th class="num">Cost / 1M</th><th>Pre / Post Cache Clear</th>
      </tr>
    </thead>
    <tbody>
      {''.join(run_comp_rows)}
    </tbody>
  </table>
  {drift_block_html}

  <h2>4. Full list of failures with route</h2>
  {''.join(failures_sections_html) if failures_sections_html else "<p class='note-muted'>No completed queries yet.</p>"}
  <p class="legend">Legend: blue row = wrong subcategory inside the right primitive; red row = wrong primitive; amber row = wrong answer that skipped Gemini at high confidence.</p>

  <div class="keep-together">
    <h2>5. Cleanliness slices &amp; freeze audit notes</h2>
    <table>
      <thead>
        <tr>
          <th>Subset Slice (Run {primary.get("runNumber", 1)})</th>
          <th class="num">Completed</th><th class="num">Exact Pass</th><th class="num">Exact Fail</th>
          <th class="num">Exact Acc %</th><th class="num">Right-Prim Pass (%)</th><th class="num">Wrong High-Conf Skips</th>
        </tr>
      </thead>
      <tbody>
        {''.join(subset_rows_html)}
      </tbody>
    </table>
    <div class="audit-box">
      <p><strong>Freeze Verification:</strong> Branch <code>{html.escape(str(freeze.get('gitBranch', 'unknown')))}</code> @ <code>{html.escape(str(freeze.get('gitCommit', 'unknown')))}</code>;
      dirty files in <code>Backend/src</code>: {len(freeze.get('gitSrcDirtyFiles', []))};
      bypass threshold=<code>{rconf.get('bypassThreshold', 0.85)}</code>,
      Gemini model=<code>{html.escape(str(rconf.get('geminiModel', 'unknown')))}</code>,
      context cache enabled=<code>{rconf.get('geminiCacheEnabled')}</code>,
      thinking level=<code>{html.escape(str(rconf.get('geminiThinkingLevel', 'default')))}</code>.</p>
      <p><strong>Timestamps:</strong> Started <code>{html.escape(str(meta.get('startedAt', '')))}</code> |
      Last updated <code>{html.escape(str(meta.get('updatedAt', '')))}</code> |
      Status <code>{html.escape(status)}</code> ({html.escape(str(stop_reason or 'completed cleanly'))}).</p>
    </div>
  </div>
</body>
</html>
"""


def set_cell_bg(cell, fill_hex: str) -> None:
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shd)


def set_cell_margins(cell, top=55, bottom=55, left=75, right=75) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for side, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def add_styled_cell_text(
    cell,
    text: str,
    size_pt: float = 8.5,
    bold: bool = False,
    color_rgb=(15, 23, 42),
    align=WD_ALIGN_PARAGRAPH.LEFT,
) -> None:
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(text)
    r.font.name = "Calibri"
    r.font.size = Pt(size_pt)
    r.font.bold = bold
    r.font.color.rgb = RGBColor(*color_rgb)


def build_docx_report(data: Dict[str, Any], names: Dict[str, str], out_docx: Path) -> None:
    meta = data.get("meta", {})
    summaries: List[Dict[str, Any]] = data.get("summaries", [])
    consistency: Dict[str, Any] = data.get("consistency", {})
    freeze = meta.get("freezeFingerprint", {})
    rconf = freeze.get("runtimeConfig", {})

    active_runs = [s for s in summaries if s.get("completedCount", 0) > 0]
    primary = active_runs[0] if active_runs else (summaries[0] if summaries else {})
    p_comp = primary.get("completedCount", 0)
    p_target = primary.get("targetCount", 300)
    p_exact = primary.get("exactPassed", 0)
    p_exact_fail = primary.get("exactFailed", 0)
    p_prim = primary.get("rightPrimitivePassed", 0)
    p_wrong_skip = primary.get("wrongSkippedGeminiHighConf", 0)
    p_esc = primary.get("escalatedToGeminiCount", 0)
    p_cache = primary.get("cacheHitCount", 0)
    p_cost = primary.get("totalGeminiCostUsd", 0.0)
    p_cost_1m = primary.get("costPer1MQueriesUsd", 0.0)

    status = meta.get("status", "unknown")
    stop_reason = meta.get("stopReason")
    title_text = meta.get("benchmarkName") or "Consolidated Client Benchmark Report"

    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.5)
        section.bottom_margin = Inches(0.5)
        section.left_margin = Inches(0.55)
        section.right_margin = Inches(0.55)

    p_title = doc.add_paragraph()
    p_title.paragraph_format.space_after = Pt(2)
    r_title = p_title.add_run(title_text)
    r_title.font.name = "Calibri"
    r_title.font.size = Pt(18)
    r_title.font.bold = True
    r_title.font.color.rgb = RGBColor(30, 58, 138)

    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_after = Pt(8)
    r_sub = p_sub.add_run(
        f"ThoughtForm Categorizer | Branch: {freeze.get('gitBranch', 'unknown')} @ "
        f"{str(freeze.get('gitCommit', ''))[:8]} | Model: {rconf.get('geminiModel', '')} | Status: {status}"
    )
    r_sub.font.name = "Calibri"
    r_sub.font.size = Pt(9.5)
    r_sub.font.italic = True
    r_sub.font.color.rgb = RGBColor(100, 116, 139)

    if status != "completed" or p_comp < p_target:
        p_warn = doc.add_paragraph()
        p_warn.paragraph_format.space_after = Pt(8)
        r_warn = p_warn.add_run(
            f"[PARTIAL / EARLY-STOP SNAPSHOT] {stop_reason or 'In progress'} — "
            f"Reference Run {primary.get('runNumber', 1)} completed {p_comp} / {p_target} queries."
        )
        r_warn.font.name = "Calibri"
        r_warn.font.size = Pt(9.5)
        r_warn.font.bold = True
        r_warn.font.color.rgb = RGBColor(146, 64, 14)

    # 1. Headline KPI Table (2x4 cards)
    h1 = doc.add_paragraph()
    h1.paragraph_format.space_after = Pt(4)
    rh1 = h1.add_run(f"1. Headline Results (Run {primary.get('runNumber', 1)}: {p_comp} / {p_target})")
    rh1.font.name = "Calibri"
    rh1.font.size = Pt(12)
    rh1.font.bold = True
    rh1.font.color.rgb = RGBColor(29, 78, 216)

    compared_runs = consistency.get("comparedRuns", [])
    drift_val = (
        f"{consistency.get('queriesWithAnyCodeChange', 0)} / {consistency.get('commonOverlapAcrossAllCompared', 0)}"
        if len(compared_runs) >= 2
        else "Pending (>=2 runs)"
    )
    cards = [
        ("Exact Accuracy", f"{fmt_pct(p_exact, p_comp, 1)} ({p_exact}/{p_comp})"),
        ("Right-Primitive Acc", f"{fmt_pct(p_prim, p_comp, 1)} ({p_prim}/{p_comp})"),
        ("Wrong High-Conf Skips", f"{p_wrong_skip}/{p_comp} ({fmt_pct(p_wrong_skip, p_comp, 1)})"),
        ("Escalation Rate", f"{fmt_pct(p_esc, p_comp, 1)} ({p_esc}/{p_comp})"),
        ("Cache Hit Rate", f"{fmt_pct(p_cache, p_comp, 1)} ({p_cache}/{p_comp})"),
        ("Actual Run Cost", fmt_usd(p_cost, 6)),
        ("Cost per 1M Queries", fmt_usd(p_cost_1m, 2)),
        ("Cross-Run Drift", drift_val),
    ]
    kpi_tbl = doc.add_table(rows=4, cols=4)
    kpi_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    for idx, (label, val) in enumerate(cards):
        base_r = (idx // 4) * 2
        col = idx % 4
        c_hdr = kpi_tbl.rows[base_r].cells[col]
        c_val = kpi_tbl.rows[base_r + 1].cells[col]
        set_cell_bg(c_hdr, "1E3A8A")
        set_cell_margins(c_hdr, 45, 45, 70, 70)
        add_styled_cell_text(c_hdr, label, 8.5, True, (255, 255, 255), WD_ALIGN_PARAGRAPH.CENTER)
        set_cell_bg(c_val, "F1F5F9")
        set_cell_margins(c_val, 55, 55, 70, 70)
        add_styled_cell_text(c_val, val, 9.5, True, (15, 23, 42), WD_ALIGN_PARAGRAPH.CENTER)

    doc.add_paragraph().paragraph_format.space_after = Pt(4)

    # 2. Per-Primitive Table
    h2 = doc.add_paragraph()
    h2.paragraph_format.space_after = Pt(4)
    rh2 = h2.add_run(f"2. Accuracy & Routing by Primitive (Run {primary.get('runNumber', 1)})")
    rh2.font.name = "Calibri"
    rh2.font.size = Pt(12)
    rh2.font.bold = True
    rh2.font.color.rgb = RGBColor(29, 78, 216)

    p_rows = primary.get("perPrimitive", [])
    ptbl = doc.add_table(rows=len(p_rows) + 2, cols=10)
    ptbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    p_hdrs = [
        "Primitive", "Target", "Done", "Passed", "Failed",
        "Exact %", "Prim Pass", "Prim %", "High-Conf Skip (Wrong)", "Escalated",
    ]
    for ci, text in enumerate(p_hdrs):
        cell = ptbl.rows[0].cells[ci]
        set_cell_bg(cell, "1D4ED8")
        set_cell_margins(cell, 45, 45, 50, 50)
        add_styled_cell_text(
            cell, text, 8.0, True, (255, 255, 255),
            WD_ALIGN_PARAGRAPH.LEFT if ci == 0 else WD_ALIGN_PARAGRAPH.RIGHT,
        )
    for ri, row in enumerate(p_rows, start=1):
        comp = row.get("completed", 0)
        vals = [
            row.get("primitive", ""),
            str(row.get("datasetTotal", 0)),
            str(comp),
            str(row.get("exactPassed", 0)),
            str(row.get("exactFailed", 0)),
            fmt_pct(row.get("exactPassed", 0), comp, 1) if comp > 0 else "0.0%",
            str(row.get("rightPrimitivePassed", 0)),
            fmt_pct(row.get("rightPrimitivePassed", 0), comp, 1) if comp > 0 else "0.0%",
            f"{row.get('skippedGeminiHighConf', 0)} ({row.get('wrongSkippedGeminiHighConf', 0)})",
            str(row.get("geminiEscalated", 0)),
        ]
        bg = "FFFFFF" if ri % 2 == 1 else "F8FAFC"
        for ci, val in enumerate(vals):
            cell = ptbl.rows[ri].cells[ci]
            set_cell_bg(cell, bg)
            set_cell_margins(cell, 38, 38, 50, 50)
            add_styled_cell_text(
                cell, val, 8.0, ci in (0, 5), (15, 23, 42),
                WD_ALIGN_PARAGRAPH.LEFT if ci == 0 else WD_ALIGN_PARAGRAPH.RIGHT,
            )

    tot_vals = [
        "TOTAL",
        str(sum(r.get("datasetTotal", 0) for r in p_rows)),
        str(p_comp),
        str(p_exact),
        str(p_exact_fail),
        fmt_pct(p_exact, p_comp, 1),
        str(p_prim),
        fmt_pct(p_prim, p_comp, 1),
        f"{primary.get('skippedGeminiHighConfTotal', 0)} ({p_wrong_skip})",
        str(p_esc),
    ]
    for ci, val in enumerate(tot_vals):
        cell = ptbl.rows[len(p_rows) + 1].cells[ci]
        set_cell_bg(cell, "E2E8F0")
        set_cell_margins(cell, 45, 45, 50, 50)
        add_styled_cell_text(
            cell, val, 8.0, True, (15, 23, 42),
            WD_ALIGN_PARAGRAPH.LEFT if ci == 0 else WD_ALIGN_PARAGRAPH.RIGHT,
        )

    doc.add_paragraph().paragraph_format.space_after = Pt(4)

    # 3. Full List of Failures With Route
    h3 = doc.add_paragraph()
    h3.paragraph_format.space_after = Pt(4)
    rh3 = h3.add_run("3. Full List of Failures With Route")
    rh3.font.name = "Calibri"
    rh3.font.size = Pt(12)
    rh3.font.bold = True
    rh3.font.color.rgb = RGBColor(29, 78, 216)

    for s in active_runs:
        rn = s.get("runNumber")
        failures = s.get("failures", [])
        p_rh = doc.add_paragraph()
        p_rh.paragraph_format.space_after = Pt(3)
        rr = p_rh.add_run(f"Run {rn}: {len(failures)} failed out of {s.get('completedCount', 0)} completed")
        rr.font.name = "Calibri"
        rr.font.size = Pt(10)
        rr.font.bold = True
        rr.font.color.rgb = RGBColor(30, 58, 138)

        if not failures:
            continue

        ftbl = doc.add_table(rows=len(failures) + 1, cols=7)
        ftbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        fhdrs = ["ID", "Query", "Expected", "Predicted", "Right Prim?", "Route", "Conf / Local"]
        for ci, h in enumerate(fhdrs):
            c = ftbl.rows[0].cells[ci]
            set_cell_bg(c, "1D4ED8")
            set_cell_margins(c, 45, 45, 50, 50)
            add_styled_cell_text(c, h, 8.0, True, (255, 255, 255))

        for fi, f in enumerate(failures, start=1):
            exp_s = ", ".join(fmt_code_with_name(c, names) for c in f.get("acceptedCodes", []))
            pred_s = fmt_code_with_name(f.get("predictedCode"), names)
            conf = f.get("confidenceScore")
            conf_s = f"{conf:.3f}" if isinstance(conf, (int, float)) else "-"
            local_s = f.get("localProtocol") or "-"
            bg = "FEF3C7" if f.get("skippedGeminiHighConf") else ("EFF6FF" if f.get("primitivePass") else "FEF2F2")
            row_vals = [
                f"#{f.get('id')}",
                f'"{f.get("query", "")}"',
                exp_s,
                pred_s,
                "Yes" if f.get("primitivePass") else "No",
                str(f.get("route", "")),
                f"{conf_s} / {local_s}",
            ]
            for ci, val in enumerate(row_vals):
                c = ftbl.rows[fi].cells[ci]
                set_cell_bg(c, bg)
                set_cell_margins(c, 38, 38, 50, 50)
                add_styled_cell_text(c, val, 7.8, ci == 1, (15, 23, 42))

    doc.save(str(out_docx))


def generate_all(input_json: Path, out_dir: Optional[Path] = None) -> Dict[str, Optional[Path]]:
    data = json.loads(input_json.read_text(encoding="utf-8"))
    target_dir = out_dir or input_json.parent
    target_dir.mkdir(parents=True, exist_ok=True)
    names = load_subcategory_names()

    base = input_json.stem
    html_path = target_dir / f"{base}.html"
    pdf_path = target_dir / f"{base}.pdf"
    docx_path = target_dir / f"{base}.docx"

    html_str = build_html_report(data, names)
    html_path.write_text(html_str, encoding="utf-8")

    build_docx_report(data, names, docx_path)

    pdf_written: Optional[Path] = None
    browsers = find_headless_browsers()
    if browsers:
        html_uri = html_path.resolve().as_uri()
        for browser in browsers:
            if pdf_written:
                break
            for headless_flag in ("--headless=new", "--headless"):
                try:
                    with tempfile.TemporaryDirectory(prefix="tf_pdf_") as profile_dir:
                        cmd = [
                            browser,
                            headless_flag,
                            f"--user-data-dir={profile_dir}",
                            "--no-first-run",
                            "--no-default-browser-check",
                            "--disable-gpu",
                            "--no-sandbox",
                            "--no-pdf-header-footer",
                            f"--print-to-pdf={pdf_path.resolve()}",
                            html_uri,
                        ]
                        res = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
                        if res.returncode == 0 and pdf_path.exists() and pdf_path.stat().st_size > 0:
                            pdf_written = pdf_path
                            break
                except Exception as exc:
                    print(f"[PDF warning] {Path(browser).name} ({headless_flag}): {exc}", file=sys.stderr)

    return {"html": html_path, "docx": docx_path, "pdf": pdf_written}


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate formatted HTML/PDF/DOCX consolidated client report.")
    parser.add_argument(
        "--input",
        default=str(BACKEND_DIR / "reports" / "client_300_consolidated_report.json"),
        help="Path to client_300_consolidated_report.json",
    )
    parser.add_argument("--out-dir", default=None, help="Output directory (defaults to input JSON parent dir).")
    args = parser.parse_args()

    inp = Path(args.input).resolve()
    if not inp.exists():
        print(f"Input JSON not found: {inp}", file=sys.stderr)
        sys.exit(1)

    out_dir = Path(args.out_dir).resolve() if args.out_dir else None
    outputs = generate_all(inp, out_dir)
    print(f"HTML : {outputs['html']}")
    print(f"DOCX : {outputs['docx']}")
    print(f"PDF  : {outputs['pdf'] if outputs['pdf'] else 'skipped (Chrome/Edge not found)'}")


if __name__ == "__main__":
    main()
