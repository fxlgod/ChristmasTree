# 后续免费部署指引

## 留言防刷部署补充

先部署幂等 schema.sql，再升级 Worker 与前端。旧前端需刷新后才能携带访客标识。配置见 worker.mjs 中的 rules。不可将本机用的数字图片验证码当作公网方案。

1. 未来经授权发布时，使用 [Turnstile 免费计划](https://developers.cloudflare.com/turnstile/plans/)，仅允许实际 Pages 主机名。SITE 保持为准确的 HTTPS 前端源。
2. Worker 普通变量 TURNSTILE_SITE_KEY 填公开站点键。仅在 Worker 密钥存储中设置 TURNSTILE_SECRET，例如交互式 npx wrangler secret put TURNSTILE_SECRET。不要写入代码、构建变量、日志或仓库。未配置时高风险提交返回 503。
3. 前端仅在收到挑战时加载[显式渲染脚本](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)。具有 CSP 的静态托管需要允许 challenges.cloudflare.com 的脚本和框架。Worker 根据[服务端校验文档](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)检查 success、hostname、action、cdata 和重放。验证失败不放行。
4. 公网仅从 Cloudflare 可信入口使用 CF-Connecting-IP，不在普通反代上直接信任客户端自报的同名头。观察验证率、429、428、503 和数据库消耗。不要在公网执行压测。新增数据库表和索引也占用免费额度。




## V2 额外步骤和容量

沿用下方免费部署路线，没有新增付费图床或存储服务。若将来升级已有实例，先核对目标并另做备份，执行新版 schema.sql 添加 designs 表，再更新 Worker，最后更新前端。请勿只更新前端。旧版 Worker 不识别设计接口。测试完成后再放开访问。

- 一棵树最多 40 件自装饰，其中最多 3 张照片。裁剪为 256 × 256 JPEG，每张数据 URL 最多 48000 字符，三张合计最多 144000 字符。保存请求总上限 155000 字节。每千棵都放满照片约需 144 MB 照片文本，另计数据库页、字段、消息、索引和备份。这个估算不代表平台可容纳的实际树数。
- 公开配置使用现有 D1，替换整行，不保存原片。刷新有版本号时仅在设计变化后重新传图片，仍有查询开销。单来源每分钟最多 12 次装扮保存。监控数据库大小、行读写量、请求和 CPU 时间，留出备份余量。达到免费限制可能造成读写或访问失败。不得自动开通付费资源。
- 公开图片可被下载、截图或通过已发海报传播，删除活动记录不能撤回副本。上线前制定照片投诉、人工审核、滥用处置和备份清理流程。公开站还需实测相册授权、浏览器下载、应用内分享与图片编码差异。



本次没有创建云资源、登录云账号、推送代码或发布。以下步骤仅用于未来获准上线时，全部使用专门的新项目。正式可用性取决于届时免费额度和访问地区网络。

## 后端

1. 参考 [Cloudflare D1 入门](https://developers.cloudflare.com/d1/get-started/)，在免费账号内使用 Wrangler 登录。在本目录运行 npx wrangler d1 create christmas-eve。若重名，选择全新名称并同步修改配置和后续命令。
2. 复制 wrangler.example.toml 为 wrangler.toml。填写新库 ID，保持绑定名 DB。SITE 必须是前端的精确源，例如 https://your-account.github.io，不加路径或尾斜杠。使用独立、可信的 Pages 账号或源，同一源的其他网页可以访问浏览器本地凭证。
3. 核对目标为新库后执行 npx wrangler d1 execute christmas-eve --remote --file=schema.sql。执行 npx wrangler deploy，记录返回的 HTTPS workers.dev 地址。在浏览器打开该地址下的 /api/time，应有服务端时间、解锁时间和开信状态。
4. Worker 只提供 API。前端请求通过 Authorization 传递恢复凭证，禁止记录请求标头和正文。CORS 限定 SITE，管理操作仍独立验证权限。D1 按新库初始化，不要把本地私人测试数据打包。

## 前端

使用 [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) 免费公开仓库和 github.io 二级路径。只发布 dist 内容，切勿上传 data、缓存、截图、配置、私钥或数据库。可按 [Vite 静态部署](https://vite.dev/guide/static-deploy.html#github-pages) 设置 Pages 工作流，或把构建产物单独放在全新公开仓库根目录，添加空 .nojekyll 并选择从该分支根目录发布。

~~~powershell
$env:VITE_API_URL="https://你的新服务.你的子域.workers.dev"
npm run build
Remove-Item Env:VITE_API_URL
~~~

变量不带尾斜杠。Vite 使用相对资源路径，公开链接用 ?tree= 标识树，不依赖路由重写。不要用带云端配置的 dist 继续本地测试，清除变量后重新构建。对外邀请前，用自己的两台设备建树、扫码、留言、恢复身份，确认非主人不能读信，观察限流和数据库指标。不要在正式库改时间。

## 免费额度与恢复

部署前核对 [Workers 价格](https://developers.cloudflare.com/workers/platform/pricing/)、[D1 额度](https://developers.cloudflare.com/d1/platform/pricing/) 和 [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。当前免费计划按天限制请求及数据库读写量。每棵前台打开的树每小时约 600 次刷新，另有跨域预检、用户操作和首页请求，树越大读取行越多。建议小范围使用，监控配额，不自动升级付费。公共流量增长时优先调整轮询并评估更强的反滥用和审核措施。

云端备份使用 D1 自身恢复功能及 npx wrangler d1 export christmas-eve --remote --output=受保护目录/备份.sql。恢复优先导入全新隔离库并核对内容与外键，再决定是否切换绑定。不要将 SQL 导出交给本地 SQLite 二进制恢复命令。


