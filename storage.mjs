import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
export function connect(file) {
  const db = new DatabaseSync(file);
  db.exec(readFileSync("schema.sql", "utf8"));
  return {
    db,
    batch(statements) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const results = statements.map((statement) => statement.all());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...args) {
          return {
            first: () => stmt.get(...args),
            all: () => ({ results: stmt.all(...args) }),
            run: () => ({ meta: stmt.run(...args) }),
          };
        },
      };
    },
  };
}
export async function snapshot(source, target) {
  if (existsSync(target)) throw Error("请选择不存在的目标文件");
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    if (
      db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
      db.prepare("PRAGMA foreign_key_check").get()
    )
      throw Error("数据校验失败");
    db.prepare(
      "SELECT trees.owner,wishes.body FROM trees JOIN wishes ON wishes.tree=trees.id LIMIT 1",
    ).get();
    await backup(db, target);
  } finally {
    db.close();
  }
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  mkdirSync("data", { recursive: true });
  const [, , action, file] = process.argv;
  if (action === "init") connect("data/tree.sqlite").db.close();
  else if (action === "backup") {
    const dest = "data/backup-" + Date.now() + ".sqlite";
    await snapshot("data/tree.sqlite", dest);
    console.log(dest);
  } else if (action === "restore") await snapshot(file, "data/tree.sqlite");
  else throw Error("init | backup | restore <file>");
}
