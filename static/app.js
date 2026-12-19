"use strict";
const sample = JSON.parse($("#sample").textContent);
const roles = {S1:"Gate attendant", S2:"Driver", S3:"Loader"};
const original = {...sample, name:"North Yard", demo:true, mode:"Reviewed sample"};
let base = {...original}, current = base, scenario = "review";
const dialog = $("dialog");
let editing = false;
const hasWork = () => !current.demo || current !== base || current.notes || base.notes || base.drafts;
dialog.addEventListener("input", () => { editing = true; });
function discardEdits() {
    return !editing || window.confirm("Discard your unsaved changes?");
}
dialog.addEventListener("cancel", event => {
    if (!discardEdits()) event.preventDefault();
});
window.addEventListener("beforeunload", event => {
    if (hasWork() || (dialog.open && editing)) {
        event.preventDefault();
        event.returnValue = true;
    }
});
const entries = Object.entries;
const pathText = r => {
    if (r.loops?.length) return r.loops.map(loop => loop.join(" → ")).join("\n");
    if (r.partialOrder) return r.edges.map(e => e.start+" → "+e.end).join("\n");
    return r.path.join(" → ") || "No approved pairs";
};
const state = r => r.conflict ? (r.loops?.length > 1 ? r.loops.length+" loops" : "Order conflict") : r.partialOrder ? "Partial order" : r.path.length ? "One possible order" : "Needs clarification";
const active = () => current.results[scenario];
const pairText = pair => pair ? pair.map(esc).join(" → ") : "Needs clarification";
const sourceName = id => current.demo && roles[id] ? roles[id] : "Statement " + id.slice(1);
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const isSample = () => current.demo && same(current.sources,sample.sources)
    && same(current.results.review.pairs,sample.results.review.pairs);
const question = () => isSample() ? "Did the loader hear the same bell ring as the attendant, or could there have been two rings?"
    : active().conflict ? `Check ${active().edges.filter(e=>e.conflict).flatMap(e=>e.ids).join(", ")}. Which order can you verify against an independent source?`
    : "Which event identities and timings still need confirmation?";
const quote = text => `<q>${esc(text)}</q>`;
const label = id => `<span class="id">${id}</span> ${esc(sourceName(id))}`;
const amended = id => base.sources[id] !== current.sources[id];


function explanation() {
    if (isSample() && scenario === "review")
        return "Each pair works on its own. If both accounts refer to one ring, the bell would have to ring before itself.";
    if (isSample() && scenario === "later:S3")
        return "Two separate rings make this order possible. Check the bell log for repeated activations.";
    if (active().conflict) return "Each red arrow belongs to a loop. Check the quotes and whether the event names refer to the same occurrence.";
    if (active().partialOrder) return "Only the stated relationships are shown. Other event orders remain open.";
    return active().path.length ? "This is one order consistent with the included claims. Other orders may also fit." :
        "No claims included. Check each source and approve its earlier and later events.";
}

function omitted(id) {
    if (current.results.review.pairs[id]) return "Excluded from scenario";
    return current.drafts?.[id]?.every(Boolean) ? "Not included by reviewer" : "Needs clarification";
}
function scenarioLabel(){
    const [action,id] = scenario.split(":");
    if (!id) return "Reviewed claims";
    return action==="exclude" ? "Excluded "+id : "Split "+current.results.review.pairs[id][action==="later"?1:0]+" in "+id;
}

function render() {
    $("#saved").textContent = "";
    const result = active(), sim = scenario !== "review";
    const rows = entries(current.sources), count = entries(result.pairs).length;
    const partial = count < rows.length;
    const [action,source] = scenario.split(":");
    const changed = current !== base;
    const status = result.conflict ? "red" : count ? "green" : "amber";
    $("#intro").innerHTML = `<div class="case"><h1>${esc(current.name)}</h1>
        <span class="mode">${icon("check")}${esc(current.mode)}</span></div>
        <div class="meta">${current.demo?"Fictional case":"Practice case · Fictional data only"} <b>·</b> ${count} of ${rows.length} statements included</div>
        <div class="tools">
        ${!current.demo ? '<button data-act="sample">North Yard sample</button>' : ""}
        <button data-act="review">${icon("files")}Review claims</button></div>`;
    $("#comparison").innerHTML = sim ? `<div class="compare"><div><strong>Temporary scenario · ${action==="exclude" ? "Excluded "+source : "Split "+esc(current.results.review.pairs[source][action==="later"?1:0])+" in "+source}</strong>
        <div>Reviewed · ${esc(pathText(current.results.review))}</div></div><button data-act="restore">${icon("undo")}Restore</button></div>`
        : changed ? `<div class="compare"><div><strong>${same(base.sources,current.sources)?"Revised claims":"Amended draft"}</strong>
        <div>Original · ${esc(pathText(base.results.review))}</div></div><button data-act="original">${icon("undo")}Restore original</button></div>` : "";
    $("#note").textContent = sim ? "Scenario note" : "Review note";
    $("#status").className = status;
    $("#status").innerHTML = icon(result.conflict ? "alert" : count ? "check" : "alert") + state(result);
    $("#finding").className = status;
    $("#finding").innerHTML = `${partial ? `<div class="partial">${rows.some(([id])=>!result.pairs[id] && omitted(id)==="Needs clarification")?"Needs clarification":"Partial coverage"} · ${count} of ${rows.length} included</div>`:""}
        <div class="path">${icon(result.conflict ? "loop" : "arrow")}${esc(pathText(result))}</div>
        <p>${esc(explanation())}</p>`;
    $("#cards").innerHTML = rows.map(([id,text]) => `<button class="card" data-ids="${id}">
        <span class="witness">${label(id)}${amended(id) ? "<small>Amended</small>" : ""}${icon("next")}</span>
        ${amended(id) && base.sources[id] ? `<span class="prior">Original · ${esc(base.sources[id])}</span>` : ""}
        ${quote(text)}
        <span class="pair ${result.edges.some(e=>e.conflict && e.ids.includes(id))?"cyclic":""}">${result.pairs[id] ? pairText(result.pairs[id]) : omitted(id)}</span></button>`).join("");
    $("#scenario").innerHTML = `<div class="tile">${icon("branch")}</div><div><h2>What if${sim ? " · Temporary scenario" : "?"}</h2>
        <p>${sim ? "Save a scenario note or restore the review. Original statements are unchanged." : esc(question())}</p></div>
        ${sim ? `<button class="primary" data-act="restore">${icon("undo")}Restore</button>` :
        isSample() ? `<button class="primary" data-scenario="later:S3">Test a second ring ${icon("arrow")}</button>` :
        `<button class="primary" data-act="${count ? "scenarios" : "review"}">${count ? "Test a scenario" : "Review claims"} ${icon("arrow")}</button>`}`;
    drawGraph(result,current.demo);
}

