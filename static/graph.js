"use strict";
const $ = selector => document.querySelector(selector);
const esc = text => String(text).replaceAll("&","&amp;").replaceAll("<","&lt;")
    .replaceAll(">","&gt;").replaceAll('"',"&quot;");
const icons = {
    graph: "M7 9l4-4m2 0 4 4M6 15h12 M9 4h6v5H9zM2 13h6v6H2zm14 0h6v6h-6zM5 13v-2l4-3m10 5v-2l-4-3",
    plus: "M12 5v14M5 12h14",
    note: "M5 3h10l4 4v14H5zM14 3v6h5M9 13h6M9 17h4",
    files: "M8 3h12v15H8zM4 7v14h12M11 8h6m-6 4h4",
    edit: "M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M9 15l1-4 9-9 3 3-9 9z",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    next: "M9 6l6 6-6 6",
    alert: "M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM12 9v5m0 3v.1",
    check: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.5 12l3 3 6-6",
    bell: "M5 10a7 7 0 1 1 14 0q0 4 2 7H3q2-3 2-7M10 20q2 2 4 0M12 2v1",
    van: "M4 17H2V6h13l3 2 4 5v4h-2m-4 0H8m6-11v11m0-5h7M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    dark: "M9 18h5M10 21h4M9 15c0-3-4-3-4-8M8 4a7 7 0 0 1 10 9M2 2l20 20",
    event: "M4 5h16v15H4zM8 3v4m8-4v4M4 10h16",
    branch: "M4 19h3c6 0 4-14 10-14h4m-4-4 4 4-4 4M4 5h3q2 0 3 3m4 8q1 3 3 3h4m-4-4 4 4-4 4",
    undo: "M3 10a9 9 0 1 1 2 8m-2-14v6h6",
    close: "M5 5l14 14M5 19 19 5",
    loop: "M4 10a8 8 0 0 1 14-3l2 3m0-6v6h-6m6 4a8 8 0 0 1-14 3l-2-3m0 6v-6h6",
    spark: "M10 4q0 8 8 9-8 1-8 9-1-8-9-9 8-1 9-9M19 2v6m-3-3h6",
    copy: "M8 8h12v13H8zM4 16V3h11",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
    folder: "M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"
};
const icon = name => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
document.querySelectorAll("[data-icon]").forEach(el => el.outerHTML = icon(el.dataset.icon));

function node(name, demo) {
    const info = demo && new Map([
        ["Bell", ["bell", "Yard bell rings"]], ["Bell 1", ["bell", "First ring"]],
        ["Bell 2", ["bell", "Second ring"]], ["Van", ["van", "Blue van leaves"]],
        ["Blackout", ["dark", "Lights go out"]]
    ]).get(name);
    const symbolFor = /bell|alarm|siren/i.test(name) ? "bell" :
        /van|truck|vehicle|car\b|train/i.test(name) ? "van" :
        /blackout|power|light/i.test(name) ? "dark" :
        /collision|crash|shot|iceberg|police/i.test(name) ? "alert" :
        /phone|call|signal|report/i.test(name) ? "note" : "event";
    const [symbol, caption] = info || [symbolFor, ""];
    return `<div class="node"><span class="tile ${symbol}">${icon(symbol)}</span>
        <div><strong>${esc(name)}</strong>${caption ? `<small>${caption}</small>` : ""}</div></div>`;
}

function badge(edge) {
    const label = `${edge.conflict?"Order conflict · ":""}${edge.ids.join(", ")} · ${edge.start} before ${edge.end}`;
    return `<button class="edge ${edge.conflict ? "red" : ""} ${edge.ids.length > 1 ? "multi" : ""}" data-ids="${esc(edge.ids.join(" "))}"
        title="${esc(label)}" aria-label="Inspect ${esc(label)}">${esc(edge.ids.join(" "))}</button>`;
}

// Draw each event once. Arrows with overlapping vertical spans get separate lanes.
function branches(canvas, edges, demo) {
    const names = [...new Set(edges.flatMap(e=>[e.start,e.end]))];
    const lanes = [];
    const paths = edges.map(edge=>{
        const i=names.indexOf(edge.start), j=names.indexOf(edge.end);
        const lo=Math.min(i,j), hi=Math.max(i,j);
        let lane=lanes.findIndex(spans=>spans.every(([a,b])=>hi<a || lo>b));
        if(lane<0) lane=lanes.push([])-1;
        lanes[lane].push([lo,hi]);
        return {edge,i,j,lane};
    });
    const width=Math.max(142,Math.min(310,canvas.clientWidth-70-lanes.length*72));
    canvas.innerHTML = '<div class="network" tabindex="0" aria-label="Event graph. Scroll for more connections."><div class="routes">'+
        names.map(name=>node(name,demo)).join("")+'</div></div>';
    const root=canvas.querySelector(".routes");
    root.style.width=(width+76+lanes.length*72)+"px";
    root.style.setProperty("--w",width+"px");
    const nodes=[...root.children];
    const center=i=>nodes[i].offsetTop+nodes[i].offsetHeight/2;
    const ports=names.map((_,i)=>paths.filter(p=>p.i===i||p.j===i));
    const y=(i,p)=>center(i)+(ports[i].indexOf(p)-(ports[i].length-1)/2)*8;
    let lines="",buttons="";
    for(const p of paths){
        const {edge,i,j,lane}=p;
        const x=width+14, bend=x+56+72*lane, a=y(i,p), b=y(j,p);
        const color=edge.conflict?"#c84539":"#177564";
        lines+='<path fill="none" stroke="'+color+'" stroke-width="2.5" d="M'+x+' '+a+' H'+bend+' V'+b+' H'+(x+4)+' l10 -6 m-10 6 l10 6"/>';
        buttons+='<div class="position" style="left:'+bend+'px;top:'+((a+b)/2)+'px">'+badge(edge)+'</div>';
    }
    root.insertAdjacentHTML("beforeend",'<svg class="lines" width="100%" height="100%" aria-hidden="true">'+lines+'</svg>'+buttons);
}

