// Fixed local-only target. No URL, port or IP can be provided by the caller.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { start } from "./server.mjs";
import { randomBytes } from "node:crypto";
let port = 8994;
const make = () => randomBytes(24).toString("hex");
const results = [];
const original = Date.now;
let now = Date.parse("2026-12-15T04:00:01Z");

mkdirSync(".cache", { recursive: true });
async function suite(n, rotate = false) {
  const file = mkdtempSync(".cache/limits-") + "/test.sqlite";
  const origin = "http://127.0.0.1:" + port;
  const server = start(file, port++);
  const db = new DatabaseSync(file);
  const token = make();
  async function call(path, data, owner = false) {
    const r = await fetch(origin + "/api/" + path, {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        ...(owner ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(data),
    });
    return { status: r.status, ...(await r.json()) };
  }
  const create = async () => {
    const r = await call("create", { name: "验收", theme: 0, motto: "" }, true);
    assert.equal(r.status, 200);
    return r.id;
  };
  try {
    const id = await create(),
      visitor = make();
    const send = (v = visitor, body = "平安", tree = id) =>
      call("send", { id: tree, visitor: v, author: "", kind: 1, body });
    const count = (t) => db.prepare("select count(*) n from " + t).get().n;
    if (n) {
      const start = performance.now();
      let next = 0;
      const totals = {};
      await Promise.all(
        Array.from({ length: 40 }, async () => {
          while (next < n) {
            const i = next++;
            const { status } = await send(
              rotate ? make() : visitor,
              rotate || i % 2 ? "祝福" + i : "平安",
            );
            totals[status] = (totals[status] ?? 0) + 1;
          }
        }),
      );
      const inserted = count("wishes");
      const row = {
        n,
        rotate,
        totals,
        inserted,
        rejected: n - inserted,
        elapsedMs: Math.round(performance.now() - start),
      };
      if(rotate)assert.equal(inserted,5)
else{
 const times=db.prepare("SELECT sent FROM deliveries ORDER BY sent").all()
 assert(inserted>=1 && inserted<=5)
 for(let i=1;i<times.length;i++)assert(times[i].sent-times[i-1].sent>=30000)
}
      assert.equal(totals[200], inserted);
      assert.equal(rotate ? totals[428] : (totals[429]??0)+(totals[409]??0), n - inserted);
      assert.equal(count("deliveries"), inserted);
      assert.equal(count("senders"), inserted);
      assert.equal(
        db.prepare("pragma integrity_check").get().integrity_check,
        "ok",
      );
      assert(!db.prepare("pragma foreign_key_check").get());
      results.push(row);
      console.log(row);
      return;
    }
    assert.equal((await send()).status, 200);
    assert.equal((await send(visitor, "新年")).status, 429);
    now += 29999;
    assert.equal((await send(visitor, "新年")).status, 429);
    now++;
    assert.equal((await send(visitor, " 平 安！")).status, 409);
    assert.equal((await send(visitor, "新年")).status, 200);
    const trees = [id];
    for (let i = 0; i < 5; i++) {
      now += 61000;
      trees.push(await create());
    }
    for (const tree of trees) {
      for (let i = tree === id ? 2 : 0; i < 5; i++) {
        now += 30000;
        assert.equal((await send(visitor, "祝福" + i, tree)).status, 200);
      }
      now += 30000;
      assert.equal((await send(visitor, "超限", tree)).status, 429);
    }
    const seventh = await create();
    assert.equal((await send(visitor, "全站", seventh)).status, 429);
    assert.equal(count("wishes"), 30);
    const w = db
      .prepare("select id from wishes where tree=? limit 1")
      .get(id).id;
    assert.equal((await call("block", { id, wid: w })).status, 403);
    assert.equal((await call("block", { id, wid: w }, true)).status, 200);
    assert.equal((await call("bulk", { id, ids: [w] }, false)).status, 403);
    const other = db
      .prepare("select id from wishes where tree!=? limit 1")
      .get(id).id;
    assert.equal(
      (await call("bulk", { id, ids: [w, other] }, true)).status,
      409,
    );
    assert.equal(count("wishes"), 30);
    assert.equal((await call("bulk", { id, ids: [w] }, true)).deleted, 1);
    assert.equal((await send(visitor, "删后")).status, 403);
    now = Date.parse("2026-12-15T16:00:00Z");
    assert.equal((await send(visitor, "明天")).status, 403);
    assert.equal((await send(visitor, "明天", seventh)).status, 200);
    const { 0: entry } = await call("blocks", { id }, true);
    assert.equal(
      (await call("unblock", { id, ref: entry.ref }, true)).status,
      200,
    );
    now += 30000;
    assert.equal((await send(visitor, "明天")).status, 200);
    now += 86400000;
    const normal = [];
    for (let i = 0; i < 20; i++)
      normal.push((await send(make(), "好友" + i)).status);
    assert.deepEqual(normal, [...Array(5).fill(200), ...Array(15).fill(428)]);
    assert.equal(
      (
        await call("send", {
          id,
          kind: 1,
          author: "",
          body: "你好",
          visitor: make(),
          answer: "fake",
        })
      ).status,
      403,
    );
    assert.equal(
      (await call("send", { id, kind: 1, author: "", body: "你好" })).status,
      400,
    );
    console.log(
      "PASS 29999/30000ms, normalized duplicate, 5/30, Beijing midnight, block & bulk scope, shared IP",
      normal,
    );
  } finally {
    db.close();
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
  }
}
for (const n of [100, 1000, 10000]) await suite(n);
await suite(1000, true);
Date.now = () => now;
await suite(0);
Date.now = original;
mkdirSync("output/security", { recursive: true });
writeFileSync("output/security/results.json", JSON.stringify(results, null, 2));
