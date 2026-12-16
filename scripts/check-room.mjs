import { chromium } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 200));
    if (["warning", "error"].includes(msg.type()))
      console.log(msg.type(), msg.location().url, msg.text().slice(0, 1000));
  });
  page.on("response", (res) => {
    if (res.status() >= 400 || /\.(glb|hdr|wasm)$/.test(res.url())) console.log(res.status(), res.url());
  });
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const draw = proto.drawElements;
    window.sample = { draws: 0, frames: 0 };
    proto.drawElements = function (...args) {
      if (this.canvas.isConnected) window.sample.draws++;
      return draw.apply(this, args);
    };
    let previous = 0;
    function frame() {
      if (window.sample.draws > previous) window.sample.frames++;
      previous = window.sample.draws;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForSelector('.backdrop:not([data-phase="loading"])', { timeout: 90000 });
  console.log("phase", await page.locator(".backdrop").getAttribute("data-phase"));
  await page.locator(".curtain").waitFor({ state: "hidden" });
  await page.waitForTimeout(1100);
  const capture = (name) => page.screenshot({ path: join(tmpdir(), "maison-" + name + ".png") });
  async function measure(id) {
    const sample = await page.evaluate(async () => {
      let renders = 0;
      const start = performance.now(),
        { frames } = window.sample;
      while (performance.now() - start < 1500) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        renders++;
      }
      const seconds = (performance.now() - start) / 1000;
      return [Math.round(renders / seconds), Math.round((window.sample.frames - frames) / seconds)];
    });
    console.log(id, "display / WebGL fps", ...sample);
  }
  async function inspect(id, fraction = 0.5) {
    await page.evaluate(
      ({ id, fraction }) => {
        const panel = document.getElementById(id);
        scrollTo(
          0,
          scrollY + panel.getBoundingClientRect().top + panel.offsetHeight * fraction - innerHeight / 2,
        );
      },
      { id, fraction },
    );
    await page.waitForTimeout(1000);
    if (await page.locator("canvas").count())
      await page.waitForSelector("#" + id + " .pin:not(.still)", { timeout: 20000 });
    await capture(id + (page.viewportSize().width < 600 ? "-mobile" : ""));
    await measure(id);
  }
  await page.screenshot({ path: join(tmpdir(), "maison-stage.png") });
  if (await page.locator("canvas").count()) {
    await measure("opening");
    await page.getByRole("button", { name: "Next interior" }).click();
    assert.match(await page.locator(".slide-controls").innerText(), /02/);
    await page.getByRole("button", { name: "Previous interior" }).click();
    await inspect("philosophy");
    const button = page.getByRole("button", { name: "Floor lamp" });
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "false");
    await page.locator(".capabilities").scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Building interiors" }).click();
    await page.waitForTimeout(850);
    await capture("capabilities");
    assert.equal(await page.locator(".capability p:visible").count(), 1);
    await inspect("materials");
    await page.getByRole("button", { name: "Glass" }).click();
    await page.waitForTimeout(950);
    await capture("glass");
    await page.getByRole("button", { name: "Walnut" }).click();
    assert.equal(await page.locator(".lab h2").innerText(), "Walnut");
    const slider = page.getByRole("slider");
    await slider.press("ArrowRight");
    assert((await slider.getAttribute("aria-valuenow")) > 0);
    await inspect("walkthrough");
    await page.waitForTimeout(1200);
    const result = await page.evaluate(async () => {
      const c = document.querySelector("canvas");
      const gl = c.getContext("webgl2");
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const start = performance.now(),
        { frames, draws } = window.sample;
      await new Promise((resolve) => setTimeout(resolve, 6000));
      const elapsed = (performance.now() - start) / 1000;
      return {
        gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        tier: c.dataset.quality,
        resolution: [c.width, c.height],
        frames: window.sample.frames - frames,
        elapsed,
        fps: (window.sample.frames - frames) / elapsed,
        draws: window.sample.draws - draws,
      };
    });
    console.log(result);
    await page.getByRole("button", { name: "Focus" }).click();
    await page.waitForTimeout(1000);
    await capture("focus");
    await inspect("process", 0.78);
    await page.getByRole("button", { name: "Discover" }).click();
    await page.waitForTimeout(800);
    assert.equal(await page.locator(".process h2").innerText(), "Discover");
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    await page.getByText("Explore projects").click();
    await page.waitForTimeout(2300);
    await capture("gallery");
    await measure("gallery");
    console.log(
      "Gallery top",
      await page.locator("#work").evaluate((el) => el.getBoundingClientRect().top),
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1400);
    await page.screenshot({ path: join(tmpdir(), "maison-portrait.png") });
    await inspect("materials", 0.51);
    await inspect("process", 0.79);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector('[data-phase="poster"]');
  console.log("Reduced motion canvas count", await page.locator("canvas").count());
  const staticPage = await browser.newPage({ hasTouch: true, viewport: { width: 360, height: 780 } });
  await staticPage.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : getContext.call(this, type, ...args);
    };
  });
  await staticPage.goto("http://127.0.0.1:3000/");
  await staticPage.waitForSelector('[data-phase="poster"]');
  await staticPage.locator("#walkthrough button").last().click();
  assert.equal(await staticPage.locator(".tour h2").innerText(), "Focus");
  console.log(
    "No WebGL: canvas count",
    await staticPage.locator("canvas").count(),
    "cursor visible",
    await staticPage.locator(".cursor-layer").isVisible(),
    "width",
    await staticPage.evaluate(() => document.documentElement.scrollWidth),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
