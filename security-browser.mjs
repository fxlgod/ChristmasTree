import "./.playwright-env.mjs";
import { chromium } from "playwright";
import { randomBytes } from "node:crypto";
import crypto from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import { mock } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { start } from "./server.mjs";
// Test-only spy observes locally generated answers. Nothing in the application accepts a test key.
const original = crypto.randomInt;
let answer;
mock.method(crypto, "randomInt", (...args) => {
  const n = original(...args);
  if (args[0] === 10000) answer = String(n);
  return n;
});
syncBuiltinESMExports();
mkdirSync("output/security", { recursive: true });
const server = start(":memory:", 8999);
const site = "http://127.0.0.1:8999/";
const key = randomBytes(24).toString("hex");
const browser = await chromium.launch();
try {
  const owner = await browser.newPage();
  const errors = [];
  owner.on("pageerror", (e) => errors.push(e.message));
  const res = await fetch(site + "api/create", {
    method: "POST",
    headers: {
      authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: "小鹿", motto: "初雪快乐", theme: 0 }),
  });
  const { id } = await res.json();
  const link = site + "?tree=" + id;
  const click = (p, s) =>
    p.getByRole("button", { name: s, exact: true }).click();
  await owner.goto(site);
  await owner.evaluate(
    ([id, k]) => localStorage.setItem("eve:" + id, k),
    [id, key],
  );
  await owner.goto(link);
  let challenged = 0;
  for (let i = 1; i <= 20; i++) {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(link);
    await click(p, "挂上祝福");
    await p.fill("[name=body]", "新年快乐 " + i);
    await p.getByLabel("匿名送出").check();
    const submit = async () => {
      const r = p.waitForResponse((x) => x.url() === site + "api/send");
      await click(p, "确认挂上");
      return (await r).status();
    };
    let status = await submit();
    if (status === 428) {
      challenged++;
      const img = p.getByAltText("数字验证码");
      await img.waitFor();
      if (challenged === 1) {
        await p.locator("[name=answer]").scrollIntoViewIfNeeded();
        await p.screenshot({ path: "output/security/check.png" });
      }
      assert.equal(await p.inputValue("[name=body]"), "新年快乐 " + i);
      await p.fill("[name=answer]", answer);
      status = await submit();
    }
    assert.equal(status, 200);
    await p.locator("dialog").waitFor({ state: "detached" });
    if (i === 1) {
      await p.reload();
      await click(p, "挂上祝福");
      await p.fill("[name=body]", "再次发送");
      await p.getByLabel("匿名送出").check();
      assert.equal(await submit(), 429);
    }
    await p.close();
  }
  console.log(
    "PASS 20 separate browsers on same IP, challenges",
    challenged,
    "final rejections 0",
  );
  await owner.reload();
  await owner.getByText("已挂上 20 份祝福").waitFor();
  await click(owner, "祝福 1");
  await click(owner, "拉黑访客");
  await click(owner, "确认拉黑");
  await click(owner, "祝福列表");
  await click(owner, "批量管理");
  await click(owner, "1");
  await click(owner, "2");
  await owner.screenshot({ path: "output/security/bulk.png" });
  await click(owner, "删除选中 (2)");
  await click(owner, "确认批量删除");
  await owner.getByText("已挂上 18 份祝福").waitFor();
  await click(owner, "祝福列表");
  await click(owner, "黑名单");
  await click(owner, "解除拉黑");
  await owner.getByText("还没有拉黑的访客。").waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS owner block, batch removal, unblock after deletion");
} finally {
  server.close();
  await browser.close();
  mock.restoreAll();
  syncBuiltinESMExports();
}
