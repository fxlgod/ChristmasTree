import "./.playwright-env.mjs";
import { chromium } from "playwright";
import { start } from "./server.mjs";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import sharp from "sharp";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import assert from "node:assert/strict";
const out = "output/v2/",
  file = mkdtempSync(".cache/v2-") + "/test.sqlite",
  base = "http://127.0.0.1:8993/";
mkdirSync(out, { recursive: true });
const server = start(file, 8993),
  db = new DatabaseSync(file);
const browser = await chromium.launch();
const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  }),
  g = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
for (const page of [p, g]) {
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(11000);
}
const button = (page, s) => page.getByRole("button", { name: s, exact: true });
const click = (s, page = p) => button(page, s).click();
const shot = async (name, page = p) => {
  await page.waitForTimeout(800);
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({
    path: out + name + ".png",
    fullPage: !(await page.locator("dialog").count()),
  });
};
const token = crypto.getRandomValues(new Uint8Array(24));
const secret = Buffer.from(token).toString("hex");
let id;
const request = async (action, data = {}, mine = true) => {
  const res = await fetch(base + "api/" + action, {
    method: "POST",
    body: JSON.stringify({ id, ...data }),
    headers: {
      "content-type": "application/json",
      ...(mine ? { authorization: "Bearer " + secret } : {}),
    },
  });
  return { status: res.status, ...(await res.json()) };
};
const state = () => request("tree");
const range = async (title, n) =>
  p.getByRole("slider", { name: new RegExp(title) }).evaluate((el, v) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, n);
