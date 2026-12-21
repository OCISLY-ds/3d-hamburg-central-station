import { launch, base } from "./lib.mjs";
import assert from "node:assert/strict";
const browser = await launch();
try {
  for (const [width, height] of [
    [1200, 760],
    [390, 800],
  ]) {
    const mobile = width === 390;
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(9000);
    const errors = [],
      fonts = [];
    page.on("request", (request) => {
      if (request.resourceType() === "font")
        fonts.push(new URL(request.url()).origin);
    });
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    const click = (selector) =>
      mobile ? page.tap(selector) : page.click(selector);
    const shot = (name) =>
      page.screenshot({
        path: "/tmp/welcome-" + width + "-" + name + ".jpg",
        quality: 90,
      });
    await page.goto(base + "/");
    await page.waitForSelector("#welcome[open]");
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(fonts, [new URL(base).origin]);
    assert.ok(
      await page.evaluate(() =>
        [...document.fonts].some(
          (f) => f.family.includes("Pixelify Sans") && f.status === "loaded",
        ),
      ),
    );
    const box = await page.locator("#welcome").boundingBox();
    assert.ok(Math.abs(box.x + box.width / 2 - width / 2) < 1);
    assert.ok(Math.abs(box.y + box.height / 2 - height / 2) < 1);
    assert.equal(
      await page.innerText("[data-view=Exterior][aria-pressed=true]"),
      "Außen",
    );
    assert.ok(await page.textContent("#welcomeText span:last-child"));
    await click("#welcomeText");
    assert.match(
      await page.textContent("#welcomeText span:first-child"),
      / GitHub verfügbar\.$/,
    );
    assert.equal(await page.textContent("#welcomeText a"), "GitHub");
    assert.equal(
      await page.getAttribute("#welcomeText a", "href"),
      "https://github.com/yanik-recke/3d-hamburg-central-station",
    );
    assert.equal(await page.getAttribute("#welcomeText a", "target"), "_blank");
    assert.ok(
      await page.evaluate(() => {
        const a = document.querySelector("#welcomeText a");
        a.addEventListener("click", (e) => e.preventDefault(), { once: true });
        a.click();
        return document.getElementById("welcome").open;
      }),
    );
    await shot("intro");
    await click("#welcomeLanguage");
    assert.equal(await page.getAttribute("html", "lang"), "en");
    await click("#advance");
    assert.match(
      await page.textContent("#welcomeText span:first-child"),
      /available on GitHub\.$/,
    );
    assert.equal(await page.textContent("#welcomeText a"), "GitHub");
    assert.equal(
      await page.getAttribute("#welcomeText a", "href"),
      "https://github.com/yanik-recke/3d-hamburg-central-station",
    );
    await shot("intro-en");
    await click("#advance");
    await shot("exterior");
    await page.reload();
    await page.waitForSelector("#settings");
    assert.equal(await page.isVisible("#welcome"), false);
    assert.equal(await page.getAttribute("html", "lang"), "en");
    await click("#settings");
    await click("#language");
    assert.equal(await page.getAttribute("html", "lang"), "de");
    await shot("settings");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await click("#showWelcome");
    assert.equal(await page.innerText("#advance"), "Erkunden ▶");
    await click("#advance");
    await page.waitForSelector("#welcome", { state: "hidden" });
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
