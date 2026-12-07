# Deploy Drift Check

Regression-test a tab across two deployments: the old lazy JS fails after V2
replaces V1, so does the app actually recover without losing a draft? This is a
small test harness, not a production Vite plugin or a fix for every client error.

## Try it

- Open `Deploy-Drift-Check-Preview.html` in a browser to try the same controls with
  a simulated deployment. No login, installation, network, or permanent storage.
- For real HTTP/browser behavior, use Node 22.18+.
  Run `node serve.ts`, open http://127.0.0.1:4175, enter test text, click **انتشار نسخهٔ دوم**
  and then **مرحلهٔ بعد**. After recovery, click **مرحلهٔ بعد** again.
- Run `node --test fixture.test.ts` for HTTP and state tests. The checked-in demo
  artifacts are two actual Vite builds of a minimal lazy route, not a deployment
  to a CDN. No production testing or deployment has been carried out.
- To rebuild the demo artifacts, install Vite 8.4.1 locally with
  `npm install --no-save vite@8.4.1`, then run `node build-fixture.mjs`.
  Regenerate the standalone preview with `node serve.ts --offline > Deploy-Drift-Check-Preview.html`.
- For Chromium automation: `python -m pip install playwright`,
  `python -m playwright install chromium`, then `python browser_test.py`.
  Set `CHROMIUM_BIN` to an existing Chromium executable if preferred.
  The test starts its own fixture on port 4175; leave this port free.
  Set `REPORT_PATH` to also write a Markdown report of observed results.

## Recovery rule

Only a confirmed build-version mismatch triggers a reload, and the same target
version is attempted at most once per tab. Save the draft to `sessionStorage`
first; if that fails, don't reload. This demo stores only text entered on its
sample form. Production products need their own policy for what can be stored,
retention and sensitive fields. The test case deliberately removes V1 assets,
rather than relying on a hypothetical caching bug.

[Vite load-error documentation](https://vite.dev/guide/build.html#load-error-handling)
explains why this happens. [vite-plugin-skew-protection](https://github.com/manInit/vite-plugin-skew-protection)
mitigates version skew at deployment; this fixture tests observable behavior
with and without recovery instead of replacing that mitigation.
