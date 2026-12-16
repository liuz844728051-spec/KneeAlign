# KneeAlign regression tests

All inputs are synthetic. No patient records, network writes or actual clinical validation.

## Node checks
`node tests/unit.cjs index.html`

Runs the actual script in a controlled VM with lightweight DOM, storage, Blob, image and AI mocks. The script exits nonzero on failure. The JSON evidence was captured against the original and patched index. It is not a real-browser test.

## Real browser checks (NOT RUN in this audit)
In a local workstation with Node Playwright and its Chromium installed:
`node tests/browser.cjs index.html`
Optional: set `CHROMIUM_EXECUTABLE` to an actual compatible Chromium executable. The browser routes the page content locally and mocks MediaPipe; no external calls are made. Real MediaPipe inference requires separate testing. Optional `SCREENSHOT_PATH` controls saving a synthetic mobile screenshot.

A Chromium launcher existed in the audit environment but its underlying binary was missing. Browser script syntax passes; real UI, actual PNG export, native camera/album, and spreadsheet opening were not verified.
