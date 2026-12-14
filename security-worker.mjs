import worker from "./worker.mjs";
import { connect } from "./storage.mjs";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
const DB = connect(":memory:"),
  SITE = "https://local.invalid",
  env = { SITE, DB };
const token = () => randomBytes(24).toString("hex");
const request = async (action, data, ip = "192.0.2.1") => {
  const payload = JSON.stringify(data);
  const req = new Request(SITE + "/api/" + action, {
    method: "POST",
    headers: {
      Origin: SITE,
      "cf-connecting-ip": ip,
      Authorization: "Bearer " + token(),
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(payload)),
    },
    body: payload,
  });
  const res = await worker.fetch(req, env);
  return { status: res.status, ...(await res.json()) };
};
const old = globalThis.fetch;
let response;
// All outbound traffic is replaced with a local fixture.
globalThis.fetch = async () => Response.json(response);
try {
  const { id } = await request("create", { theme: 0, name: "测试", motto: "" });
  const message = () => ({
    id,
    visitor: token(),
    body: "测试" + crypto.randomUUID(),
    author: "",
    kind: 1,
  });
  const shared = message();
  for (let i = 0; i < 5; i++)
    assert.equal((await request("send", message())).status, 200);
  assert.equal((await request("send", shared)).status, 503);
  env.TURNSTILE_SECRET = token();
  env.TURNSTILE_SITE_KEY = "test";
  const { challenge } = await request("send", shared);
  const good = {
    success: true,
    hostname: "local.invalid",
    action: "send",
    cdata: challenge.binding,
  };
  for (const patch of [
    { success: false },
    { hostname: "wrong.invalid" },
    { action: "wrong" },
    { cdata: "wrong" },
  ]) {
    response = { ...good, ...patch };
    assert.equal(
      (await request("send", { ...shared, answer: token() })).status,
      403,
    );
  }
  response = good;
  const answer = token();
  assert.equal((await request("send", { ...shared, answer })).status, 200);
  assert.equal(
    (await request("send", { ...shared, answer: token() })).status,
    429,
  );
  const next = message();
  response = {
    ...good,
    cdata: (await request("send", next)).challenge.binding,
  };
  assert.equal((await request("send", { ...next, answer })).status, 428);
  const many = await Promise.all(
    Array.from({ length: 40 }, (_, i) =>
      request("send", message(), "192.0.2." + (i + 2)),
    ),
  );
  assert.equal(many.filter((r) => r.status === 200).length, 14);
  assert.equal(many.filter((r) => r.status === 428).length, 26);
  assert.equal(DB.db.prepare("select count(*) n from wishes").get().n, 20);
  console.log(
    "PASS offline Siteverify validation, replay denial, fail closed, distributed tree threshold",
  );
} finally {
  globalThis.fetch = old;
  DB.db.close();
}
