// Run python build_site.py first. All network calls stay inside the test.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
    const browser = await chromium.launch({channel:"chrome"});
    try {
        for (const javaScriptEnabled of [false, true]) {
            const page = await browser.newPage({javaScriptEnabled, viewport:{width:390,height:844}});
            const errors = [];
            page.on("pageerror", e => errors.push(e.message));
            let ready = false, checks = 0, requests = 0;
            await page.route("**/*", route => {
                const url = new URL(route.request().url());
                if (url.origin === "https://noler17.github.io") {
                    const file = url.pathname.slice("/Veritas-Ai/".length) || "index.html";
                    return route.fulfill({path:"_site/" + file});
                }
                const headers = {"Access-Control-Allow-Origin":"https://noler17.github.io"};
                if (url.pathname === "/ready") {
                    checks++;
                    if (ready) return route.fulfill({headers,json:{ready:true}});
                    return new Promise(resolve => setTimeout(resolve, 2300)).then(() => route.abort());
                }
                requests++;
                return route.fulfill({headers,contentType:"text/html",body:"Starting..."});
            });
            page.setDefaultTimeout(5000);
            await page.goto("https://noler17.github.io/Veritas-Ai/");
            assert.match(await page.locator("#cards").innerText(), /blue van/);
            if (!javaScriptEnabled) {
                assert.match(await page.locator("#canvas").innerText(), /Bell → Van → Blackout → Bell/);
                continue;
            }
            await page.getByText(/Starting the analysis server/).waitFor();
            await page.click('#scenario [data-scenario="later:S3"]');
            assert.match(await page.locator(".path").innerText(), /Bell 2/);
            await page.click("#comparison button");
            assert.equal(checks,1);
            assert.equal(requests,0);
            await page.getByText("Retry connection").waitFor();
            ready = true;
            await page.getByText("Retry connection").click();
            await page.click("#edit");
            await page.click("#analyze");
            await page.getByText("Retry AI analysis").waitFor();
            assert.equal(requests,1);
            assert.match(await page.locator("#quote-S1").inputValue(), /yard bell/);
            assert.deepEqual(errors,[]);
        }
        console.log("Static HTML, unavailable backend, split, restore, retry and invalid response passed");
    } finally {
        await browser.close();
    }
})().catch(error => {console.error(error); process.exitCode = 1;});
