# 圣诞不失约 · 免费公网部署

## 当前部署记录 · 2026-12-14

- 独立公开源码仓库：[fxlgod/ChristmasTree](https://github.com/fxlgod/ChristmasTree)。原项目没有 Git 历史；发布历史从提交 `47f3c06` 开始。本机数据库、备份、缓存、截图和 zip 均在忽略清单中，没有推送。
- Cloudflare Worker：`christmas-eve-production-api`，地址 <https://christmas-eve-production-api.christmas-eve.workers.dev>。首次部署版本 `6880dc3e-9381-452f-8790-1a2f0692bb3f`。GET `/api/time` 已由公网返回 HTTP 200。
- 正式 D1：`christmas-eve-production`，APAC，ID `2ba96017-d960-4c34-902d-e234edf3fb88`。已按 `schema.sql` 建立八张业务表和索引。当前仅有 1 行 `spam_salt` 初始化数据，树、祝福、装扮和防刷账本均为 0 行；没有迁入本地数据。
- Turnstile：已创建 Managed widget，仅允许 `fxlgod.github.io`，公开 Site Key 在 `wrangler.toml`。服务端 Secret 尚待通过 `wrangler secret put TURNSTILE_SECRET` 写入 Worker Secret Store；完成前，要求额外验证的留言会失败关闭。
- GitHub Pages：已公开运行 <https://fxlgod.github.io/ChristmasTree/>，仓库设为 GitHub Actions 发布源并强制 HTTPS。Actions run `49247113714` 于 2026-12-14 成功；公网首页已用浏览器打开，标题、五个场景选项、倒计时和树画面均正常。
- Actions Worker job 目前由 `DEPLOY_CLOUDFLARE=false` 关闭；待添加仅有 Workers Scripts Edit、D1 Edit、Account Settings Read 权限的 Cloudflare API Token 后再开启。Token 只存为 GitHub Repository Secret `CLOUDFLARE_API_TOKEN`。`CLOUDFLARE_ACCOUNT_ID` 存在仓库变量中。
- 没有开通付费套餐、绑定付款方式或修改账单设置。部署过程中没有执行付费升级。Cloudflare 免费计划的实际账号账单页面尚未独立核对。
- 完整正式公网交互验收和云端备份尚未完成。由于服务端 Turnstile Secret 尚未配置，不应邀请同学进行正式留言；真实建树、跨会话、照片/海报、主人恢复和安全边界均未在生产站验证。中国大陆普通网络和手机真机目前未验证。

正式首页链接：<https://fxlgod.github.io/ChristmasTree/>。可分享首页预览；完成 Turnstile 密钥配置和交互验收前，请勿将它描述为功能全部验收的正式服务。

## 免费额度与地区限制

按 Cloudflare 当前官方资料，Workers Free 为每天 100,000 次请求、每次 CPU 10 ms；D1 Free 为每天读取 500 万行、写入 100,000 行、账户总存储 5 GB。超过免费日限时请求会失败，额度按 UTC 午夜重置；本项目不会自动升级套餐。[Workers Free 额度](https://developers.cloudflare.com/workers/platform/pricing/)、[D1 Free 额度与超额行为](https://developers.cloudflare.com/d1/platform/pricing/)。Turnstile Free 最多 20 个 widget、每个 widget 最多 10 个 hostname，并含无限次挑战；官方将“Turnstile in China”列为不包含在 Free 的能力。[Turnstile 计划](https://developers.cloudflare.com/turnstile/plans/)。

Cloudflare 官方说明其全球网络在中国大陆以外节点提供服务，跨境链路存在延迟和可靠性风险；中国网络和中国境内 Turnstile 属于单独的 Enterprise 能力。此项目使用 GitHub Pages 与 `workers.dev`，没有中国网络加速，也没有大陆普通网络实测，因此不能保证大陆校园网一定能打开站点或完成 Turnstile。[中国网络概览](https://developers.cloudflare.com/china-network/)、[中国网络 FAQ](https://developers.cloudflare.com/china-network/faq/)。

## 正式更新

1. 在 `E:\ChristmasTree` 修改源码，先在本机执行 `npm run build`。
2. 提交并推送到 `main`。GitHub Actions 重新构建 `dist` 并部署 Pages；Worker job 只有在仓库变量 `DEPLOY_CLOUDFLARE=true` 时才执行。
3. 任何 D1 schema 变更都要先在独立副本演练、备份正式库，再单独执行迁移。普通部署只更新 Worker 与静态文件，不清空或重建数据库。
4. 不要将 `data/`、`output/`、`backup*`、`.tools/`、`.cache/`、`dist/`、`.env*`、`wrangler.toml` 中的任何运行时密钥或导出文件加入版本控制。`wrangler.toml` 仅包含公开 Site Key、D1 ID 与来源配置。

### D1 备份与恢复

备份导出到 E 盘项目外的受保护目录或 `backup-cloud/`，不要提交到仓库：

~~~powershell
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
npx wrangler d1 export christmas-eve-production --remote --output="E:\ChristmasTree\backup-cloud\d1-$stamp.sql"
~~~

恢复时不要覆盖正在使用的正式库。创建一个新的空 D1，将 SQL 导入新库并核对完整性、表数和记录数；确认后再单独更新 Worker 的 D1 绑定并部署。保留原库，直到切换后验收通过。

本地源码和数据库接手前备份位于 `E:\ChristmasTree\backup-predeploy-20261214-153725\`，包含 `source-backup.zip` 与 `data/` 全部四个 SQLite 文件。它们含私人数据，不得上传。


## 留言防刷部署补充

先部署幂等 schema.sql，再升级 Worker 与前端。旧前端需刷新后才能携带访客标识。配置见 worker.mjs 中的 rules。不可将本机用的数字图片验证码当作公网方案。

1. 未来经授权发布时，使用 [Turnstile 免费计划](https://developers.cloudflare.com/turnstile/plans/)，仅允许实际 Pages 主机名。SITE 保持为准确的 HTTPS 前端源。
2. Worker 普通变量 TURNSTILE_SITE_KEY 填公开站点键。仅在 Worker 密钥存储中设置 TURNSTILE_SECRET，例如交互式 npx wrangler secret put TURNSTILE_SECRET。不要写入代码、构建变量、日志或仓库。未配置时高风险提交返回 503。
3. 前端仅在收到挑战时加载[显式渲染脚本](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)。具有 CSP 的静态托管需要允许 challenges.cloudflare.com 的脚本和框架。Worker 根据[服务端校验文档](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)检查 success、hostname、action、cdata 和重放。验证失败不放行。
4. 公网仅从 Cloudflare 可信入口使用 CF-Connecting-IP，不在普通反代上直接信任客户端自报的同名头。观察验证率、429、428、503 和数据库消耗。不要在公网执行压测。新增数据库表和索引也占用免费额度。

## 当前尚需人工完成的凭证

1. 在 `E:\ChristmasTree` 的 PowerShell 执行 `npx wrangler secret put TURNSTILE_SECRET`，在提示符中粘贴 `.tools\turnstile-secret.tmp` 的本地内容。密钥只发往 Cloudflare CLI 提示，不要贴入聊天、命令参数、仓库或文档。成功后删除该临时密钥文件；随后用隔离数据确认 Turnstile challenge 由服务器真实校验。
2. 若要让 GitHub Actions 自动部署 Worker，在 Cloudflare 创建最小权限 API Token（Account Settings Read、Workers Scripts Edit、D1 Edit），在仓库 Settings → Secrets and variables → Actions 添加 `CLOUDFLARE_API_TOKEN`。确认保存后，将仓库变量 `DEPLOY_CLOUDFLARE` 设为 `true` 并运行 workflow。不要把 Token 发给我或写入文件。
3. 当前 Worker 已手工部署，API `GET /api/time` 公网实测 200；只有 Pages job 已通过 Actions 自动部署。以上步骤不触碰数据库内容。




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


