import { createServer } from "node:http";
import { Readable } from "node:stream";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { connect } from "./storage.mjs";
import { randomInt } from "node:crypto";
import sharp from "sharp";
import worker, { requestLimit, rules } from "./worker.mjs";
export function start(file, port) {
  const DB = connect(file);
  const pending = new Map();
  const localCaptcha = {
    async issue(key) {
      const now = Date.now();
      for (const [k, v] of pending) if (now >= v.expires) pending.delete(k);
      if (
        pending.size >= rules.localCapacity ||
        now - (pending.get(key)?.created ?? 0) < 2000
      )
        throw Response.json({ error: "请稍后刷新验证码" }, { status: 429 });
      const digits = String(randomInt(10000, 100000));
      pending.set(key, {
        digits,
        created: now,
        expires: now + rules.localLifetime,
      });
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="185" height="60"><rect width="185" height="60" fill="#fff2cd"/>' +
        Array.from(
          digits,
          (s, i) =>
            '<text x="' +
            (12 + i * 33) +
            '" y="' +
            randomInt(38, 51) +
            '" fill="#17423b" font-size="34" font-weight="bold">' +
            s +
            "</text>",
        ).join("") +
        "</svg>";
      const img = await sharp(Buffer.from(svg)).png().toBuffer();
      return { image: "data:image/png;base64," + img.toString("base64") };
    },
    check(key, answer) {
      const c = pending.get(key);
      pending.delete(key);
      return c && c.expires > Date.now() && answer === c.digits;
    },
  };
  const SITE = "http://127.0.0.1:" + port;
  const server = createServer(async (req, res) => {
    try {
      if (req.headers.host !== new URL(SITE).host) {
        res.writeHead(403).end();
        return;
      }
      const url = new URL(req.url, SITE);
      if (url.pathname.startsWith("/api/")) {
        const headers = {
          ...req.headers,
          "cf-connecting-ip": req.socket.remoteAddress,
        };
        if (
          Number(req.headers["content-length"]) > requestLimit(url.pathname)
        ) {
          req.resume();
          res
            .writeHead(413, {
              "Content-Type": "application/json",
              Connection: "close",
            })
            .end(JSON.stringify({ error: "请求过大" }));
          return;
        }
        const request = new Request(url, {
          headers,
          method: req.method,
          body: ["GET", "HEAD"].includes(req.method)
            ? null
            : Readable.toWeb(req),
          duplex: "half",
        });
        const result = await worker.fetch(request, { DB, SITE, localCaptcha });
        res.writeHead(result.status, Object.fromEntries(result.headers));
        res.end(Buffer.from(await result.arrayBuffer()));
        return;
      }
      const f = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      const types = {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css",
        ".js": "text/javascript",
        ".webp": "image/webp",
        ".woff2": "font/woff2",
        ".woff": "font/woff",
        ".svg": "image/svg+xml",
        ".txt": "text/plain; charset=utf-8",
      };
      if (
        !/^(assets\/)?[\w.-]+$/.test(f) ||
        !types[extname(f)] ||
        !existsSync("dist/" + f)
      ) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, {
        "Content-Type": types[extname(f)],
        "Content-Security-Policy":
          "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      });
      res.end(readFileSync("dist/" + f));
    } catch (e) {
      console.error(e.name, e.code);
      res.writeHead(500).end();
    }
  });
  server.on("close", () => DB.db.close());
  return server.listen(port, "127.0.0.1", () => console.log(SITE));
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  mkdirSync("data", { recursive: true });
  start("data/tree.sqlite", 8787);
}
