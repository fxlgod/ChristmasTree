import "./.playwright-env.mjs";
import { chromium } from "playwright";
import sharp from "sharp";
const b = await chromium.launch();
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  const p = await b.newPage({ viewport: { width, height } });
  p.on("pageerror", console.error);
  p.on("response", (r) => {
    if (!r.ok()) console.log(r.url());
  });
  await p.goto("http://127.0.0.1:8787");
  await p.waitForTimeout(1300);
  await sharp(await p.screenshot({ fullPage: true }))
    .resize(width > 400 ? 900 : 300)
    .png()
    .toFile(".cache/" + width + ".png");
}
await b.close();
