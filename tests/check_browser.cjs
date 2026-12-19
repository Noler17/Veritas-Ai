// Run against a local instance. Intercept all extraction requests, even with credentials set.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function check(browser, width, height) {
    const mobile = width < 900;
    const page = await browser.newPage({
        viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: "reduce"
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    let requests = 0;
    await page.route("**/suggest", route => {
        requests++;
        return route.fulfill({ status: 503, json: { error: "Offline" } });
    });
    const find = selector => page.locator(selector);
    const press = selector => mobile ? find(selector).tap() : find(selector).click();
    const path = async expected => {
        await find("dialog").waitFor({ state: "hidden" });
        assert.equal(await find(".path").innerText(), expected);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        for (const edge of await find(".edge").all()) {
            assert.ok(await edge.evaluate(button => {
                const a = button.getBoundingClientRect();
                return [...document.querySelectorAll(".node")].every(node => {
                    const b = node.getBoundingClientRect();
                    return a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
                });
            }), "Source label overlaps an event");
        }
    };
    await page.goto("http://127.0.0.1:" + Number(process.argv[2] || 5070));
    const loop = "Bell → Van → Blackout → Bell";
    await path(loop);
    await press('.edge[data-ids="S3"]');
    assert.match(await find("dialog q").innerText(), /lights went out before the yard bell rang/);
    await press('dialog [data-scenario="later:S3"]');
    await path("Bell 1 → Van → Blackout → Bell 2");
    await press("#note");
    assert.match(await find("#memo").inputValue(), /HYPOTHETICAL/);
    await press("#save-note");
    page.once("dialog", prompt => prompt.accept());
    await page.reload();
    await path("Bell 1 → Van → Blackout → Bell 2");
    await press("#comparison button");
    await path(loop);
    await press("#note");
    await find("#decision").selectOption("Follow up");
    const download = page.waitForEvent("download");
    await press("#download");
    const memo = require("node:fs").readFileSync(await (await download).path(), "utf8");
    assert.ok(memo.includes(loop) && memo.includes("Follow up") && memo.includes("S3"));
    await press("#save-note");
    assert.match(await find("#saved").innerText(), /Note saved/);
    await press('.tools [data-act="review"]');
    await press("#include-S3");
    await press("#apply");
    await path("Bell → Van → Blackout");
    await press('.tools [data-act="review"]');
    assert.equal(await find("#first-S3").inputValue(), "Blackout");
    assert.equal(await find("#include-S3").isChecked(), false);
    await page.keyboard.press("Escape");
    await press("#comparison button");
    await path(loop);

    page.once("dialog", prompt => prompt.dismiss());
    await press("#new");
    assert.equal(await find("dialog").isVisible(), false);
    page.once("dialog", prompt => prompt.accept());
    await press("#new");
    await find("#name").fill("Depot");
    await find("#quote-S1").fill("  ");
    await find("#quote-S2").fill("  ");
    await press("#analyze");
    assert.match(await find(".error").innerText(), /statement/);
    await find("#quote-S1").fill("Rain fell before dawn.");
    await find("#quote-S2").fill("The wind stopped after dawn.");
    await find("#name").press("Enter");
    await find("#claims-form, .error:not(:empty)").waitFor();
    assert.equal(requests, 0, "Pressing Enter on the case name must stay local");
    await press("#back");
    page.once("dialog", prompt => prompt.accept());
    await press("#analyze");
    await find(".error:not(:empty)").waitFor();
    assert.match(await find("#analyze").innerText(), /Retry/);
    assert.equal(requests, 1);
    await press("#manual");
    assert.match(await find("dialog q").first().innerText(), /Rain fell before dawn/);
    await find("#first-S1").fill("Rain");
    await find("#last-S1").fill("Dawn");
    await find("#first-S2").fill("Dawn");
    await find("#last-S2").fill("Wind stopped");
    await press("#include-S1");
    await press("#include-S2");
    await press("#apply");
    await path("Rain → Dawn → Wind stopped");
    await press("#note");
    assert.equal(await find("#decision").inputValue(), "Leave open");
    assert.equal(requests, 1);
    assert.deepEqual(errors, []);
    await page.close();
}

(async () => {
    const channels = process.argv.slice(3);
    for (const channel of channels.length ? channels : ["chrome"]) {
        const browser = await chromium.launch({ channel });
        try {
            for (const [width, height] of [[320,568], [390,844], [768,1024], [1366,768]]) {
                await check(browser, width, height);
                console.log(channel, width, height, "passed");
            }
        } finally {
            await browser.close();
        }
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