const save = async () => {
  await click("保存装扮");
  await p.locator(".studio").waitFor({ state: "detached" });
  await p.waitForTimeout(300);
};
try {
  id = (
    await request("create", {
      name: "小鹿",
      theme: 0,
      motto: "愿我们的每个冬天，都有故事可以分享。",
    })
  ).id;
  assert(id);
  const link = base + "?tree=" + id;
  await p.goto(base);
  await p.evaluate(
    ([id, key]) => localStorage.setItem("eve:" + id, key),
    [id, secret],
  );
  const privateText = "藏在松枝下的私人祝福";
  const { wid } = await request(
    "send",
    {
      kind: 28,
      body: privateText,
      author: "小北",
      visitor: crypto.randomUUID().replaceAll("-", "") + "1".repeat(16),
    },
    false,
  );
  await Promise.all([p.goto(link), g.goto(link)]);
  await click("挂上祝福", g);
  const gifts = g.locator(".shop button");
  assert.equal(await gifts.count(), 30);
  const unique = new Set();
  for (let i = 0; i < 30; i++) {
    await gifts.nth(i).click();
    const options = g.locator(".suggest");
    assert.equal(await options.count(), 2);
    unique.add(await gifts.nth(i).locator("img").getAttribute("src"));
    await options.first().click();
    assert.equal(
      await g.inputValue("[name=body]"),
      await options.first().textContent(),
    );
  }
  assert.equal(unique.size, 30);
  await click("幸运钥匙", g);
  await g.locator(".suggest").first().click();
  await shot("gifts", g);
  await g.fill("[name=body]", "我自己修改的祝福");
  await g.getByLabel("匿名送出").check();
  await click("确认挂上", g);
  await g.locator("dialog").waitFor({ state: "detached" });
  console.log("PASS 30 gifts, 60 suggestions, editable submission");
  for (const [i, s] of [
    "冬日海边",
    "壁炉小屋",
    "林间木屋",
    "极光雪原",
  ].entries()) {
    await click("装扮我的树");
    await click(s);
    await click("树形");
    await click(["冰雪白", "经典绿", "梦幻粉", "彩虹渐变"][i]);
    await click(["雪花", "金星", "丝带", "月亮"][i]);
    await click("雪人");
    await save();
    const view = await state();
    assert.equal(view.design.scene, i + 1);
    assert.equal(view.design.theme, [1, 0, 2, 5][i]);
    assert.equal(view.items.length, 2);
    await p.locator("output").waitFor({ state: "hidden" });
    await shot("scene" + (i + 1));
  }
  await g.locator(".env4").waitFor();
  await shot("mobile", g);
  console.log("PASS independent scenes and tree styles, guest sync");
  await click("装扮我的树");
  await shot("studio");
  await click("恢复默认");
  await click("撤销");
  await click("彩灯");
  await click("波浪");
  await click("流光");
  await range("亮度", 93);
  await click("挂件");
  await click("铃铛");
  await range("大小", 17);
  await range("色相", 105);
  const item = p.locator(".hit").last();
  const r = await item.boundingBox();
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await p.mouse.down();
  await p.mouse.move(r.x + 110, r.y + 95, { steps: 8 });
  await p.mouse.up();
  await shot("decorate");
  await click("照片");
  const input = p.locator("input[type=file]");
  await input.setInputFiles({
    name: "x.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.alloc(5242881),
  });
  await p.getByText(/仅限 5 MB/).waitFor();
  await input.setInputFiles({
    name: "fake.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid"),
  });
  await p.getByText(/仅限 5 MB/).waitFor();
  await input.setInputFiles("art/scene2.png");
  await p.locator(".crop canvas").waitFor();
  await range("缩放", 149);
  await range("左右", 6);
  await shot("crop");
  await click("使用裁剪结果");
  for (const f of ["圆形", "星形", "雪花", "贺卡", "拍立得"]) await click(f);
  await range("大小", 28);
  await shot("photo");
  await save();
  const v = await state(),
    design = v.design;
  const { snapshot } = await import("./storage.mjs");
  await snapshot(file, file + ".backup");
  await snapshot(file + ".backup", file + ".restored");
  const copy = new DatabaseSync(file + ".restored", { readOnly: true });
  assert.deepEqual(
    JSON.parse(
      copy.prepare("SELECT design FROM designs WHERE tree=?").get(id).design,
    ),
    design,
  );
  assert.equal(
    copy.prepare("SELECT body FROM wishes WHERE id=?").get(wid).body,
    privateText,
  );
  copy.close();
  const img = design.parts.at(-1).photo,
    meta = await sharp(Buffer.from(img.split(",")[1], "base64")).metadata();
  assert(meta.width === 256 && !meta.exif && img.length <= 48000);
  assert.equal(design.parts.length, 14);
  assert.equal(design.parts[12].size, 17);
  assert.notEqual(design.parts[12].x, 37);
  assert.equal(design.power, 93);
  assert.equal(design.pattern, 2);
  assert.equal(design.blink, 2);
  assert.equal(
    (await request("design", { design, revision: v.revision }, false)).status,
    403,
  );
  assert.equal((await request("design", { design, revision: 0 })).status, 409);
  const tiny =
    "data:image/jpeg;base64," +
    (
      await sharp({
        create: { width: 256, height: 256, channels: 3, background: "white" },
      })
        .jpeg()
        .toBuffer()
    ).toString("base64");
  assert.equal(
    (
      await request("design", {
        revision: v.revision,
        design: {
          ...design,
          parts: Array(5).fill({
            ...design.parts.at(-1),
            photo: "x".repeat(47000),
          }),
        },
      })
    ).status,
    413,
  );
  for (const bad of [
    {
      ...design,
      parts: Array(4).fill({ ...design.parts.at(-1), photo: tiny }),
    },
    {
      ...design,
      parts: [
        { ...design.parts.at(-1), photo: "data:image/svg+xml;base64,AAAA" },
      ],
    },
  ])
    assert.equal(
      (await request("design", { design: bad, revision: v.revision })).status,
      400,
    );
  assert(!JSON.stringify(v).includes(privateText));
  assert.equal((await request("export")).status, 423);
  assert.equal((await request("read", { wid })).status, 423);
  await p.reload();
  await click("邀请好友");
  const samples = [];
  for (const include of [false, true]) {
    if (include) await p.locator("dialog input[type=checkbox]").check();
    await p.locator(".poster img").waitFor();
    if (include) await shot("share");
    const dl = p.waitForEvent("download");
    await p.getByText("保存高清海报").click();
    const path = out + (include ? "poster" : "without-photo") + ".png";
    await (await dl).saveAs(path);
    const png = PNG.sync.read(readFileSync(path)),
      crop = new PNG({ width: 440, height: 440 });
    PNG.bitblt(png, crop, 970, 1670, 440, 440, 0, 0);
    assert.equal(jsQR(new Uint8ClampedArray(crop.data), 440, 440)?.data, link);
    samples.push(png.data);
  }
  let diff = 0;
  for (let i = 0; i < samples[0].length; i += 4)
    if (Math.abs(samples[0][i] - samples[1][i]) > 40) diff++;
  assert(diff > 15000);
  console.log(
    "PASS compressed JPEG",
    img.length,
    "chars, server limits, privacy, both PNG QR, changed pixels",
    diff,
  );
  await click("关闭");
  await p.setViewportSize({ width: 390, height: 844 });
  await click("装扮我的树");
  const photo = p.locator(".hit").last();
  const pos = await photo.boundingBox(),
    x = pos.x + pos.width / 2,
    y = pos.y + pos.height / 2;
  const session = await p.context().newCDPSession(p);
  for (const [type, points] of [
    ["touchStart", [{ x, y }]],
    ["touchMove", [{ x: x + 40, y: y + 25 }]],
    ["touchEnd", []],
  ])
    await session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points,
    });
  await shot("touch");
  await save();
  assert.notEqual((await state()).design.parts.at(-1).x, design.parts.at(-1).x);
  await click("装扮我的树");
  await p.locator(".hit").last().tap();
  await click("移除");
  await save();
  assert(!(await state()).design.parts.some((v) => v.photo));
  assert.equal(
    db.prepare("SELECT body FROM wishes WHERE id=?").get(wid).body,
    privateText,
  );
  console.log("PASS touch, photo removal, original wish intact");
  const stmt = db.prepare("INSERT INTO wishes VALUES(?,?,?,?,?,?,0)");
  db.exec("BEGIN");
  for (let i = 0; i < 300; i++)
    stmt.run(crypto.randomUUID(), id, i % 30, "", "x", Date.now());
  db.exec("COMMIT");
  const t = Date.now();
  await p.reload();
  await p.getByText("已挂上 302 份祝福").waitFor();
  assert.equal(await p.locator(".charm").count(), 15);
  console.log("302 wishes: reload to count ms", Date.now() - t);
  await click("下一组");
  const frames = await p.evaluate(
    () =>
      new Promise((done) => {
        let n = 0,
          t = performance.now();
        function next() {
          if (performance.now() - t >= 1500) done(n);
          else {
            n++;
            requestAnimationFrame(next);
          }
        }
        next();
      }),
  );
  console.log("rAF frames over 1.5s", frames);
  assert(frames > 0);
  assert.deepEqual(errors, []);
  console.log("PASS V2");
} finally {
  await browser.close();
  db.close();
  server.close();
}
