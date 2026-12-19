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

// During a staggered deployment the previous API returns only the first loop.
// Reconstruct the missing metadata from its bounded set of approved edges.
function completeLegacyReview(result) {
    if (Array.isArray(result.loops)) return;
    const {edges,path} = result;
    if (edges.length>8) throw new Error("Unexpected graph size");
    const names = [...new Set(edges.flatMap(e=>[e.start,e.end]))];
    for (const e of edges) e.conflict=false;
    result.loops=[];
    function visit(nodes,links,first) {
        for (const e of edges) {
            if (e.start!==nodes.at(-1)) continue;
            if (e.end===nodes[0]) {
                result.loops.push([...nodes,e.end]);
                for (const link of [...links,e]) link.conflict=true;
            } else if (names.indexOf(e.end)>first && !nodes.includes(e.end)) {
                visit([...nodes,e.end],[...links,e],first);
            }
        }
    }
    names.forEach((name,i)=>visit([name],[],i));
    result.conflict=!!result.loops.length;
    result.partialOrder=!result.conflict && path.slice(1).some((end,i)=>
        !edges.some(e=>e.start===path[i] && e.end===end));
}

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
            if (path==="/review") Object.values(result).forEach(completeLegacyReview);
            return result;
        }
        if (response.status===429 && path==="/suggest") {
            if (!result.retryAfter) {
                error.textContent="The shared AI limit was reached. A slot may take up to an hour. Review manually in the meantime.";
                form.querySelector("#analyze").disabled=true;
                form.querySelector("#analyze").textContent="AI limit reached";
                return;
            }
            limitedUntil = Date.now()+1000*result.retryAfter;
            refreshLimit(form);
            return;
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

let limitedUntil = 0;
function refreshLimit(form) {
    const button = form.querySelector("#analyze");
    if (!button || !form.isConnected) return;
    const remaining = limitedUntil-Date.now();
    button.disabled = remaining>0;
    if (remaining>0) {
        button.textContent = "AI slot expected at "+new Date(limitedUntil).toLocaleTimeString();
        form.querySelector(".error").textContent = "The 12 hourly AI attempts are shared by all visitors. Your draft is intact. Review manually or wait for the next slot.";
        setTimeout(()=>refreshLimit(form),remaining+100);
    } else {
        button.textContent = "Analyze with AI";
        form.querySelector(".error").textContent = "";
    }
}

// Keep event identity a reviewer decision. Never collapse nicknames silently.
function aliasChoices(form) {
    const inputs=[...form.querySelectorAll("input[list]")];
    const box=form.querySelector("#aliases");
    const distinct=new Set();
    const tokens=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(w=>!["the","a","an","was","is","at","in","of","on"].includes(w))||[];
    const refresh=()=>{
        const names=[...new Set(inputs.map(i=>i.value.trim()).filter(Boolean))];
        box.replaceChildren();
        for(const [idx,a] of names.entries()) for(const b of names.slice(idx+1)){
            const x=tokens(a), y=tokens(b), key=JSON.stringify([a,b]);
            if (distinct.has(key) || !x.length || !y.length || a.toLowerCase()===b.toLowerCase()) continue;
            if (!(x.every(w=>y.includes(w)) || y.every(w=>x.includes(w)))) continue;
            const row=document.createElement("p");
            row.textContent="Do “"+a+"” and “"+b+"” refer to the same occurrence? ";
            for (const merge of [true,false]){
                const button=document.createElement("button");
                button.type="button";
                button.textContent=merge?"Merge as “"+a+"”":"Keep separate";
                button.onclick=()=>{
                    if(merge){
                        for(const field of inputs) if(field.value.trim()===b){
                            field.value=a;
                            field.closest(".row").querySelector("input[type=checkbox]").checked=false;
                        }
                        editing=true;
                        form.dispatchEvent(new Event("input"));
                        form.querySelector(".error").textContent="Check the updated rows and tick Include again.";
                    }else distinct.add(key);
                    refresh();
                };
                row.append(button);
            }
            box.append(row);
        }
    };
    inputs.forEach(el=>el.addEventListener("input",refresh));
    refresh();
}

// Suggest one extra relationship only for a pair of simple, explicit clock readings.
// It stays unchecked. The reviewer must verify day, zone and event identity.
function clockHint(sources) {
    const found=[];
    for (const [id,text] of entries(sources)){
        const m=text.trim().match(/^(.+?)\s+at\s+(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])\.?m\.?(.*)$/i);
        if (!m || /\b(before|after|not|around|about|yesterday|tomorrow|possibly|maybe)\b/i.test(m[1])) continue;
        found.push({id,name:m[1].replace(/^the /i,""),time:(+m[2]%12+(m[4].toLowerCase()==="p"?12:0))*60+Number(m[3]||0),rest:m[5].trim()});
    }
    if (found.length!==2 || found[0].time===found[1].time) return;
    const single=found.find(f=>!f.rest);
    if (!single || found.some(f=>f.name.length>100)) return;
    const other=found.find(f=>f!==single);
    const relation=other.rest.match(/^,?\s*(before|after)\s+(?:the )?(.+?)\.?$/i);
    if (other.rest && (!relation || relation[2].toLowerCase()!==single.name.toLowerCase())) return;
    const explicit = relation && (relation[1].toLowerCase()==="before" ?
        [other.name,single.name] : [single.name,other.name]);
    return {id:single.id,ids:found.map(f=>f.id),pair:found.sort((a,b)=>a.time-b.time).map(f=>f.name),
        other:other.id,explicit};
}

