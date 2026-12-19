"use strict";

const api = document.documentElement.dataset.api;
const connection = $("#connection");
let waking;
let readyUntil = 0;
function wake() {
    if (Date.now() < readyUntil) return true;
    if (waking) return waking;
    const banner = setTimeout(() => {
        connection.hidden = false;
        connection.textContent = "Starting the analysis server. You can explore North Yard and test scenarios now.";
    }, 1500);
    waking = fetch(api + "/ready", {cache:"no-store", signal:AbortSignal.timeout(90000)})
        .then(async response => {
            if (!response.ok || !(await response.json()).ready) throw new Error();
            readyUntil = Date.now() + 60000;
            connection.hidden = true;
            return true;
        }).catch(() => {
            connection.hidden = false;
            connection.textContent = "Analysis is unavailable. The sample and notes still work. ";
            const retry = document.createElement("button");
            retry.textContent = "Retry connection";
            retry.onclick = () => { connection.hidden = true; wake(); };
            connection.append(retry);
            return false;
        }).finally(() => {
            clearTimeout(banner);
            waking = null;
        });
    return waking;
}
if (api) wake();

async function postCase(path, data, form) {
    const error = form.querySelector(".error");
    error.textContent = "";
    const fields = form.querySelector("fieldset");
    fields.disabled = true;
    form.setAttribute("aria-busy", "true");
    const progress = document.createElement("p");
    progress.className = "hint";
    progress.setAttribute("role", "status");
    error.before(progress);
    try {
        if (api) {
            progress.textContent = "Connecting to the analysis server. Startup can take about a minute.";
            if (!await wake()) throw new Error();
            if (!dialog.open || !form.isConnected) return;
        }
        progress.textContent = path === "/suggest" ? "Checking statements with Adaption Labs…" : "Checking event order…";
        const response = await fetch(api + path, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(data),
            signal: AbortSignal.timeout(90000)
        });
        if (!dialog.open || !form.isConnected) return;
        if (!response.headers.get("content-type")?.includes("application/json")) throw new Error();
        const result = await response.json();
        if (!dialog.open || !form.isConnected) return;
        if (response.ok) {
            if (path === "/suggest" ? !result?.pairs || Array.isArray(result.pairs) ||
                typeof result.pairs !== "object" || entries(result.pairs).some(([id, pair]) =>
                    !Object.hasOwn(data,id) || !Array.isArray(pair) || pair.length !== 2 ||
                    pair.some(name => typeof name !== "string" || !name.trim()))
                : !result?.review?.pairs || !Array.isArray(result.review.edges) ||
                    !Array.isArray(result.review.path)) throw new Error();
            return result;
        }
        error.textContent = result.error || "Review the event names and try again.";
    } catch {
        readyUntil = 0;
        error.textContent = "The server didn’t return a usable response. Please try again.";
    } finally {
        progress.remove();
        fields.disabled = false;
        form.removeAttribute("aria-busy");
    }
}

