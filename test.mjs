import "./.playwright-env.mjs";
import { chromium } from "playwright";
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { snapshot } from "./storage.mjs";
import { DatabaseSync } from "node:sqlite";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import assert from "node:assert/strict";
const out = "output/playwright/",
  base = "http://127.0.0.1:8989/";
mkdirSync(out, { recursive: true });
mkdirSync(".cache", { recursive: true });
const dir = mkdtempSync(".cache/accept-"),
  file = dir + "/test.sqlite",
  backup = dir + "/copy.sqlite";
let child, browser;
async function boot(db) {
  child = fork("fixture.mjs", [db]);
  assert.equal((await once(child, "message"))[0], "ready");
}
async function stop() {
  child.send("stop");
  await once(child, "exit");
  child = undefined;
}
const errors = [];
const phone = { width: 390, height: 844 },
  desktop = { width: 1440, height: 900 };
async function session(viewport = desktop) {
  const p = await browser.newPage({
    viewport,
    locale: "zh-CN",
    hasTouch: viewport === phone,
  });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(e.message));
  return p;
}
const button = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => button(p, name).click();
const visible = (p, t) => p.getByText(t, { exact: true }).first().waitFor();
const close = (p) => click(p, "关闭");
async function shot(p, name) {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(850);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.screenshot({
    path: out + name + ".png",
    fullPage: !(await p.locator("dialog").count()),
  });
}
async function request(p, action, data, token) {
  return p.evaluate(
    async ({ action, data, token }) => {
      const r = await fetch("/api/" + action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify(data),
      });
      return { status: r.status, json: await r.json() };
    },
    { action, data, token },
  );
}
try {
  await boot(file);
  browser = await chromium.launch();
  const owner = await session(),
    a = await session(phone),
    b = await session();
  await Promise.all([owner.goto(base), a.goto(base)]);
  await shot(owner, "home");
  await shot(a, "mobile");
  await click(owner, "开启音乐");
  await click(owner, "关闭音乐");
  await click(owner, "创建我的圣诞树");
  await owner.fill("[name=name]", "小鹿");
  await owner.fill("[name=motto]", "今年的第一场雪，想和你一起看。");
  for (const t of ["冰雪白", "梦幻粉", "星空蓝", "经典绿"])
    await click(owner, t);
  await shot(owner, "create");
  await click(owner, "种下圣诞树");
  const code = await owner.getByLabel("恢复码", { exact: true }).inputValue();
  const [id, token] = code.split(".");
  await click(owner, "进入分享页");
  const link = await owner.getByLabel("专属链接").inputValue();
  assert.equal(link, base + "?tree=" + id);
  await owner.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await click(owner, "复制链接");
  assert.equal(
    await owner.evaluate(() => navigator.clipboard.readText()),
    link,
  );
  await owner.locator(".poster img").waitFor();
  await shot(owner, "share");
  for (const style of ["雪夜", "莓红", "松绿"]) {
    await click(owner, style);
    await click(owner, "重新生成");
    await owner.locator(".poster img").waitFor();
    const dl = owner.waitForEvent("download");
    await owner.getByText("保存高清海报").click();
    const path = out + "poster-" + style + ".png";
    await (await dl).saveAs(path);
    const png = PNG.sync.read(readFileSync(path));
    assert.deepEqual([png.width, png.height], [1440, 2160]);
    const crop = new PNG({ width: 440, height: 440 });
    PNG.bitblt(png, crop, 970, 1670, 440, 440, 0, 0);
    assert.equal(jsQR(new Uint8ClampedArray(crop.data), 440, 440)?.data, link);
  }
  console.log(
    "PASS create, music, public link, clipboard, three downloaded PNG & QR",
  );
  await close(owner);
  await Promise.all([a.goto(link), b.goto(link)]);
  const body = "愿你的每个冬天都有热可可。";
  for (const [p, k, s] of [
    [a, "礼物盒", body],
    [b, "雪花", "新年一起去看海吧！"],
  ]) {
    await click(p, "挂上祝福");
    await click(p, k);
    await p.fill("[name=body]", s);
    if (p === a) {
      await p.fill("[name=author]", "阿梨");
      await shot(p, "write");
    } else await p.getByLabel("匿名送出").check();
    await click(p, "确认挂上");
    await visible(p, "祝福已挂上，等树主人拆开！");
  }
  await Promise.all([owner, a, b].map((p) => visible(p, "已挂上 2 份祝福")));
  await shot(owner, "tree");
  await shot(a, "friend");
  const publicTree = (await request(a, "tree", { id })).json;
  const wid = publicTree.items[0].id;
  assert.deepEqual(Object.keys(publicTree.items[0]).sort(), ["id", "kind"]);
  assert(!JSON.stringify(publicTree).includes(body));
  const otherToken = Buffer.from(
    crypto.getRandomValues(new Uint8Array(24)),
  ).toString("hex");
  const other = (
    await request(
      a,
      "create",
      { name: "第二棵树", motto: "", theme: 1 },
      otherToken,
    )
  ).json;
  assert.notEqual(other.id, id);
  assert.equal(
    (await request(a, "remove", { id: other.id, wid }, otherToken)).status,
    404,
  );
  assert.equal((await request(a, "delete", { id }, otherToken)).status, 403);
  assert.equal((await request(a, "tree", { id }, otherToken)).json.mine, false);
  assert.equal(
    (await request(a, "delete", { id: other.id }, otherToken)).status,
    200,
  );
  assert.equal((await request(a, "remove", { id, wid })).status, 403);
  await click(owner, "祝福 1");
  await visible(owner, "一封密封的信");
  assert(!(await owner.content()).includes(body));
  await close(owner);
  for (const action of ["read", "export"])
    assert.equal(
      (
        await request(
          owner,
          action,
          { id, wid, now: 9999999999999, open: true },
          token,
        )
      ).status,
      423,
    );
  for (const action of ["read", "export", "delete", "remove", "dismiss"])
    assert.equal(
      (await request(a, action, { id, wid }, "a".repeat(48))).status,
      403,
    );
  await click(a, "祝福 1");
  await click(a, "举报挂件");
  await visible(a, "举报已记录，等待审核");
  console.log(
    "PASS two guest sessions, sync, sealed UI, server lock, access checks, report",
  );
  await snapshot(file, backup);
  const db = new DatabaseSync(backup, { readOnly: true });
  assert.equal(
    db.prepare("select reported from wishes where id=?").get(wid).reported,
    1,
  );
  db.close();
  await stop();
  await boot(file);
  await owner.reload();
  await visible(owner, "已挂上 2 份祝福");
  await stop();
  const restored = dir + "/restored.sqlite";
  await snapshot(backup, restored);
  await boot(restored);
  const recovered = await session(phone);
  await recovered.goto(base);
  await click(recovered, "我的树");
  await recovered.fill("[name=code]", code);
  await click(recovered, "恢复我的树");
  await visible(recovered, "管理我的树");
  await visible(recovered, "已挂上 2 份祝福");
  child.send("eve");
  await once(child, "message");
  await visible(recovered, "点击挂件，拆开祝福");
  await click(recovered, "祝福 1");
  await recovered.getByText(body).waitFor();
  await shot(recovered, "letter");
  await click(recovered, "已审核，保留此信");
  await recovered.locator("dialog").waitFor({ state: "detached" });
  await click(recovered, "祝福 2");
  await visible(recovered, "来自 匿名好友");
  await close(recovered);
  await a.reload();
  await click(a, "祝福 1");
  await visible(a, "一封密封的信");
  await close(a);
  for (const action of ["read", "export"])
    assert.equal((await request(a, action, { id, wid })).status, 403);
  await click(recovered, "管理我的树");
  const downloaded = recovered.waitForEvent("download");
  await click(recovered, "导出祝福");
  const data = JSON.parse(
    readFileSync(await (await downloaded).path(), "utf8"),
  );
  assert.equal(data.wishes.length, 2);
  assert.equal(data.wishes[0].body, body);
  assert(!data.owner);
  await close(recovered);
  console.log(
    "PASS restart, backup, restore, new device, unlock, private reading, anonymous, JSON",
  );
  for (const bad of [
    "",
    "<script>alert(1)</script>",
    "加群返利",
    "a".repeat(301),
    null,
  ])
    assert.equal(
      (await request(a, "send", { id, kind: 1, author: "", body: bad })).status,
      400,
    );
  assert.equal((await request(a, "tree", { id: "' OR 1=1 --" })).status, 404);
  const codes = await Promise.all(
    Array.from({ length: 14 }, () =>
      request(b, "send", {
        id,
        body: "雪",
        author: "",
        kind: 1,
        visitor: "e".repeat(48),
      }),
    ),
  );
  assert(
    codes.filter((r) => r.status === 429).length === 13 &&
      codes.filter((r) => r.status === 200).length === 1,
  );
  await click(recovered, "祝福 1");
  await click(recovered, "删除留言");
  await click(recovered, "确认删除");
  await recovered.locator("dialog").waitFor({ state: "detached" });
  assert.equal((await request(a, "read", { id, wid }, token)).status, 404);
  await click(recovered, "管理我的树");
  await click(recovered, "删除圣诞树");
  await click(recovered, "确认删除");
  await recovered.waitForURL(base);
  assert.equal((await request(a, "tree", { id })).status, 404);
  const check = new DatabaseSync(restored, { readOnly: true });
  assert.equal(check.prepare("select count(*) as n from wishes").get().n, 0);
  check.close();
  assert.deepEqual(errors, []);
  console.log(
    "PASS validation, rate limit, delete single and cascade; no page errors",
  );
} finally {
  if (browser) await browser.close();
  if (child?.connected) await stop();
}
