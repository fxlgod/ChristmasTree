import { mkdirSync } from "node:fs";
mkdirSync(".cache", { recursive: true });
import { resolve } from "node:path";
process.env.PLAYWRIGHT_BROWSERS_PATH = resolve(".cache/pw");
process.env.TMP = process.env.TEMP = resolve(".cache");