function draft(isNew, pending) {
    const starting = pending || (isNew ? {name:"", sources:{S1:"", S2:""}} : current);
    const size = Object.keys(starting.sources).length;
    const statements = Array.from({length:isNew ? 5 : size}, (_, index) => {
        const id = "S" + (index + 1);
        const title = !isNew && current.demo ? roles[id] : "Statement " + (index + 1);
        return `<label class="statement" ${index >= size ? "hidden" : ""}>
            <span class="id">${id}</span> ${title}
            <textarea id="quote-${id}" maxlength="400" rows="2" ${index >= size ? "disabled" : ""} required>${esc(starting.sources[id] || "")}</textarea>
        </label>`;
    }).join("");
    show(isNew ? "New case" : "Edit statements", `
        <form id="draft-form">
          <fieldset>
            ${isNew ? `<div class="fields"><label>Case name<input id="name" maxlength="50" required value="${esc(starting.name)}"></label>
              <label>Statements<select id="size">${[2,3,4,5].map(n =>
                  `<option ${size === n ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>` :
              "<p>Edits create a draft. You can restore the original case.</p>"}
            <p class="hint">Use fictional data only. Write one event order per statement, such as “The train stopped before the doors opened.” Dates are optional. Veritas checks order only, not location or clock-time conflicts.</p>
            ${statements}
            <p class="hint">Analyze sends these statements to Adaption Labs. Manual review sends only approved event names and IDs to the Veritas server.</p>
            <div class="error" role="alert"></div>
            <div class="buttons">
              <!-- Implicit submission from the case name must stay local. -->
              <button type="submit" id="manual">Review manually</button>
              <button type="submit" id="analyze" class="primary">${icon("spark")}Analyze with AI</button>
            </div>
          </fieldset>
        </form>`);
    if (isNew) $("#size").onchange = event => {
        document.querySelectorAll(".statement").forEach((label, index) => {
            label.hidden = index >= Number(event.target.value);
            label.querySelector("textarea").disabled = label.hidden;
        });
    };
    const form = $("#draft-form");
    editing = Boolean(pending && pending !== current);
    form.onsubmit = async event => {
        event.preventDefault();
        if (form.hasAttribute("aria-busy")) return;
        const fields = [...form.querySelectorAll("textarea:enabled")];
        const sources = Object.fromEntries(fields.map((field, i) => ["S"+(i+1), field.value]));
        const name = isNew ? $("#name").value.trim() : starting.name;
        if (!name || fields.some(f => !f.value.trim())) {
            form.querySelector(".error").textContent = "Enter a case name and a statement in every field.";
            return;
        }
        const draftCase = {name, sources, demo:!isNew && current.demo, mode:"Manual review"};
        if (event.submitter?.id === "analyze") {
            const button = $("#analyze");
            button.textContent = "Analyzing…";
            const result = await postCase("/suggest", sources, form);
            button.innerHTML = icon("spark") + "Analyze with AI";
            if (!dialog.open || !form.isConnected) return;
            if (!result) {
                button.textContent = "Retry AI analysis";
                form.querySelector(".error").textContent += " Your draft is intact. Retry or choose Review manually.";
                return;
            }
            draftCase.mode = "AI-assisted review";
            review(draftCase, result.pairs, isNew);
        } else {
            // A changed sentence must never inherit an earlier interpretation.
            const retained = isNew ? {} : Object.fromEntries(entries(current.drafts || current.results.review.pairs)
                .filter(([id]) => sources[id] === current.sources[id]));
            review(draftCase, retained, isNew);
        }
    };
}

function review(item, proposals = item.drafts || item.results.review.pairs, isNew = false) {
    const names = [...new Set(Object.values(proposals).flat())];
    const rows = entries(item.sources).map(([id, text]) => {
        const [first, last] = proposals[id] || ["", ""];
        const approved = !isNew && (item === current || item.mode !== "AI-assisted review")
            && same(current.results.review.pairs[id], proposals[id])
            && current.sources[id] === text && first && last;
        return `<div class="row">
            <div class="rowTop"><span class="id">${id}</span>
              <label class="include"><input type="checkbox" id="include-${id}" ${approved ? "checked" : ""}>Include ${id}</label>
            </div>
            ${!isNew && text !== base.sources[id] ? `<p class="prior">Original · ${esc(base.sources[id])}</p>` : ""}
            ${quote(text)}
            ${!first ? '<p class="hint">Needs clarification · Enter both events to include this statement.</p>' : ""}
            <div class="fields"><label>Earlier<input id="first-${id}" list="events" maxlength="50" value="${esc(first)}"></label>
            <label>Later<input id="last-${id}" list="events" maxlength="50" value="${esc(last)}"></label></div>
        </div>`;
    }).join("");
    show("Review claims", `<p class="hint">${item !== current && item.mode === "AI-assisted review" ? "AI suggestions · " : ""}Check the order against each quote. Use the same name for the same event. Include only claims you’ve checked.</p>
        <datalist id="events">${names.map(name=>`<option value="${esc(name)}"></option>`).join("")}</datalist>
        <form id="claims-form"><fieldset>${rows}
        <div class="error" role="alert"></div>
        <div class="buttons">
           <button id="apply" class="primary" type="submit">Apply review</button>
           <button id="back" type="button">Edit statements</button>
        </div></fieldset></form>`);
    editing = item !== current;
    let changedClaims = false;
    const form = $("#claims-form");
    form.oninput = () => { changedClaims = true; };
    $("#back").onclick = () => {
        if (!changedClaims || discardEdits()) draft(isNew, item);
    };
    form.onsubmit = async event => {
        event.preventDefault();
        if (form.hasAttribute("aria-busy")) return;
        const pairs = {};
        const drafts = {};
        const known = new Map();
        for (const id of Object.keys(item.sources)) {
            drafts[id] = ["first","last"].map(part => $("#" + part + "-" + id).value.trim());
            if (!$("#include-"+id).checked) continue;
            const pair = drafts[id].map(value => {
                const key = value.toLowerCase();
                if (!known.has(key)) known.set(key, value);
                return known.get(key);
            });
            if (!pair[0] || !pair[1] || pair[0] === pair[1]) {
                form.querySelector(".error").textContent = id + " needs two distinct event names.";
                return;
            }
            pairs[id] = drafts[id] = pair;
        }
        if (item === current && same(pairs, current.results.review.pairs)) {
            current.drafts = drafts;
            switchTo(current);
            return;
        }
        const results = await postCase("/review", pairs, form);
        if (!results) {
            form.querySelector("#apply").textContent = "Retry review";
            return;
        }
        const {sources, name, demo} = item;
        const mode = item.mode === "Reviewed sample" ? "Manual review" : item.mode;
        const updated = {name, sources, demo, mode, results, drafts};
        if (isNew) base = updated;
        switchTo(updated);
    };
}

function note() {
    if (scenario !== "review") return;
    show("Review note", `<label>Decision<select id="decision">
        <option>Leave open</option><option>Follow up</option><option>Dismiss</option>
        </select></label>
        <label>Reason (optional)<textarea id="reason" rows="2" maxlength="400"></textarea></label>
        <label>Case memo<textarea readonly id="memo" rows="10"></textarea></label>
        <div class="buttons"><button id="save-note" class="primary">Save to case</button>
        <button id="copy">${icon("copy")}Copy</button>
        <button id="download">${icon("download")}Download</button></div>
        <p class="hint" role="status" id="note-status">Saving keeps this note in memory until you reload or replace the case. Download a copy to keep it.</p>`);
    $("#decision").value = decision();
    $("#reason").value = current.reason || "";
    const memo = $("#memo");
    function update() {
        const lines = entries(current.sources).map(([id, text]) => {
            const pair = active().pairs[id];
            const originalQuote = amended(id) ? "Original · " + base.sources[id] + "\n" : "";
            return id + " · " + (pair ? pair.join(" → ") : "Needs clarification") + "\n" + originalQuote + text + "\n";
        });
        memo.value = [
            current.name + " · Fictional case · " + current.mode,
            "Decision · " + $("#decision").value,
            $("#reason").value.trim(),
            "",
            state(active()) + " · " + pathText(active()),
            Object.keys(active().pairs).length + " of " + lines.length + " statements included",
            explanation(), question(), "", ...lines, "",
            "Potential inconsistency only. Findings require human review."
        ].join("\n");
    }
    update();
    $("#decision").onchange = $("#reason").oninput = update;
    $("#save-note").onclick = () => {
        current.decision = $("#decision").value;
        current.reason = $("#reason").value;
        dialog.close();
        $("#saved").textContent = "Note saved for this review. Download it before reloading.";
    };
    $("#copy").onclick = async () => {
        try {
            await navigator.clipboard.writeText(memo.value);
            $("#note-status").textContent = "Copied to clipboard.";
        } catch {
            memo.select();
            $("#note-status").textContent = "Copy the selected text with Ctrl+C or ⌘C.";
        }
    };
    $("#download").onclick = () => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([memo.value], {type:"text/plain;charset=utf-8"}));
        link.download = "Veritas-review.txt";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
}
