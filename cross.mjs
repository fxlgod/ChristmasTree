import "./.playwright-env.mjs";
import { chromium, firefox, webkit } from "playwright";
import { start } from "./server.mjs";
import assert from "node:assert/strict";
const site = "http://127.0.0.1:8991/";
const server = start(":memory:", 8991);
try {
  for (const [engine, channel, width] of [
    [chromium, "chrome", 1366],
    [chromium, "msedge", 1280],
    [firefox, undefined, 768],
    [webkit, undefined, 375],
  ]) {
    const browser = await engine.launch({ channel });
    try {
      const errors = [];
      const p = await browser.newPage({
        viewport: { width, height: 812 },
        reducedMotion: "reduce",
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(18000);
      await p.goto(site);
      const click = (t) =>
        p.getByRole("button", { name: t, exact: true }).click();
      await click("创建我的圣诞树");
      await p.fill("[name=name]", "雪松");
      await click("星空蓝");
      await click("种下圣诞树");
      await click("进入分享页");
      await p.locator(".poster img").waitFor();
      const link = await p.getByLabel("专属链接").inputValue();
      assert(link.startsWith(site + "?tree="));
      await click("关闭");
      await click("装扮我的树");
      await click("冬日海边");
      await click("树形");
      await click("自由配色");
      await click("照片");
      await p.setInputFiles("input[type=file]", "public/night.webp");
      await click("使用裁剪结果");
      await click("圆形");
      await click("保存装扮");
      await p.locator(".studio").waitFor({ state: "detached" });
      await click("邀请好友");
      await p.locator("dialog input[type=checkbox]").check();
      await p.locator(".poster img").waitFor();
      await click("关闭");
      const guest = await browser.newPage({
        viewport: { width: 320, height: 640 },
      });
      await guest.goto(link);
      await guest.locator(".env1").waitFor();
      await guest.locator(".fir canvas").waitFor();
      await guest.getByText("挂上祝福", { exact: true }).click();
      await guest.fill("[name=body]", "冬天快乐");
      await guest.fill("[name=author]", "朋友");
      await guest.getByText("确认挂上").click();
      await p.getByText("已挂上 1 份祝福").waitFor();
      for (const page of [guest, p])
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      assert.deepEqual(errors, []);
      console.log("PASS", channel || engine.name(), browser.version(), width);
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
