# KneeAlign task acceptance contract — v2.1

## Objective
- Intended outcome: audit the existing static assessment app, correct demonstrable software defects, preserve the reference curve and TFA algorithm.
- Scope: state isolation, input validation, record persistence, export safety, asynchronous AI failure handling, admin controls and responsive interactions. No clinical validation, diagnosis recommendations changes, external uploads, or patient data.
- Deliverables: index.html patch plus reproducible tests and evidence.
- Target runtime: JavaScript-enabled desktop/mobile browsers; manual mode remains independent of optional MediaPipe import.
- Stop: software checks pass locally; real-browser, hardware and clinical checks remain explicit release gates.

## Acceptance gates
| ID | Observable criterion | Verification method | Evidence | Status |
|---|---|---|---|---|
| A1 | Core numeric calculations and mock manual/AI measurement state; age within existing reference curve; reject degenerate/out-of-frame landmarks | Node VM / DOM / MediaPipe mocks | tests/unit.cjs; tests/after-unit.json | PASS (mock scope) |
| A2 | Invalid file, model failure, cancelled AI, stale identity and storage failure do not produce successful-looking results | Node VM controlled negative tests | tests/unit.cjs; tests/after-unit.json | PASS (mock scope) |
| A3 | Report string encoding; save/delete storage protections; CSV escaping; search cursor and X-ray compare listeners | Node VM DOM and Blob mocks, synthetic data | tests/unit.cjs; tests/after-unit.json | PASS (mock scope) |
| A4 | Real desktop/mobile workflow, browser rendering, native camera/album, PNG canvas report and actual CSV spreadsheet opening | Playwright real browser and device | tests/browser.cjs | NOT RUN |
| A5 | Actual MediaPipe loading, inference and browser GPU support | real engine and permissible test images | no real browser/model runtime | NOT RUN |
| A6 | Clinical validity, reference data provenance and evidence for screening/treatment advice | independent clinical review and validation | numeric formulas unchanged; no claim | NOT RUN |

## Handoff
- Before: 5 passed, 11 failed against baseline using synthetic Node tests; some failures indicate newly required guards absent.
- After: 16 passed, 0 failed under the same controlled test harness; JS syntax passes.
- Remaining release gates: real desktop/mobile browser absent in current environment (launcher present, underlying executable missing). Browser script included for later real validation. This audit does not establish clinical safety/accuracy.
- Storage: original malformed/legacy records must be backed up before remediation; the app refuses to overwrite unrecognized formats.
