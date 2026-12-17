# Statistics and Brain Profile

Statistics answers “what happened over time?” It owns period/game/mode/difficulty filters, daily activity, per-game results and chronological history. Dates come from each saved result's challenge date. Zero-activity days remain visible; averages use actual completed runs, with solve times restricted to successful runs. Daily credits remain distinct from run scores.

Brain Profile answers “what should I practise?” It owns skill bars, measured strengths and evidence-based practice suggestions. Recommendations use outcomes, solver-relative total moves (including undo), hints and sample counts. Missing games are opportunities to build a baseline, not evidence of weakness. Early samples and tied strengths are labelled. Logical reasoning and pattern recognition currently share Rule Hunter evidence; these are game metrics, not scientific cognitive measurements.

Both views use pure selectors in `src/analytics.ts`, deduplicate result IDs, exclude battle results and preserve existing scoring versions. UI components are separate so adding a chart to Statistics does not duplicate it on Brain Profile. No sample records are inserted or existing saved results rewritten.
