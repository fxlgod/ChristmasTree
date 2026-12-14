import "./.playwright-env.mjs";
import { chromium } from "playwright";
import { mkdtempSync, mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { start } from "./server.mjs";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
const file = mkdtempSync(".cache/layout-") + "/layout.sqlite";
const server = start(file, 8992);
const db = new DatabaseSync(file);
const id = crypto.randomUUID();
db.prepare("insert into trees values(?,?,?,?,?)").run(
  id,
  "test-only",
  "冬日来信",
  "愿你一路有星光",
  2,
);
for (let i = 0; i < 16; i++)
  db.prepare("insert into wishes values(?,?,?,?,?,?,?)").run(
    crypto.randomUUID(),
    id,
    i % 6,
    "",
    "测试",
    Date.now(),
    0,
  );
db.close();
const browser = await chromium.launch();
try {
  const p = await browser.newPage({
    reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const url = "http://127.0.0.1:8992/?tree=" + id;
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  await p.goto(url);
  await p.getByText("已挂上 16 份祝福").waitFor();
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height });
    const boxes = await p
      .locator(".charm")
      .evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect().toJSON()),
      );
    assert.equal(boxes.length, 15);
    for (const [i, a] of boxes.entries()) {
      assert(a.left >= 0 && a.right <= width);
      for (const b of boxes.slice(i + 1))
        assert(Math.hypot(a.x - b.x, a.y - b.y) >= a.width - 0.1);
    }
    assert.equal(
      await p
        .locator(".charm img")
        .first()
        .evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
  }
  await p.getByText("下一组").click();
  await p.getByRole("button", { name: "祝福 16", exact: true }).click();
  await p.getByRole("button", { name: "关闭" }).click();
  await p.getByText("分享这棵树").click();
  await p.locator(".poster img").waitFor();
  await p.getByText("系统分享").click();
  await p.getByText(/此处不支持系统分享/).waitFor();
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), url);
  console.log(
    "PASS six widths, no overlap, page two, reduced motion, clipboard fallback",
  );
} finally {
  await browser.close();
  server.close();
}
