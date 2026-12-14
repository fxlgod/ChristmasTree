import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const SITE = "https://example.github.io";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    cf: false,
    workers: [
      {
        name: "eve",
        modules: true,
        scriptPath: "worker.mjs",
        compatibilityDate: "2025-09-01",
        d1Databases: ["DB"],
        bindings: { SITE },
      },
    ],
    host: "127.0.0.1",
  }),
);
try {
  const db = await mf.getD1Database("DB");
  await db.exec(readFileSync("schema.sql", "utf8"));
  const token = Buffer.from(
    crypto.getRandomValues(new Uint8Array(24)),
  ).toString("hex");
  const call = async (action, data, owner = true) => {
    const r = await mf.dispatchFetch("http://localhost/api/" + action, {
      method: "POST",
      headers: {
        Origin: SITE,
        "Content-Type": "application/json",
        ...(owner ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(data),
    });
    assert.equal(r.headers.get("access-control-allow-origin"), SITE);
    return { status: r.status, ...(await r.json()) };
  };
  const tree = await call("create", { name: "雪夜", theme: 2, motto: "你好" });
  assert.equal(tree.status, 200);
  const { id } = tree;
  const visitor = crypto.randomUUID().replaceAll("-", "") + "0".repeat(16);
  const { wid } = await call(
    "send",
    { id, body: "平安", kind: 2, author: "", visitor },
    false,
  );
  assert(wid);
  const duplicates = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      call(
        "send",
        { id, visitor, body: "测试" + i, kind: 2, author: "" },
        false,
      ),
    ),
  );
  assert(duplicates.every((r) => r.status === 429));
  assert.equal(
    (await db.prepare("select count(*) n from deliveries").first()).n,
    1,
  );
  const view = await call("tree", { id });
  assert(view.mine && view.items.length === 1);
  assert.equal((await call("read", { id, wid }, false)).status, 403);
  assert.equal((await call("read", { id, wid })).status, view.open ? 200 : 423);
  const design = {
    scene: 4,
    theme: 5,
    colors: ["#123456", "#345678", "#abcdef"],
    top: 2,
    base: 1,
    light: "#ffeeaa",
    power: 70,
    pattern: 2,
    blink: 1,
    parts: [{ x: 40, y: 50, kind: 29, size: 14, hue: 40, frame: 0 }],
  };
  assert.equal(
    (await call("design", { id, design, revision: 0 }, false)).status,
    403,
  );
  assert.equal((await call("design", { id, design, revision: 0 })).revision, 1);
  assert.deepEqual((await call("tree", { id }, false)).design, design);
  assert.equal(
    (await call("tree", { id, revision: 1 }, false)).design,
    undefined,
  );
  assert.equal((await call("design", { id, design, revision: 1 })).revision, 2);
  assert.equal((await call("delete", { id })).status, 200);
  assert.equal(
    (await db.prepare("select count(*) n from designs").first()).n,
    0,
  );
  assert.equal(
    (await db.prepare("select count(*) n from wishes").first()).n,
    0,
  );
  console.log(
    "PASS local workerd + D1, CORS, create, send, private read policy, cascade",
  );
} finally {
  await mf.dispose();
}