function drawGraph(result, demo) {
    const canvas = $("#canvas");
    const {path, edges, conflict} = result;
    const names = conflict ? path.slice(0,-1) : path;
    const chain = names.length >= 2 && names.length <= 4 && edges.length === path.length-1 &&
        path.slice(1).every((end,i) => edges.some(e => e.start === path[i] && e.end === end));
    if (!edges.length || !chain || names.some(n => n.length>10) || edges.some(e=>e.ids.length>2)) {
        if (edges.length) return branches(canvas,edges,demo);
        canvas.innerHTML = `<div class="empty">${icon("graph")}<p>Approve an event pair to see its order.</p>
            <button data-act="review">Review claims</button></div>`;
        return;
    }
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const narrow = width < 560;
    const w = narrow ? Math.min(146,width*.355,(width-94)/2) : Math.min(206,width*.32);
    const h = narrow ? 88 : 80;
    const mid = width/2, half = height/2;
    const x = Math.max(w/2+10,width*.208);
    // Keep a full arrowhead visible above and below the vertical source labels.
    const y = names.length === 4 ? Math.min(height*.246,(height-h-86)/2) : height*.246;
    const right = width-x, bottom = height-y;
    const triangle = names.length === 3;
    let points;
    if (triangle) points = [[mid,y],[right,bottom],[x,bottom]];
    else if (names.length === 4) points = [[x,y],[right,y],[right,bottom],[x,bottom]];
    else points = [[x,half],[right,half]];
    canvas.innerHTML = `<div class="drawing ${names.length === 4 ? "four" : ""}" style="--w:${w}px;--h:${h}px">
        <svg class="lines" width="100%" height="100%" aria-hidden="true"></svg>
        ${points.map(([a,b],i) => `<div class="position" style="left:${a}px;top:${b}px">${node(names[i],demo)}</div>`).join("")}</div>`;
    if ([...canvas.querySelectorAll(".node strong")].some(el=>el.offsetHeight>32 || el.scrollWidth>el.clientWidth))
        return branches(canvas,edges,demo);
    const svg = canvas.querySelector(".lines");
    const color = conflict ? "#c84539" : "#177564";
    svg.innerHTML = `<defs><marker id="tip" markerWidth="10" markerHeight="10" refX="8" refY="5"
        orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L10 5L0 10Z" fill="${color}"/></marker></defs>`;
    edges.forEach(edge => {
        const i = names.indexOf(edge.start), j = names.indexOf(edge.end);
        const [a,b] = points[i], [c,d] = points[j];
        let line;
        if (triangle && i === 0) {
            line = `M${a+w/2} ${b} Q${c} ${b} ${c} ${d-h/2-5}`;
        } else if (triangle && j === 0) {
            line = `M${a} ${b-h/2} Q${a} ${d} ${c-w/2-5} ${d}`;
        } else if (b === d && names.length === 2 && conflict) {
            const sign = Math.sign(c-a);
            line = `M${a} ${b-sign*h/2} C${a} ${b-sign*half*.83} ${c} ${d-sign*half*.83} ${c} ${d-sign*(h/2+5)}`;
        } else if (b === d) {
            const sign = Math.sign(c-a);
            line = `M${a+sign*w/2} ${b} H${c-sign*(w/2+5)}`;
        } else {
            const sign = Math.sign(d-b);
            line = `M${a} ${b+sign*h/2} V${d-sign*(h/2+5)}`;
        }
        svg.insertAdjacentHTML("beforeend", `<path d="${line}" stroke="${color}" fill="none" stroke-width="2.3" marker-end="url(#tip)"/>`);
        const curve = svg.lastElementChild;
        const point = curve.getPointAtLength(curve.getTotalLength()/2);
        svg.parentElement.insertAdjacentHTML("beforeend", `<div class="position" style="left:${point.x}px;top:${point.y}px">${badge(edge)}</div>`);
    });
}
