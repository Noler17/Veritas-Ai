# Veritas AI · FOR07

[Watch the 86-second demo](Veritas-demo.mp4) · [Get the pitch deck](FOR07-Veritas.pptx)

Veritas helps a reviewer trace impossible event sequences back to the exact fictional statements and test whether a different interpretation resolves the conflict.

**Fictional data only.** Keep real case details, credentials and confidential evidence out of the app. A conflict identifies a question for human review. It cannot determine what happened or assess credibility.

| One ring creates a loop | Two rings allow an order |
| --- | --- |
| ![Bell to Van to Blackout and back to Bell](north-yard.png) | ![Bell 1 to Van to Blackout to Bell 2](second-ring.png) |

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

1. Choose **New case** and supply two to five fictional English statements, up to 400 characters each. Write one strict ordering per statement.
2. Choose **Review manually** or explicitly **Analyze with AI**. Check the earlier and later events against each quote. Use matching names for the same occurrence. Select **Include** for each approved claim and **Apply review**.
3. Click a source to exclude it temporarily or split a shared event. Restore before making a decision. A partial result covers only the included rows.
4. To test an amendment in North Yard, use **Edit & analyze** and change S3 to “The lights went out after the yard bell rang.” Choose manual review, enter Bell then Blackout for S3, include it and apply. **Restore original** returns to the initial case.

A tab holds one case in memory. Applying an amendment replaces the previous draft. Export notes before switching cases or reloading. Decisions belong to a specific review. Reanalysis starts a new review.

## Optional Adaption Labs extraction

The initial case contains pre-reviewed pairs and makes no AI calls. For live suggestions, use a private PowerShell 7 session with an [Adaption account](https://adaptionlabs.ai/app). Set the environment before starting the server. Choose a direct model supporting structured output from your account’s list.

```powershell
$env:ADAPTION_API_KEY = Read-Host 'Adaption key' -MaskInput
$models = Invoke-RestMethod 'https://api.prod.adaptionlabs.ai/api/v1/models' -Headers @{Authorization = "Bearer $env:ADAPTION_API_KEY"}
$models.data.id
$env:ADAPTION_MODEL = Read-Host 'Model ID'
.venv\Scripts\python app.py
```

Only **Analyze with AI** sends the numbered statements to [Adaption Chat Completions](https://docs.adaptionlabs.ai/api/resources/chat/subresources/completions/methods/create). The server requests structured JSON with `store: false`. Pydantic validates the result. Missing or uncertain claims require clarification. If the provider is unavailable, the draft remains editable. The model can reverse an arrow or merge different events. Check every row.

## Reproduce the checks

```powershell
.venv\Scripts\python -m unittest -v
.venv\Scripts\python -m unittest discover -s tests -p check_orders.py
```

- 11 unit and route tests passed, including duplicate support, simulated provider errors, invalid inputs, exclusions and splits.
- Six synthetic cases with manually supplied pairs produced 3/3 expected conflicts, 0/2 false alerts and 1/1 incomplete coverage flags. The ambiguous source was withheld by the test author. North Yard was excluded from these counts.
- The independent check enumerated 1,585 directed edge sets on four event labels with one to five distinct arrows. All 20,449 reviewed and simulated timelines agreed with exhaustive ordering checks.
- Live extraction was unmeasured. No model ID or API key was available in this build session. Mocked responses exercise the client and cannot establish extraction accuracy.

Flask serves the interface and processes approved pairs locally. NetworkX retains every supporting ID per edge, finds one cycle or returns one valid topological order. Disconnected events may have several valid orders. The display uses individual linked pairs for branching or longer graphs. One temporary change can be active at a time.
