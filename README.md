# Veritas AI · FOR07

[Open Veritas AI](https://noler17.github.io/Veritas-Ai/) · [Watch the 83-second film](https://noler17.github.io/Veritas-Ai/Veritas-demo.mp4) · [Present the slides](https://noler17.github.io/Veritas-Ai/Veritas-pitch.html) · [Download PowerPoint](FOR07-Veritas.pptx)

The narrated film illustrates the North Yard case with an animated version of the interface. [English subtitles](north-yard/subtitles_en.srt) and [credits](north-yard/CREDITS) are available. The browser deck works offline after download. Use the arrow keys, Space or a swipe to advance. Press E to edit and Ctrl+S to save a copy.

Veritas helps a reviewer trace impossible event sequences back to the exact fictional statements and test whether a different interpretation resolves the conflict.

**Fictional data only.** Keep real case details, credentials and confidential evidence out of the app. A conflict identifies a question for human review. It cannot determine what happened or assess credibility.

| One ring creates a loop | Two rings allow an order |
| --- | --- |
| ![Bell to Van to Blackout and back to Bell](north-yard.png) | ![Bell 1 to Van to Blackout to Bell 2](second-ring.png) |

## Try the live demo

Open [North Yard](https://noler17.github.io/Veritas-Ai/), select **S3** on the red loop and choose **Test a second ring**. Select **Restore** to return to the original statements. The sample works while the free Render server starts.

For live extraction, choose **Edit & analyze** and then **Analyze with AI**. Check each proposed event pair against its quote before selecting **Include** and **Apply review**.

## Live AI results

In three fictional cases, Adaption Labs correctly ordered all eight statements with explicit sequences. It left the ninth blank because the witness could not recall which event came first.

| Case | Time to suggestions | Result after review |
| --- | ---: | --- |
| North Yard | 3.22 s | The bell, van and blackout formed a loop. |
| Amended North Yard | 2.08 s | Placing the blackout after the bell allowed a valid order. |
| Platform Seven | 3.17 s | Two statements established an order. The doors and whistle still needed clarification. |

Each time covers one Chrome run from selecting **Analyze with AI** to seeing the review form on GitHub Pages. The sample graph appeared in 0.81 seconds at 390 pixels wide and 0.34 seconds at 1366 pixels wide. These observations cannot predict performance on new cases or during a cold start. We also verified review note downloads for all three cases.

## Run locally

On Windows with dependencies installed, double-click **Start Veritas.cmd** to open a browser on a free local port.

Use Python 3.11 or newer. Tested on Python 3.14. From the project folder in PowerShell run

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python app.py
```

Open [North Yard](http://127.0.0.1:5070/). If the port is busy, run `.venv\Scripts\python -m flask --app app run --port 5086` and open [port 5086](http://127.0.0.1:5086/). Keep the terminal open. Stop with Ctrl+C. Use the local server only.

## Try it in 30 seconds

1. Select **S3** on the graph. Verify the loader’s words. **Exclude S3** leaves a possible order with only two sources. Select **Restore**.
2. Choose **Test a second ring**. Compare the reviewed loop with the new order. The source sentences stay unchanged.
3. **Restore** and open **Review note**. Choose **Follow up** and copy or download the note.

## Review your own example

1. Choose **New case** and supply two to eight fictional English statements, up to 400 characters each. Write one strict ordering per statement. Event names can have up to 100 characters.
2. Choose **Review manually** or explicitly **Analyze with AI**. Check the earlier and later events against each quote. Use matching names for the same occurrence. Select **Include** for each approved claim and **Apply review**.
3. Click a source to exclude it temporarily or split a shared event. Save a separate **Scenario note** to keep the hypothesis distinct from the original review. A partial result covers only the included rows.
4. To test an amendment in North Yard, use **Edit & analyze** and change S3 to “The lights went out after the yard bell rang.” Choose manual review, enter Bell then Blackout for S3, include it and apply. **Restore original** returns to the initial case.

Veritas asks before merging similar names. A shared word alone cannot establish event identity. For other aliases, type matching names in the review form. The clock helper suggests a comparison for two simple times such as “The shop closed at 10 pm” and “The robbery happened at 11 pm, before the shop closed.” Check the day and time zone before including the suggestion. It cannot resolve dates, overnight events, locations or complex narratives.

Saving a note stores the case and its notes in this tab’s session storage so you can reload. Download a copy before changing cases, replacing a draft or closing the tab. Reanalysis starts a new review. Use fictional data only.

## Optional Adaption Labs extraction

The initial case contains pre-reviewed pairs and makes no AI calls.

1. Sign in to [Adaption API keys](https://adaptionlabs.ai/app/settings?tab=api_keys), create a key and copy it once.
2. If there is no `.env` beside `app.py`, copy `.env.example` to `.env`. Paste the key after `ADAPTION_API_KEY=` in `.env` only. Keep that private file off GitHub. You can also use server environment variables, which take precedence.
3. Use a supported [model ID](https://docs.adaptionlabs.ai/inference-stacks/models/) for your account. The example uses `gemma-4-31b-it`.
4. Open **Edit & analyze → Analyze with AI**. Check the returned pairs before approving any rows.

Only **Analyze with AI** sends the numbered statements to [Adaption Chat Completions](https://docs.adaptionlabs.ai/api/resources/chat/subresources/completions/methods/create). The server requests structured JSON with `store: false`. Pydantic validates the result. Missing or uncertain claims require clarification. If the provider is unavailable, the draft remains editable. The model can reverse an arrow or merge different events. Check every row.

## Host on Render

Use the [Render Blueprint](https://render.com/deploy?repo=https://github.com/Noler17/Veritas-Ai) with this revision of `render.yaml`. It creates a free web service with one Gunicorn worker. The sample, manual review and note export work without secrets. Automatic deployments are off.

To enable public extraction, set `ADAPTION_API_KEY` privately in the service environment. Use a separate limited demo key. Anyone with the URL can consume requests. The app allows 12 attempts per rolling hour across all visitors on that worker. Restarts reset the counter, so set a provider spending limit where available. The host never reads the local file.

### Free static demo

Run `python build_site.py` to create the app in `_site/`. The Pages workflow adds the pitch, film and subtitles before publishing to `https://noler17.github.io/Veritas-Ai/`. Deploy this Flask revision on Render first. The hosted API allows that Pages origin for readiness, review and extraction. Local Flask remains same-origin only.

Opening the static page starts a readiness check without submitting statements. The sample, source inspection, scenarios and note export work while the server starts. Custom analysis requires Render. Retry a failed connection from the status message. AI calls never retry automatically.

## Reproduce the checks

```powershell
.venv\Scripts\python -m unittest -v
.venv\Scripts\python -m unittest discover -s tests -p check_orders.py
```

- 18 unit and route tests cover the static build, allowed origin, key isolation, hosted request limits, duplicate support, simulated provider errors, invalid inputs, exclusions, splits, overlapping loops and unrelated events.
- Six synthetic cases with manually supplied pairs produced 3/3 expected conflicts, 0/2 false alerts and 1/1 incomplete coverage flags. The ambiguous source was withheld by the test author. North Yard was excluded from these counts.
- The independent check enumerated 1,585 directed edge sets on four event labels with one to five distinct arrows. All 20,449 reviewed and simulated timelines agreed with exhaustive ordering checks.

### Optional browser regression test

With the app running, use Node.js and Playwright in a second PowerShell window. The example uses port 5070. Substitute the port printed by the launcher and list only installed browsers. The app itself runs without Node.js.

```powershell
npm install --prefix "$env:TEMP\veritas-tests" playwright@1.62.1
$env:NODE_PATH = "$env:TEMP\veritas-tests\node_modules"
node tests/check_browser.cjs 5070 chrome msedge
node tests/check_audit.cjs http://127.0.0.1:5070/
python build_site.py
node tests/check_pages.cjs
```

The test opens isolated browser profiles at widths of 320, 390, 768 and 1366 pixels. It checks the graph, split and restore, note download, partial review and manual entry. It intercepts extraction requests locally and checks that pressing Enter in the case name keeps statements on the device.

Flask processes approved pairs. NetworkX retains every supporting ID and identifies every simple directed cycle in each bounded graph. When the order is underdetermined, the app shows the stated relationships separately. Larger graphs use scrollable connections. One temporary change can be active at a time.
