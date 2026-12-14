import assert from "node:assert/strict";
import "./.playwright-env.mjs";
import { mkdtempSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { once } from "node:events";
import { chromium } from "playwright";
import { start } from "./server.mjs";

const port = 8988;
const base = `http://127.0.0.1:${port}/`;
const dir = mkdtempSync(".cache/network-");
const server = start(dir + "/network.sqlite", port);
let browser;
try {
  if (!server.listening) await once(server, "listening");
  const token = randomBytes(24).toString("hex");
  const requestId = randomUUID();
  async function post(action, data, bearer = token) {
    const response = await fetch(base + "api/" + action, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(bearer ? { Authorization: "Bearer " + bearer } : {}),
      },
      body: JSON.stringify(data),
    });
    return { status: response.status, body: await response.json() };
  }
  const create = () =>
    post("create", {
      name: "网络验收",
      motto: "",
      theme: 0,
      requestId,
    });
  const [first, replay] = await Promise.all([create(), create()]);
  assert.equal(first.status, 200);
  assert.equal(replay.status, 200);
  assert.equal(replay.body.id, first.body.id);
  assert.equal(
    (await post("create", { name: "不同内容", motto: "", theme: 0, requestId }))
      .status,
    409,
  );
  const message = {
    id: first.body.id,
    visitor: randomBytes(24).toString("hex"),
    author: "",
    body: "同一份祝福",
    kind: 1,
  };
  assert.equal((await post("send", message, null)).status, 200);
  const duplicate = await post("send", message, null);
  assert([409, 429].includes(duplicate.status));
  assert.equal((await post("tree", { id: first.body.id })).body.items.length, 1);

  browser = await chromium.launch();
  const page = await browser.newPage();
  let timeRequests = 0;
  await page.route("**/*", async (route) => {
    const request = route.request();
    const target = new URL(request.url());
    if (
      (target.pathname === "/api/time" && request.method() === "GET") ||
      (target.origin === new URL(base).origin && target.pathname === "/" && request.method() === "HEAD") ||
      target.hostname === "challenges.cloudflare.com"
    ) {
      if (target.pathname === "/api/time") timeRequests++;
      await route.abort();
      return;
    }
    await route.continue();
  });
  await page.goto(base);
  await page.getByText("网络连接检查", { exact: true }).waitFor({ timeout: 10000 });
  const diagnostics = page.locator(".network-diagnostics");
  await diagnostics.getByText(/GitHub Pages：无法建立连接/).waitFor();
  await diagnostics.getByText(/Pages API：无法建立连接/).waitFor();
  await diagnostics.getByText(/Turnstile：无法加载验证脚本/).waitFor();
  await diagnostics.getByText(/切换到手机移动数据/).waitFor();
  assert.equal(timeRequests, 4);
  await page.unrouteAll({ behavior: "wait" });
  let treeRequests = 0;
  await page.route("**/api/tree", async (route) => {
    treeRequests++;
    await route.abort();
  });
  await page.route("https://challenges.cloudflare.com/**", (route) => route.abort());
  await page.goto(base + "?tree=" + first.body.id);
  await page
    .locator(".network-diagnostics")
    .getByText(/Pages API：HTTP 200/)
    .waitFor({ timeout: 10000 });
  assert(treeRequests >= 3 && treeRequests <= 6);
  const afterFailure = treeRequests;
  await page.waitForTimeout(7000);
  assert.equal(treeRequests, afterFailure);
  await page.unrouteAll({ behavior: "wait" });
  await page.goto(base);
  await page.getByRole("button", { name: "创建我的圣诞树" }).waitFor();
  const createAttempts = [];
  await page.route("**/api/create", async (route) => {
    createAttempts.push(route.request().postDataJSON());
    if (createAttempts.length === 1) {
      const response = await route.fetch();
      await new Promise((resolve) => setTimeout(resolve, 6500));
      try {
        await route.fulfill({ response });
      } catch {
        // The client timeout intentionally aborts this already-processed request.
      }
    } else await route.continue();
  });
  await page.getByRole("button", { name: "创建我的圣诞树" }).click();
  const dialog = page.locator("dialog");
  await dialog.getByLabel("你的昵称").fill("保留草稿");
  await dialog.getByRole("button", { name: "种下圣诞树" }).click();
  await dialog.getByText(/请求超时/).waitFor({ timeout: 10000 });
  assert.equal(await dialog.getByLabel("你的昵称").inputValue(), "保留草稿");
  await dialog.getByRole("button", { name: "种下圣诞树" }).click();
  await dialog.getByText("圣诞树种好啦", { exact: true }).waitFor();
  assert.equal(createAttempts.length, 2);
  assert.equal(createAttempts[0].requestId, createAttempts[1].requestId);
  assert.equal(createAttempts[0].name, createAttempts[1].name);
  const database = new DatabaseSync(dir + "/network.sqlite", { readOnly: true });
  assert.equal(database.prepare("select count(*) n from trees").get().n, 2);
  database.close();
  console.log("PASS: concurrent tree create is idempotent; repeated wish did not duplicate");
  console.log("PASS: GitHub Pages, Pages API, and Turnstile failures are distinguished");
  console.log("PASS: repeated API failure backs off automatic refresh");
  console.log("PASS: form contents survive lost create response; retry reuses request ID");
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  });
}
