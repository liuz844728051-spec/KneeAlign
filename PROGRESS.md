# KneeAlign progress and recovery log — v2.1

## Current status
- Task: full software audit and targeted fixes.
- Current milestone: local Node controlled regression complete; browser and clinical validation outstanding.
- Base commit: 47cff825ffef5b526fa8d3402676f7fa9974ce12
- Base index blob: 1a2146eacdf67e847fd9e6f02baa1a2bb02507d6
- Candidate index blob: 61dba0f2d4a61a58897b8c2919cc90dec504e3f2
- No patient data, external uploads or actual AI inference in tests.
- Next action: rerun real-browser/device gates when runtime is available, then review clinical claims separately.

## Evidence log
| Workstream | Findings and changes | Evidence |
|---|---|---|
| Baseline | Static CDN dependency could block startup; invalid age/landmarks, stale patient identity, async cancel, unsafe report markup and CSV, storage error feedback, search focus and X-ray toggle deficiencies identified | tests/baseline-unit.json |
| Implementation | Lazy AI import with timeout/cancellation; explicit age and coordinate guard; reset identity; escaped report names, formula-safe quoted CSV, honest local storage errors, preserve malformed storage, corrected search and X-ray event handlers | index.html |
| Controlled QA | Node VM actual script functions with mocks: baseline 5/16; patched 16/16. JS syntax checked. | tests/unit.cjs; tests/after-unit.json |
| Real browser | Chromium executable unavailable; no fabricated screenshots or UI verification. | tests/browser.cjs (not executed to completion) |
| Clinical | TFA calculation, normative table and interpretation unchanged; treatment advice and clinical accuracy need external evidence and physician review. | NOT RUN |
