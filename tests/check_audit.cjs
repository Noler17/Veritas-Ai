// Fictional cases only. All AI requests are intercepted in this test.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try {
  for(const width of [390,1366]) {
    const p=await browser.newPage({viewport:{width,height:845}});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("dialog",d=>d.accept());
    p.setDefaultTimeout(4500);
    let requests=0;
    await p.route("**/suggest",route=>{
        requests++;
        return requests===1 ? route.fulfill({json:{pairs:{S1:["Bell rang","Van left"],S2:["Van left","Yard bell rang"]}}})
           : route.fulfill({status:429,json:{error:"Shared limit",retryAfter:90}});
    });
    await p.goto(process.argv[2]||"http://127.0.0.1:5094/");
    const click=s=>p.click(s), text=s=>p.innerText(s);
    const apply=async()=>{await click("#apply");await p.locator("dialog").waitFor({state:"hidden"})};
    async function start(rows,ai=false){
        await click("#new"); await p.fill("#name","Depot");
        await p.selectOption("#size",String(rows.length));
        for(const [i,r] of rows.entries()) await p.fill("#quote-S"+(i+1),r);
        await click(ai?"#analyze":"#manual");
    }
    async function include(n){for(let i=1;i<=n;i++)await p.check("#include-S"+i)}
    async function manual(rows) {
        await start(rows.map(r=>r.join(" before ")));
        for(const [i,[a,b]] of rows.entries()){
            await p.fill("#first-S"+(i+1),a);await p.fill("#last-S"+(i+1),b);
        }
        await click("#apply");
        assert.match(await text(".error"),/tick Include/);
        await include(rows.length); await apply();
    }
    await manual([["Alarm","Police"],["Police","Alarm"],["Car left","Shots"],["Shots","Car left"]]);
    assert.equal(await p.locator(".edge.red").count(),4);
    assert.match(await text(".path"),/Car left → Shots → Car left/);
    if(process.env.AUDIT_DIR) await p.screenshot({path:process.env.AUDIT_DIR+"/loops"+width+".png",fullPage:true});
    await click('.edge[data-ids="S3"]');await click('[data-scenario="exclude:S3"]');
    assert.equal(await p.locator(".edge.red").count(),2);
    await click("#note");assert.match(await p.inputValue("#memo"),/Excluded from scenario/);
    await p.fill("#reviewer","QA");await p.fill("#reason","Verify both sources");await click("#save-note");
    await p.reload();await click("#note");assert.equal(await p.inputValue("#reviewer"),"QA");
    assert.equal(await p.inputValue("#reason"),"Verify both sources");await p.keyboard.press("Escape");
    await click("#comparison button");
    await manual([["A","B"],["C","D"]]);
    assert.equal(await text(".path"),"A → B\nC → D");
    await click("#edit");await p.selectOption("#size","3");await p.fill("#quote-S3","Lights out before bell");
    await click("#manual");await p.fill("#first-S3","Lights out");await p.fill("#last-S3","Bell");await p.check("#include-S3");await apply();
    assert.equal(await p.locator(".card").count(),3);
    await start(["The shop closed at 10 pm","The robbery happened at 11 pm, before the shop closed."]);
    await include(2);await apply();assert.equal(await p.locator(".edge.red").count(),2);
    await start(["Bell rang before van left","Van left before yard bell rang"],true);
    await click("#aliases button:first-child");await include(2);await apply();
    assert.equal(await p.locator(".edge.red").count(),2);
    const branch=[["Iceberg spotted","Radio message received"],["Radio message received","Ship stopped"],["Ship stopped","Signal"],["Signal","Lifeboat lowered"],["Signal","Alarm"]];
    if (!process.env.LEGACY_API) branch.push(["Alarm","Captain arrived"]);
    await manual(branch);
    assert.equal(await p.locator("#canvas .node").count(),branch.length+1);
    assert.equal(await p.locator(".routes path[stroke-width]").count(),branch.length);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.AUDIT_DIR) await p.screenshot({path:process.env.AUDIT_DIR+"/complex"+width+".png",fullPage:true});
    await start(["A, then B, then C","D before A"],true);
    assert.match(await text(".error"),/Split/);assert.equal(requests,1);
    await p.fill("#quote-S1","A before B");await click("#analyze");
    await p.waitForSelector("#analyze:disabled");
    assert.match(await text("#analyze"),/slot expected/);assert.equal(requests,2);
    assert.deepEqual(errors,[]);console.log(width,"audit passed");await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