function draft(isNew, pending) {
    const starting = pending || (isNew ? {name:"", sources:{S1:"", S2:""}} : current);
    const size = Object.keys(starting.sources).length;
    const statements = Array.from({length:8}, (_, index) => {
        const id = "S" + (index + 1);
        const title = !isNew && current.demo && roles[id] ? roles[id] : "Statement " + (index + 1);
        return `<label class="statement" ${index >= size ? "hidden" : ""}>
            <span class="id">${id}</span> ${title}
            <textarea id="quote-${id}" maxlength="400" rows="2" ${index >= size ? "disabled" : ""} required>${esc(starting.sources[id] || "")}</textarea>
        </label>`;
    }).join("");
    show(isNew ? "New case" : "Edit statements", `
        <form id="draft-form">
          <fieldset>
            <div class="fields"><label>Case name<input id="name" maxlength="50" required ${isNew?"":"readonly"} value="${esc(starting.name)}"></label>
              <label>Statements<select id="size">${[2,3,4,5,6,7,8].map(n =>
                  `<option ${size === n ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
            ${isNew?"":"<p>Edits create a draft. Reducing the count removes the last rows from the draft only.</p>"}
            <p class="hint">Use fictional data only. Write one event order per statement, such as “The train stopped before the doors opened.” Dates are optional. Use one event pair per row. Two explicit “at 10 pm” style times can suggest an order for you to verify. Dates, zones and locations are not checked.</p>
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
    $("#size").onchange = event => {
        document.querySelectorAll(".statement").forEach((label, index) => {
            label.hidden = index >= Number(event.target.value);
            label.querySelector("textarea").disabled = label.hidden;
        });
    };
    const form = $("#draft-form");
    if (limitedUntil>Date.now()) refreshLimit(form);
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
        if (event.submitter?.id==="analyze") {
            const multiple = entries(sources).find(([,s])=>(s.match(/\b(before|after|then)\b/gi)||[]).length>1);
            if (multiple) {
                form.querySelector(".error").textContent=multiple[0]+" has multiple order words. Split A then B then C into two rows: A before B, and B before C. No AI request was sent.";
                return;
            }
            if (limitedUntil>Date.now()) return;
            if ((isNew || !same(sources,sample.sources)) && !window.confirm("Only fictional practice statements may be sent to Adaption Labs. Confirm these contain no real case details or personal data.")) return;
        }
        const draftCase = {name, sources, demo:!isNew && current.demo, mode:"Manual review"};
        if (event.submitter?.id === "analyze") {
            const button = $("#analyze");
            button.textContent = "Analyzing…";
            const result = await postCase("/suggest", sources, form);
            if (limitedUntil>Date.now() || button.disabled) return;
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
    const clock = clockHint(item.sources);
    if (clock && item!==current && !proposals[clock.id]) {
        proposals={...proposals,[clock.id]:clock.pair};
        // The literal time comparison must not inherit a reversed model suggestion.
        if (clock.explicit && !proposals[clock.other]) proposals[clock.other]=clock.explicit;
    }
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
            ${!isNew && base.sources[id] && text !== base.sources[id] ? `<p class="prior">Original · ${esc(base.sources[id])}</p>` : ""}
            ${quote(text)}
            ${clock?.id===id ? `<p class="advice">Time comparison from ${clock.ids.join(" and ")}. Only include if both times refer to the same day and time zone. Check that the event names match the other rows.</p>` : ""}
            ${!first ? '<p class="hint">Needs clarification · Enter both events to include this statement.</p>' : ""}
            <div class="fields"><label>Earlier<input id="first-${id}" list="events" maxlength="100" value="${esc(first)}"></label>
            <label>Later<input id="last-${id}" list="events" maxlength="100" value="${esc(last)}"></label></div>
        </div>`;
    }).join("");
    show("Review claims", `<p class="hint">${item !== current && item.mode === "AI-assisted review" ? "AI suggestions · " : ""}Check the order against each quote. Use the same name for the same event. Include only claims you’ve checked.</p>
        <datalist id="events">${names.map(name=>`<option value="${esc(name)}"></option>`).join("")}</datalist>
        <form id="claims-form"><fieldset>${rows}
        <div id="aliases" aria-live="polite"></div>
        <div class="error" role="alert"></div>
        <div class="buttons">
           <button id="apply" class="primary" type="submit">Apply review</button>
           <button id="back" type="button">Edit statements</button>
        </div></fieldset></form>`);
    editing = item !== current;
    let changedClaims = false;
    const form = $("#claims-form");
    aliasChoices(form);
    form.oninput = () => { changedClaims = true; };
    $("#back").onclick = () => {
        if (!changedClaims || discardEdits()) draft(isNew, item);
    };
    form.onsubmit = async event => {
        event.preventDefault();
        if (form.hasAttribute("aria-busy")) return;
        if ($("#aliases").children.length) {
            $("#aliases").scrollIntoView({block:"center"});
            form.querySelector(".error").textContent="Review similar event names before applying.";
            return;
        }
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
        if (!Object.keys(pairs).length) {
            form.querySelector(".error").textContent="No claims selected. Check each pair and tick Include for at least one statement.";
            return;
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
        const updated = {name, sources, demo, mode, results, drafts, clock};
        if (isNew) base = updated;
        switchTo(updated);
    };
}

function note() {
    const sim = scenario!=="review";
    const saved = current.notes?.[scenario] || {};
    const stamp = new Date().toISOString();
    show(sim?"Scenario note":"Review note", `<p class="hint">${sim?"Hypothetical only · "+esc(scenarioLabel()):"Reviewed claims"} · ${esc(saved.date || stamp)}</p><label>Reviewer initials (optional)<input id="reviewer" maxlength="40"></label><label>Decision<select id="decision">
        <option>Leave open</option><option>Follow up</option><option>Dismiss</option>
        </select></label>
        <label>Reason (optional)<textarea id="reason" rows="2" maxlength="400"></textarea></label>
        <label>Case memo<textarea readonly id="memo" rows="10"></textarea></label>
        <div class="buttons"><button id="save-note" class="primary">Save to case</button>
        <button id="copy">${icon("copy")}Copy</button>
        <button id="download">${icon("download")}Download</button></div>
        <p class="hint" role="status" id="note-status">Save keeps this review in this tab across reloads until you replace it or close the tab. Download a copy to keep it.</p>`);
    $("#reviewer").value = saved.reviewer || "";
    $("#decision").value = saved.decision || "Leave open";
    $("#reason").value = saved.reason || "";
    const memo = $("#memo");
    function update() {
        const lines = entries(current.sources).map(([id, text]) => {
            const pair = active().pairs[id];
            const originalQuote = amended(id) && base.sources[id] ? "Original · " + base.sources[id] + "\n" : "";
            return id + " · " + (pair ? pair.join(" → ") : omitted(id)) + "\n" + originalQuote + text + "\n";
        });
        memo.value = [
            current.name + " · Fictional practice only · " + current.mode,
            "Export prepared · "+stamp,
            "Reviewer · "+($("#reviewer").value.trim() || "Unspecified"),
            sim ? "HYPOTHETICAL · "+scenarioLabel()+"\nReviewed baseline · "+pathText(current.results.review) : "Reviewed claims",
            current.clock ? "Verify clock times in "+current.clock.ids.join(" and ")+". Same day and time zone required." : "",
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
    $("#reviewer").oninput = $("#decision").onchange = $("#reason").oninput = update;
    $("#save-note").onclick = () => {
        current.notes ||= {};
        current.notes[scenario]={date:stamp,reviewer:$("#reviewer").value,decision:$("#decision").value,reason:$("#reason").value};
        dialog.close();
        $("#saved").textContent = remember() ? "Note saved in this tab. Download a copy before replacing the case." : "Storage unavailable. Download this note before reloading.";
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
        link.download = "Veritas-"+current.name.replace(/[^a-z0-9_-]+/gi,"-")+"-"+scenario.replace(":","-")+"-"+stamp.replace(/[:.]/g,"-")+".txt";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
}
