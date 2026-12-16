import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readdir, readFile, unlink } from "node:fs/promises";

const url = "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "warning") console.log("Warning", m.text().slice(0, 150));
    if (m.type() === "error") errors.push(m.text().slice(0, 220));
  });
  const capture = async (id) => page.screenshot({ path: join(tmpdir(), "maison-" + id + ".png") });
  const checkPage = async (path, title) => {
    await page.waitForURL(url + path, { timeout: 40000 });
    await page.getByRole("heading", { level: 1, name: title }).waitFor();
    await page.waitForTimeout(950);
    const { y, width, client } = await page.evaluate(() => ({
      y: scrollY,
      width: document.documentElement.scrollWidth,
      client: innerWidth,
    }));
    console.log(path, title, { y, width, client });
    assert(width <= client);
    assert(y < 10);
  };
  await page.goto(url + "/projects");
  await checkPage("/projects", "Projects");
  assert.equal(await page.locator("canvas").count(), 0);
  assert.equal(await page.locator(".project").count(), 6);
  await page.locator(".project").first().click();
  await checkPage("/projects/council", "The Council Room");
  await capture("detail");
  await page.getByText("Next project").click();
  await checkPage("/projects/canopy", "Canopy Works");
  await page.getByText("All projects").click();
  await checkPage("/projects", "Projects");
  await page.locator(".mast nav a[href='/']").click();
  await page.waitForSelector('[data-phase="ready"]', { timeout: 60000 });
  await page.locator(".curtain").waitFor({ state: "hidden" });
  await page.getByText("Explore projects").click();
  await page.waitForTimeout(2400);
  await page.locator(".gallery .project").first().click();
  await checkPage("/projects/council", "The Council Room");
  await page.goBack();
  await page.waitForURL(url + "/#work");
  await page.waitForTimeout(1700);
  console.log(
    "Home on back",
    await page.locator("#work").evaluate((el) => el.getBoundingClientRect().top),
  );
  assert.equal(await page.locator("canvas").count(), 1);
  await page.locator(".notes").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Next journal entry" }).click();
  await page.getByText("A table for eight").waitFor();
  await capture("notes");
  await page.getByRole("link", { name: "Read the journal" }).click();
  await checkPage("/journal", "Journal");
  await page.setViewportSize({ width: 360, height: 780 });
  async function menu(path, title) {
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.locator(".mast nav a[href='" + path + "']").click();
    await checkPage(path, title);
  }
  await menu("/services", "Our services");
  await capture("services-mobile");
  await menu("/about", "Maison Aurelle");
  await menu("/projects", "Projects");
  await page.locator(".project").last().click();
  await checkPage("/projects/facade", "Westlight");
  await page.locator(".mast .pill").click();
  await checkPage("/contact", "Contact Maison Aurelle");
  await capture("contact-mobile");
  const invalid = await page.request.post(url + "/api/enquiries", { form: { name: "", email: "bad" } });
  assert.equal(invalid.status(), 400);
  const folder = join(process.cwd(), ".enquiries");
  const before = await readdir(folder).catch(() => []);
  const marker = "local-qa-" + crypto.randomUUID() + "@example.invalid";
  await page.getByLabel("Name", { exact: true }).fill("Form test");
  await page.getByLabel("Email").fill(marker);
  await page.getByLabel("Project type").selectOption({ index: 1 });
  await page.getByLabel("Budget range").selectOption({ index: 1 });
  await page.getByLabel("Project brief").fill("Local form verification");
  const result = page.waitForResponse(url + "/api/enquiries", { timeout: 10000 });
  await page.getByRole("button", { name: "Send enquiry" }).click();
  assert.equal((await result).status(), 201);
  await page.getByText("Thank you for the brief.").waitFor();
  let verified = false;
  for (const file of await readdir(folder)) {
    if (before.includes(file) || !file.endsWith(".json")) continue;
    const target = join(folder, file);
    const record = JSON.parse(await readFile(target, "utf8"));
    if (record.email === marker && record.message === "Local form verification") {
      assert.equal(record.type, "Office fit-out");
      await unlink(target);
      verified = true;
    }
  }
  assert(verified);
  console.log("Validated and cleaned up local enquiry fixture");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