function show(title, body) {
    editing = false;
    $("#modal").innerHTML = `<div class="dialogHead"><h2 id="dialogTitle" tabindex="-1">${esc(title)}</h2>
        <button class="close" aria-label="Close" data-act="close">${icon("close")}</button></div>${body}`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $("#dialogTitle").focus();
}

function choices(id) {
    if (scenario !== "review") return '<button data-act="restore">Restore review</button>';
    const pair = active().pairs[id];
    if (!pair) return "";
    return `<div class="buttons"><button data-scenario="exclude:${id}">Exclude ${id}</button>
        ${["earlier","later"].map((part,i) => current.results[part+":"+id] && !/\b(collision|impact|crash|death)\b/i.test(pair[i]) ?
        `<button class="primary" data-scenario="${part}:${id}">${icon("branch")}${isSample() && id==="S3" && i===1?"Test a second ring":"Split "+esc(pair[i])+" in "+id}</button>` : "").join("")}</div>`;
}

function inspect(ids) {
    show("Source detail", ids.map(id=>`<div class="row"><div class="witness">${label(id)}</div>
        ${quote(current.sources[id])}<p class="pair">${pairText(active().pairs[id])}</p>
        ${isSample() && id==="S3" ? `<p>${question()}</p>` : ""}${choices(id)}</div>`).join("") +
        `<div class="buttons"><button data-act="edit">Amend statements</button><button data-act="review">Review claims</button></div>`);
}

function switchTo(next, test="review") {
    dialog.close();
    current = next;
    scenario = test;
    render();
    remember();
    $("#graphTitle").tabIndex = -1;
    $("#graphTitle").focus({preventScroll:true});
    window.scrollTo(0,0);
}

document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const {act,ids,scenario:test} = button.dataset;
    if (ids) inspect(ids.split(" "));
    if (test) switchTo(current,test);
    if (act==="close" && discardEdits()) dialog.close();
    if (act==="review") review(current);
    if (act==="edit" || button.id==="edit") draft(false);
    if (button.id==="new" && (!hasWork() || window.confirm("Applying a new case replaces this review and its notes. Continue?"))) draft(true);
    if (button.id==="note") note();
    if (act==="scenarios") show("What if?", entries(active().pairs).map(([id,pair]) =>
        `<div class="row">${label(id)}<p>${pairText(pair)}</p>${choices(id)}</div>`).join(""));
    if (act==="restore") switchTo(current);
    if (act==="original") switchTo(base);
    if (act==="sample") show("Return to North Yard?", '<p>This replaces the current case and its review note.</p><button class="primary" data-act="reset">Open sample</button>');
    if (act==="reset") switchTo(base = {...original});
});

function highlight(event) {
    const target = event.target.closest("[data-ids]");
    document.querySelectorAll("[data-ids]").forEach(el => {
        el.classList.toggle("highlight", !!target && el.dataset.ids.split(" ").some(id=>target.dataset.ids.split(" ").includes(id)));
    });
}
for (const type of ["pointerover","focusin"]) document.addEventListener(type,highlight);
// Only explicitly saved reviews survive a reload in this tab.
const cacheKey = "veritas.saved.v2";
function remember() {
    try {
        if (current.notes || base.notes) {
            sessionStorage.setItem(cacheKey, JSON.stringify({base, draft:current===base?null:current, scenario}));
        } else sessionStorage.removeItem(cacheKey);
        return true;
    } catch { return false; }
}
function restoreSaved(){
    try {
        const saved = JSON.parse(sessionStorage.getItem(cacheKey));
        if (!saved) return;
        base = saved.base;
        current = saved.draft || base;
        scenario = saved.scenario;
        render();
    } catch {
        base = current = {...original};
        scenario = "review";
    }
}
restoreSaved();
new ResizeObserver(()=>drawGraph(active(),current.demo)).observe($("#canvas"));
render();
