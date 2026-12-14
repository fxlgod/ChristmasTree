export const requestLimit = (path) => (path === "/api/design" ? 155000 : 4096);
const unlock = Date.parse("2026-12-24T20:00:00+08:00");
const hash = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
function fail(status, error) {
  throw Response.json({ error }, { status });
}
function field(value, max, optional = false) {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (!optional && !value.trim()) ||
    /[<>\u0000-\u0008\u202a-\u202e]|加群|刷单|返利|代开发票|https?:\/\//i.test(
      value,
    )
  )
    fail(400, "请检查字数，勿填写链接、广告或特殊标记");
  return value.trim();
}
function choice(value, max) {
  if (!Number.isInteger(value) || value < 0 || value >= max)
    fail(400, "请选择有效样式");
  return value;
}
function jpeg(src) {
  if (
    typeof src !== "string" ||
    src.length > 48000 ||
    !/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(src)
  )
    fail(400, "照片格式或大小不符");
  let bytes;
  try {
    bytes = atob(src.slice(23));
  } catch {
    fail(400, "照片编码错误");
  }
  const word = (i) => bytes.charCodeAt(i) * 256 + bytes.charCodeAt(i + 1);
  if (word(0) !== 65496 || word(bytes.length - 2) !== 65497)
    fail(400, "无效照片");
  let sized = false;
  for (let i = 2; i < bytes.length - 2;) {
    const m = word(i),
      len = word(i + 2);
    if (m === 0xffda && sized) return src;
    if (len < 2 || m < 0xffc0 || m === 0xffe1 || m === 0xfffe)
      fail(400, "请使用裁剪后的照片");
    if (m === 0xffc0 || m === 0xffc2) {
      if (word(i + 5) !== 256 || word(i + 7) !== 256)
        fail(400, "照片须为 256 像素正方形");
      sized = true;
    }
    i += 2 + len;
  }
  fail(400, "照片无法识别");
}
function design(d) {
  function color(s) {
    if (typeof s !== "string" || !/^#[0-9a-f]{6}$/i.test(s))
      fail(400, "颜色无效");
    return s;
  }
  if (
    !d ||
    !Array.isArray(d.parts) ||
    d.parts.length > 40 ||
    d.parts.filter((p) => p?.photo).length > 3 ||
    !Array.isArray(d.colors) ||
    d.colors.length !== 3
  )
    fail(400, "装饰数量或配置有误");
  return {
    scene: choice(d.scene, 5),
    theme: choice(d.theme, 6),
    colors: d.colors.map(color),
    top: choice(d.top, 5),
    base: choice(d.base, 4),
    light: color(d.light),
    power: choice(d.power, 101),
    pattern: choice(d.pattern, 3),
    blink: choice(d.blink, 3),
    parts: d.parts.map((p) => {
      if (!p || p.size < 6) fail(400, "挂件无效");
      return {
        kind: choice(p.kind, 30),
        x: choice(p.x, 101),
        y: choice(p.y, 101),
        size: choice(p.size, 33),
        hue: choice(p.hue, 361),
        frame: choice(p.frame, 5),
        ...(p.photo ? { photo: jpeg(p.photo) } : {}),
      };
    }),
  };
}
// All message quotas use the server clock. Shared networks escalate to a challenge.
export const rules = Object.freeze({
  cooldownSeconds: 30,
  perTree: 5,
  perSite: 30,
  ipMinute: 12,
  ipTreeDay: 5,
  ipSiteDay: 30,
  treeMinute: 20,
  treeHour: 60,
  verifyMinute: 60,
  identical: 2,
  retentionHours: 48,
  batchSize: 50,
  localLifetime: 120000,
  localCapacity: 256,
  verifyTimeout: 6000,
  createMinute: 5,
  otherMinute: 12,
});
const dayMs = 86400000;
async function verify(env, data, ip, binding) {
  if (env.localCaptcha) {
    if (!env.localCaptcha.check(binding, data.answer))
      fail(403, "验证码不正确或已过期，请重新获取");
    return crypto.randomUUID();
  }
  if (!env.TURNSTILE_SECRET || !env.TURNSTILE_SITE_KEY)
    fail(503, "验证服务尚未配置，请稍后再试");
  if (typeof data.answer !== "string" || data.answer.length > 2048)
    fail(403, "请完成人机验证");
  let result;
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET,
          response: data.answer,
          remoteip: ip,
        }),
        signal: AbortSignal.timeout(rules.verifyTimeout),
      },
    );
    if (!response.ok) throw Error("siteverify");
    result = await response.json();
  } catch {
    fail(503, "验证服务暂时不可用，请稍后重试");
  }
  if (
    result?.success !== true ||
    result.hostname !== new URL(env.SITE).hostname ||
    result.action !== "send" ||
    result.cdata !== binding
  )
    fail(403, "验证失败或过期，请重新验证");
  return hash(data.answer);
}
async function send(env, query, data, ip, id, now) {
  const kind = choice(data.kind, 30),
    author = field(data.author, 16, true),
    body = field(data.body, 300);
  if (typeof data.visitor !== "string" || !/^[a-f0-9]{48}$/.test(data.visitor))
    fail(400, "缺少有效的访客标识，请刷新页面");
  const normal = body
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\p{Z}\p{Cf}\s\p{P}]/gu, "");
  if (!normal) fail(400, "请填写有效的祝福");
  const { value: salt } = await query(
    "SELECT value FROM spam_salt WHERE id=?",
    1,
  ).first();
  const [actor, network, target, content] = await Promise.all([
    hash(salt + "v" + data.visitor),
    hash(salt + "n" + ip),
    hash(salt + "t" + id),
    hash(salt + "c" + normal),
  ]);
  const binding = await hash(actor + network + target);
  const minute = Math.floor(now / 60000),
    day = Math.floor((now + 28800000) / dayMs) * dayMs - 28800000;
  const bucket = network + ":" + minute;
  const rate = await query(
    "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1 WHERE n<=? RETURNING n",
    bucket,
    (minute + 1) * 60000,
    rules.ipMinute,
  ).first();
  if (rate?.n === 1) {
    await query("DELETE FROM limits WHERE expires<=?", now).run();
    await query(
      "DELETE FROM deliveries WHERE sent<?",
      now - rules.retentionHours * 3600000,
    ).run();
  }
  if (data.answer) {
    const attempt = await query(
      "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1 WHERE n<? RETURNING n",
      "verify:" + bucket,
      (minute + 1) * 60000,
      rules.verifyMinute,
    ).first();
    if (!attempt) fail(429, "验证请求过多，请稍后再试");
  }
  const proof = data.answer ? await verify(env, data, ip, binding) : null;
  const checks = `CASE
 WHEN EXISTS(SELECT 1 FROM blocked WHERE tree=? AND actor=?) THEN 'blocked'
 WHEN EXISTS(SELECT 1 FROM deliveries WHERE actor=? AND sent>?) THEN 'cooldown'
 WHEN EXISTS(SELECT 1 FROM deliveries WHERE actor=? AND target=? AND sent>=? AND content=?) THEN 'duplicate'
 WHEN (SELECT count(*) FROM deliveries WHERE actor=? AND target=? AND sent>=?)>=? THEN 'tree'
 WHEN (SELECT count(*) FROM deliveries WHERE actor=? AND sent>=?)>=? THEN 'site'
 WHEN EXISTS(SELECT 1 FROM deliveries WHERE proof=?) THEN 'replay'
 WHEN ? IS NULL AND (? OR
 (SELECT count(*) FROM deliveries WHERE network=? AND target=? AND sent>=?)>=? OR
 (SELECT count(*) FROM deliveries WHERE network=? AND sent>=?)>=? OR
 (SELECT count(*) FROM deliveries WHERE target=? AND sent>?)>=? OR
 (SELECT count(*) FROM deliveries WHERE target=? AND sent>?)>=? OR
 (SELECT count(*) FROM deliveries WHERE target=? AND network=? AND content=? AND sent>=?)>=?)
 THEN 'verify' ELSE 'ok' END`;
  const args = [
    id,
    actor,
    actor,
    now - rules.cooldownSeconds * 1000,
    actor,
    target,
    day,
    content,
    actor,
    target,
    day,
    rules.perTree,
    actor,
    day,
    rules.perSite,
    proof,
    proof,
    Number(!rate || rate.n > rules.ipMinute),
    network,
    target,
    day,
    rules.ipTreeDay,
    network,
    day,
    rules.ipSiteDay,
    target,
    now - 60000,
    rules.treeMinute,
    target,
    now - 3600000,
    rules.treeHour,
    target,
    network,
    content,
    day,
    rules.identical,
  ];
  const wid = crypto.randomUUID();
  // Conditional admission and dependent writes share one SQLite/D1 transaction.
  const [result] = await env.DB.batch([
    query(
      "INSERT INTO deliveries SELECT ?,?,?,?,?,?,? WHERE (" +
        checks +
        ")='ok' RETURNING wid",
      wid,
      actor,
      network,
      target,
      content,
      now,
      proof,
      ...args,
    ),
    query(
      "INSERT INTO wishes(id,tree,kind,author,body,sent) SELECT wid,?,?,?,?,sent FROM deliveries WHERE wid=?",
      id,
      kind,
      author,
      body,
      wid,
    ),
    query(
      "INSERT INTO senders SELECT wid,actor FROM deliveries WHERE wid=?",
      wid,
    ),
  ]);
  if (result.results.length) return { wid };
  // This read is diagnostic only and cannot authorize a write.
  const { reason } = await query(
    "SELECT " + checks + " AS reason",
    ...args,
  ).first();
  if (reason === "blocked") fail(403, "这棵树已停止接收你的留言");
  if (reason === "duplicate") fail(409, "今天已送出相同的祝福，请勿重复提交");
  if (reason === "tree")
    fail(429, "今天已向这棵树送出 " + rules.perTree + " 份祝福");
  if (reason === "site")
    fail(429, "今天已达到全站 " + rules.perSite + " 份祝福上限");
  if (reason === "verify" || reason === "replay") {
    if (!env.localCaptcha && (!env.TURNSTILE_SECRET || !env.TURNSTILE_SITE_KEY))
      fail(503, "验证服务未配置，请稍后再试");
    throw Response.json(
      {
        error: "请完成人机验证后重新提交",
        challenge: env.localCaptcha
          ? { local: true }
          : { sitekey: env.TURNSTILE_SITE_KEY, binding },
      },
      { status: 428 },
    );
  }
  fail(429, "每次送出祝福请间隔 " + rules.cooldownSeconds + " 秒");
}
async function api(req, env, ip) {
  const db = env.DB;
  const path = new URL(req.url).pathname;
  const now = Date.now(),
    open = now >= unlock;
  const query = (sql, ...values) => db.prepare(sql).bind(...values);
  if (req.method === "GET" && path === "/api/time")
    return { now, unlock, open };
  if (
    req.method !== "POST" ||
    req.headers.get("content-type") !== "application/json"
  )
    fail(400, "请求格式不正确");
  const size = Number(req.headers.get("content-length"));
  if (!size || size > requestLimit(path)) fail(413, "请求过大或缺少长度");
  let data;
  try {
    data = await req.json();
  } catch {
    fail(400, "无效 JSON");
  }
  if (!data || typeof data !== "object") fail(400, "无效请求");
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([a-f0-9]{48})$/)?.[1];
  const digest = token ? await hash(token) : null;
  if (["/api/create", "/api/report", "/api/design"].includes(path)) {
    const minute = Math.floor(now / 60000);
    const bucket = await hash(ip + ":" + minute + path);
    await query("DELETE FROM limits WHERE expires<=?", now).run();
    const { n } = await query(
      "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1 RETURNING n",
      bucket,
      (minute + 1) * 60000,
    ).first();
    if (n > (path === "/api/create" ? rules.createMinute : rules.otherMinute))
      fail(429, "操作太频繁，请一分钟后再试");
  }
  if (path === "/api/create") {
    if (!digest) fail(401, "缺少管理凭证");
    const id = data.requestId ?? crypto.randomUUID();
    if (
      typeof id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    )
      fail(400, "创建请求编号无效");
    const name = field(data.name, 16),
      motto = field(data.motto, 80, true),
      theme = choice(data.theme, 4);
    const inserted = await query(
      "INSERT INTO trees VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING RETURNING id",
      id,
      digest,
      name,
      motto,
      theme,
    ).first();
    if (!inserted) {
      const sameRequest = await query(
        "SELECT id FROM trees WHERE id=? AND owner=? AND name=? AND motto=? AND theme=?",
        id,
        digest,
        name,
        motto,
        theme,
      ).first();
      if (!sameRequest) fail(409, "创建请求已处理但内容不同，请不要重复创建");
    }
    return { id };
  }
  const id = field(data.id, 36);
  const tree = await query("SELECT * FROM trees WHERE id=?", id).first();
  if (!tree) fail(404, "找不到这棵树，请确认链接");
  const { owner, ...info } = tree;
  const mine = owner === digest;
  if (path === "/api/tree") {
    const { results } = await query(
      mine
        ? "SELECT w.id,w.kind,w.reported,s.wid IS NOT NULL AS known,b.ref AS blocked FROM wishes w LEFT JOIN senders s ON s.wid=w.id LEFT JOIN blocked b ON b.tree=w.tree AND b.actor=s.actor WHERE w.tree=? ORDER BY w.rowid"
        : "SELECT id,kind FROM wishes WHERE tree=? ORDER BY rowid",
      id,
    ).all();
    const row = await query(
      "SELECT revision,CASE WHEN revision=? THEN NULL ELSE design END AS design FROM designs WHERE tree=?",
      Number.isSafeInteger(data.revision) ? data.revision : -1,
      id,
    ).first();
    return {
      ...info,
      now,
      open,
      unlock,
      mine,
      items: results,
      revision: row?.revision ?? 0,
      ...(row?.design ? { design: JSON.parse(row.design) } : {}),
    };
  }
  if (path === "/api/send") return send(env, query, data, ip, id, now);
  if (path === "/api/captcha" && env.localCaptcha) {
    if (
      typeof data.visitor !== "string" ||
      !/^[a-f0-9]{48}$/.test(data.visitor)
    )
      fail(400, "访客标识错误");
    const { value: salt } = await query(
      "SELECT value FROM spam_salt WHERE id=?",
      1,
    ).first();
    const key = await hash(
      (await hash(salt + "v" + data.visitor)) +
        (await hash(salt + "n" + ip)) +
        (await hash(salt + "t" + id)),
    );
    return env.localCaptcha.issue(key);
  }
  const match = " WHERE tree=? AND id=?";
  if (path === "/api/report") {
    const result = await query(
      "UPDATE wishes SET reported=1" + match,
      id,
      field(data.wid, 36),
    ).run();
    if (!result.meta.changes) fail(404, "挂件已移除");
    return { ok: true };
  }
  if (!mine) fail(403, "仅树主人可以操作");
  if (path === "/api/block") {
    const r = await query(
      "INSERT OR IGNORE INTO blocked SELECT w.tree,s.actor,? FROM wishes w JOIN senders s ON s.wid=w.id WHERE w.tree=? AND w.id=?",
      crypto.randomUUID(),
      id,
      field(data.wid, 36),
    ).run();
    if (!r.meta.changes) fail(409, "无法拉黑，可能是旧留言或已被拉黑");
    return { ok: true };
  }
  if (path === "/api/blocks")
    return (
      await query(
        "SELECT ref FROM blocked WHERE tree=? ORDER BY rowid",
        id,
      ).all()
    ).results;
  if (path === "/api/unblock") {
    const r = await query(
      "DELETE FROM blocked WHERE tree=? AND ref=?",
      id,
      field(data.ref, 36),
    ).run();
    if (!r.meta.changes) fail(404, "找不到该记录");
    return { ok: true };
  }
  if (path === "/api/bulk") {
    const ids = data.ids;
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > rules.batchSize ||
      !ids.every((x) => typeof x === "string" && x.length === 36)
    )
      fail(400, "请选择有效的留言");
    const r = await query(
      "DELETE FROM wishes WHERE tree=? AND id IN (SELECT value FROM json_each(?)) AND (SELECT count(*) FROM wishes WHERE tree=? AND id IN (SELECT value FROM json_each(?)))=?",
      id,
      JSON.stringify(ids),
      id,
      JSON.stringify(ids),
      ids.length,
    ).run();
    if (!r.meta.changes) fail(409, "留言已变化，请刷新后重新选择");
    return { deleted: r.meta.changes };
  }
  if (path === "/api/design") {
    const value = JSON.stringify(design(data.design));
    const revision = choice(data.revision, 2147483647);
    const result =
      revision === 0
        ? await query(
            "INSERT OR IGNORE INTO designs VALUES(?,1,?)",
            id,
            value,
          ).run()
        : await query(
            "UPDATE designs SET revision=revision+1,design=? WHERE tree=? AND revision=?",
            value,
            id,
            revision,
          ).run();
    if (!result.meta.changes) fail(409, "另一台设备已更新，请关闭编辑器后刷新");
    return { revision: revision + 1 };
  }
  if (path === "/api/dismiss") {
    const result = await query(
      "UPDATE wishes SET reported=0" + match,
      id,
      field(data.wid, 36),
    ).run();
    if (!result.meta.changes) fail(404, "挂件已移除");
    return { ok: true };
  }
  if (path === "/api/remove") {
    const result = await query(
      "DELETE FROM wishes" + match,
      id,
      field(data.wid, 36),
    ).run();
    if (!result.meta.changes) fail(404, "挂件已移除");
    return { ok: true };
  }
  if (path === "/api/delete") {
    await query("DELETE FROM trees WHERE id=?", id).run();
    return { ok: true };
  }
  if (!open) fail(423, "平安夜才能拆开祝福");
  if (path === "/api/export")
    return {
      ...info,
      wishes: (
        await query(
          "SELECT * FROM wishes WHERE tree=? ORDER BY rowid",
          id,
        ).all()
      ).results,
    };
  if (path === "/api/read") {
    const wish = await query(
      "SELECT author,body,sent FROM wishes" + match,
      id,
      field(data.wid, 36),
    ).first();
    if (!wish) fail(404, "挂件已移除");
    return wish;
  }
  fail(404, "未知操作");
}
export default {
  async fetch(req, env) {
    const headers = {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": env.SITE,
      "Access-Control-Allow-Headers": "Authorization,Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "X-Content-Type-Options": "nosniff",
    };
    const origin = req.headers.get("origin");
    if (origin && origin !== env.SITE)
      return Response.json({ error: "来源未授权" }, { status: 403 });
    if (req.method === "OPTIONS") return new Response(null, { headers });
    try {
      return Response.json(
        await api(req, env, req.headers.get("cf-connecting-ip")),
        { headers },
      );
    } catch (e) {
      if (e instanceof Response)
        return new Response(e.body, {
          status: e.status,
          headers: { ...headers, "Content-Type": "application/json" },
        });
      console.error(e.name, e.code);
      return Response.json(
        { error: "服务异常，请稍后再试" },
        { status: 500, headers },
      );
    }
  },
};
