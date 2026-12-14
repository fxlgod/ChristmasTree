# 圣诞不失约 · 免费公网部署

## 当前正式入口（2026-12-14）

- 网站：<https://fxlgod.github.io/ChristmasTree/>。API 请求由 GitHub 仓库变量 `VITE_API_URL` 指向 <https://christmas-tree-network-check-4nx.pages.dev>，Pages Functions 再通过 Service Binding `PRODUCTION_API` 调用原有 `christmas-eve-production-api` Worker。前端不再直接调用 workers.dev。
- Pages `/api/time`、创建隔离树和 Worker binding POST 已从公网验证；`Origin: https://fxlgod.github.io` 的 CORS 响应正确。无效 Turnstile token 经服务端 Siteverify 后返回 403，Worker Secret 列表确认存在；有效挑战令牌尚未通过人工交互验证。
- Cloudflare Pages 的四个错误旧预览部署已删除，正确的正式 Pages deployment 保留。D1 绑定未更改，正式库没有迁入本地私人数据；不运行会重建库的初始化步骤。
- GitHub Pages workflow commit `93f6d77` / run `49300530443` 全绿；Pages 重新发布成功，Worker 源码未变且跳过 Worker 上传。此前 Wrangler 3.90.0 不支持 `--message`，现已固定 Wrangler 4.173.1。Workers Free、Pages Free、D1 Free、Turnstile Free；未开通付款方式或付费升级。
- 最近一次 D1 只读指标：8 张表、106,496 bytes；24 小时 3,360 个读取查询 / 58 个写入查询，1,985 行读取 / 133 行写入。只读业务计数为 3 棵树、1 封祝福；仅删除本轮隔离树，不清理未知归属记录。Cloudflare Workers Dashboard 曾显示约 3,138/100,000 次当天请求；该仪表盘数字未在本次收尾重新刷新。
- 本机 `.tools` 中的 `turnstile-secret.tmp` 与 `turnstile-sitekey.tmp` 已由文件资源管理器移至回收站；未读取文件内容。
- 用户报告正式站已通过关闭代理后的业务测试，手机流量基本正常，但不同 Wi-Fi 网络有明显连接差异。前端增加 6 秒单次请求超时；安全只读请求最多 3 次尝试，写入不自动重放。创建树用稳定 request ID 做同请求幂等；重复祝福沿用 Worker 的冷却与内容去重。
- 网络异常时，客户端分别探测 GitHub Pages、Pages API 和 Turnstile 脚本并显示耗时与错误；提示可切换手机移动数据。慢请求不会叠加首页轮询，连续失败后自动轮询逐步退避到最多 60 秒，失败时保留表单/编辑器状态。没有改数据库结构或新增付费服务。
- 已通过 `npm run build`、`npm test`、`npm run test:network`。网络故障注入全部在本地隔离服务执行，不对公网进行压力测试；每次部署后都核对 Actions 与正式 URL 的首页/API。
- 当前网络容错版本最终修订 commit `e68933f` / Actions run `49311181996` 已发布成功；Pages 重新部署，Worker 无源码变化故跳过；最新正式首页、前端 bundle 和 Pages API GET 均 HTTP 200。发布后没有生产写入或 D1 迁移。
- 网络容错的自动化验证使用的是本地故障注入；不同校园/家庭 Wi-Fi 的实际连通性仍须由用户按网络逐一体验，不能据此保证国内每个网络可达。完整功能验收状态见 [ACCEPTANCE.md](ACCEPTANCE.md)。

## 早期部署流水记录（状态以“当前正式入口”为准）

- 独立公开源码仓库：[fxlgod/ChristmasTree](https://github.com/fxlgod/ChristmasTree)。原项目没有 Git 历史；发布历史从提交 `47f3c06` 开始。本机数据库、备份、缓存、截图和 zip 均在忽略清单中，没有推送。
- Cloudflare Worker：`christmas-eve-production-api`，地址 <https://christmas-eve-production-api.christmas-eve.workers.dev>。首次部署版本 `6880dc3e-9381-452f-8790-1a2f0692bb3f`。GET `/api/time` 已由公网返回 HTTP 200。
- 正式 D1：`christmas-eve-production`，APAC，ID `2ba96017-d960-4c34-902d-e234edf3fb88`。已按 `schema.sql` 建立八张业务表和索引，没有迁入本地数据。当前留有一棵隔离验收树和一封测试祝福，待用户确认后清理。远端报告数据库大小为 106,496 bytes；本轮 D1 只读计数查询读取 5 行、写入 0 行。账户每日总行读写及 Worker 请求量未在仪表盘核实。
- D1 远程 SQL 导出已保存至被 `.gitignore` 排除的 `backup-cloud/d1-precleanup-20261214.sql`；导入临时 SQLite 后 `integrity_check=ok`，记录数与远程查询一致（1 tree、1 wish）。导出包含测试祝福明文，按敏感备份管理，绝不可推送。
- Turnstile：已创建 Managed widget，仅允许 `fxlgod.github.io`，公开 Site Key 在 `wrangler.toml`。服务端 Secret 尚待用户在本机交互式执行 `wrangler secret put TURNSTILE_SECRET` 写入 Worker Secret Store；完成前，要求额外验证的留言会失败关闭，真实挑战及服务端验证未验收。
- GitHub Pages：已公开运行 <https://fxlgod.github.io/ChristmasTree/>，仓库设为 GitHub Actions 发布源并强制 HTTPS。Actions run `49247113714` 于 2026-12-14 成功；公网首页已用浏览器打开，标题、五个场景选项、倒计时和树画面均正常。
- GitHub Secret `CLOUDFLARE_API_TOKEN` 已配置，仓库变量 `DEPLOY_CLOUDFLARE=true`。Cloudflare 仪表盘显示自动部署 Token 为 Active。Actions run `49260927215` 的日志确认脚本已上传；Cloudflare 部署页显示其新版本 `5e82af00` 为 100% 准备就绪，`workers.dev` 路由存在；公网 `/api/time` 返回 200。因此 Worker 代码实际已发布，尽管 Wrangler 随后在账户级 `/workers/subdomain` 请求返回 10000、导致 job 标红。该收尾错误原因尚未确认；目前没有证据支持授予账户级写权限。Pages 同次 run 因 GitHub Pages artifact 元数据未找到而失败；之前 run `49258707105` 成功。`CLOUDFLARE_ACCOUNT_ID` 与 `VITE_API_URL` 已存为仓库变量。
- run `49266057293` 已验证当前 workflow 修订：Pages build/artifact/deploy 成功，Worker 源码无变化时正确跳过发布；公网首页 HTTP 200，API `/api/time` 仍返回锁定状态与北京时间 `2026-12-24T20:00:00+08:00`。部署后 D1 只读计数为 1 tree、1 wish，`rows_written=0`，库大小仍为 106,496 bytes。
- Workflow 已推送并由 run `49266057293` 验证 docs-only 路径：Worker 源码/配置未改变时跳过后端发布。真实发布时写入唯一 Actions run/attempt 标记，并通过 [Workers deployments API](https://developers.cloudflare.com/api/workers/deployments/methods/list/) 检查该标记版本是否处于 100% 流量。该只读端点接受 Individual Workers Editor，沿用当前单 Worker Token 权限。Wrangler 非零退出会保留在日志中，只有新的活动版本确实存在才通过验证。Pages 对部署动作增加一次有界重试，第二次仍失败则 job 失败。真实 Worker 源码变更路径仍待下一次正常变更验证。
- Cloudflare Dashboard 显示 Workers Free 活跃、未记录付款方式；没有执行付费升级。费用页中 Spectrum 面板显示“没有数据”，该面板不代表账户所有用量为零。Workers/D1 实际用量尚无完整仪表盘核对。
- 公网已验收首页、建树/分享、隔离访客读树与留言、跨会话同步、五种首页场景选择、DIY 编辑器打开、30 种礼物目录及推荐语可见、树主人/访客的未解锁密封提示。照片实际上传删除、三款公网海报二维码、主人恢复、直接 API 私信保密、防刷/真实 Turnstile、发布更新后持久化尚未完成。中国大陆普通网络和手机真机未验证。

正式首页链接：<https://fxlgod.github.io/ChristmasTree/>。公网首页与部分核心交互已实际运行；完成 Turnstile 密钥配置和剩余验收前，请勿将其描述为完全验收。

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
& .\.tools\node_modules\.bin\wrangler.cmd d1 export christmas-eve-production --remote --output="E:\ChristmasTree\backup-cloud\d1-$stamp.sql"
~~~

恢复时不要覆盖正在使用的正式库。创建一个新的空 D1，将 SQL 导入新库并核对完整性、表数和记录数；确认后再单独更新 Worker 的 D1 绑定并部署。保留原库，直到切换后验收通过。

本地源码和数据库接手前备份位于 `E:\ChristmasTree\backup-predeploy-20261214-153725\`，包含 `source-backup.zip` 与 `data/` 全部四个 SQLite 文件。它们含私人数据，不得上传。


## 留言防刷部署补充

先部署幂等 schema.sql，再升级 Worker 与前端。旧前端需刷新后才能携带访客标识。配置见 worker.mjs 中的 rules。不可将本机用的数字图片验证码当作公网方案。

1. 未来经授权发布时，使用 [Turnstile 免费计划](https://developers.cloudflare.com/turnstile/plans/)，仅允许实际 Pages 主机名。SITE 保持为准确的 HTTPS 前端源。
2. Worker 普通变量 TURNSTILE_SITE_KEY 填公开站点键。仅在 Worker 密钥存储中设置 TURNSTILE_SECRET，例如在项目 PowerShell 交互执行 `& .\.tools\node_modules\.bin\wrangler.cmd secret put TURNSTILE_SECRET`。不要写入代码、构建变量、日志或仓库。未配置时高风险提交返回 503。
3. 前端仅在收到挑战时加载[显式渲染脚本](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)。具有 CSP 的静态托管需要允许 challenges.cloudflare.com 的脚本和框架。Worker 根据[服务端校验文档](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)检查 success、hostname、action、cdata 和重放。验证失败不放行。
4. 公网仅从 Cloudflare 可信入口使用 CF-Connecting-IP，不在普通反代上直接信任客户端自报的同名头。观察验证率、429、428、503 和数据库消耗。不要在公网执行压测。新增数据库表和索引也占用免费额度。

## 当前人工验收待办

1. 正式 Worker Secret 已配置，文件 `.tools/turnstile-secret.tmp` 和 `.tools/turnstile-sitekey.tmp` 已移入回收站。有效 Turnstile 挑战的端到端成功仍待真实浏览器交互确认；无需再次轮换密钥或输入本机文件。
2. 用户关闭代理后，复测当前正式站的建树、留言及 Turnstile，并继续验收照片上传/删除、主人恢复码和手机真机。旧的国内网络探针结果不能代替切换后的复测。
3. 下次确有 Worker 源码/配置变更时，确认 CI 的 run 标记对应 Cloudflare 正在服务 100% 流量的版本；无需为此人为制造无意义代码修改。
- 历史部署记录：Worker 版本 `5e82af00` 在 Cloudflare 控制台显示 100% 准备就绪；公网 `GET /api/time` 实测 200。Pages run `49266057293` 成功部署。




## V2 额外步骤和容量

沿用下方免费部署路线，没有新增付费图床或存储服务。若将来升级已有实例，先核对目标并另做备份，执行新版 schema.sql 添加 designs 表，再更新 Worker，最后更新前端。请勿只更新前端。旧版 Worker 不识别设计接口。测试完成后再放开访问。

- 一棵树最多 40 件自装饰，其中最多 3 张照片。裁剪为 256 × 256 JPEG，每张数据 URL 最多 48000 字符，三张合计最多 144000 字符。保存请求总上限 155000 字节。每千棵都放满照片约需 144 MB 照片文本，另计数据库页、字段、消息、索引和备份。这个估算不代表平台可容纳的实际树数。
- 公开配置使用现有 D1，替换整行，不保存原片。刷新有版本号时仅在设计变化后重新传图片，仍有查询开销。单来源每分钟最多 12 次装扮保存。监控数据库大小、行读写量、请求和 CPU 时间，留出备份余量。达到免费限制可能造成读写或访问失败。不得自动开通付费资源。
- 公开图片可被下载、截图或通过已发海报传播，删除活动记录不能撤回副本。上线前制定照片投诉、人工审核、滥用处置和备份清理流程。公开站还需实测相册授权、浏览器下载、应用内分享与图片编码差异。



以下为现有生产环境的维护步骤。Worker、D1、Pages 及仓库均为独立项目；不要用初始化 SQL 覆盖正式 D1。

## 后端

1. 在 `E:\ChristmasTree` 使用项目内 Wrangler 执行 `& .\.tools\node_modules\.bin\wrangler.cmd deploy`。登录凭据留在 Wrangler 用户配置；不要重建 D1。
2. 修改数据库 schema 时先导出正式库到项目忽略的 `backup-cloud/`，演练迁移，再运行明确的远程 migration 命令。普通发布不运行初始化数据脚本，不清空或覆盖正式库。
3. 更新 `VITE_API_URL` 仓库变量仅在 Worker 地址改变时进行。Pages 从 `main` 自动构建并发布；Worker workflow 仅在 `DEPLOY_CLOUDFLARE=true` 且已配置 `CLOUDFLARE_API_TOKEN` 时运行。
4. `TURNSTILE_SECRET` 必须经交互式 `wrangler secret put` 写入 Worker Secret Store；不要写入源码、构建变量、日志、命令行参数或仓库。CORS、主人授权与开信时限由 Worker 实施，不要将 D1 查询结果或私人正文写到日志。

## 前端

现有 GitHub Pages 使用免费公开仓库 `fxlgod/ChristmasTree` 的 Actions 工作流及 github.io 二级路径。只发布 `dist` 内容；切勿上传 `data/`、`backup-cloud/`、`backup-predeploy-*/`、`output/`、`.tools/`、本地数据库、截图或私钥。

路径使用 `/ChristmasTree/` 前缀，API 变量不带尾斜杠，分享链接用 `?tree=`，不依赖路由重写。每次推送前检查提交文件清单，确认没有本地数据或 `.tools`。不要在正式库改时间。

## 免费额度与恢复

部署前核对 [Workers 价格](https://developers.cloudflare.com/workers/platform/pricing/)、[D1 额度](https://developers.cloudflare.com/d1/platform/pricing/) 和 [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。当前免费计划按天限制请求及数据库读写量。每棵前台打开的树每小时约 600 次刷新，另有跨域预检、用户操作和首页请求，树越大读取行越多。建议小范围使用，监控配额，不自动升级付费。公共流量增长时优先调整轮询并评估更强的反滥用和审核措施。

云端备份使用项目内命令：`& .\.tools\node_modules\.bin\wrangler.cmd d1 export christmas-eve-production --remote --output="E:\ChristmasTree\backup-cloud\d1-时间戳.sql"`。在空临时 SQLite 中检查 `integrity_check` 和表/记录数；SQL 含私人留言明文，应限制本机访问并保持忽略。恢复优先导入全新隔离 D1，核对记录与外键，再单独决定是否切换 Worker 绑定；不要对正式库执行破坏性覆盖。



## Pages Functions 国内网络探针 · 2026-12-14

- 独立探针项目保存在 `E:\ChristmasTreeConnectivityCheck`，Cloudflare Pages：<https://christmas-tree-network-check-4nx.pages.dev/>。通过 Service Binding `PRODUCTION_API` 原样代理 `/api/*` 至现有 `christmas-eve-production-api`；D1 仅执行只读树数查询，不写入业务表。
- 用户报告关闭代理、国内普通 4G 访问时，静态页面、Pages Functions GET/POST、Service Binding、D1 只读均成功。当前修正后的页面由本机公网浏览器确认上述五项正常；真实 Turnstile 组件已用控制台核对的公开 Site Key 成功加载。未完成 Turnstile 人工挑战/服务器验证的国内网络验收。
- 曾误将测试 widget Secret 配入探针前端；已立即改为正确公开 Site Key 并重新部署。旧部署子域可能仍可访问，必须在 Turnstile Dashboard 轮换该测试 widget Secret。生产 Worker 的 `TURNSTILE_SECRET` 尚未配置；正式 Worker `secret list` 当前为空，真实服务器校验请求失败关闭。
- GitHub 仓库变量 `VITE_API_URL` 仍为原 workers.dev 地址，正式网站尚未切换。完成两项密钥操作及国内 Turnstile 测试后，方可切换并验证前端代理链路。
- 2026-12-14 续查：正式 GitHub Pages 来源 `https://fxlgod.github.io` 通过探针 `/api/time` 收到 Worker HTTP 200，CORS 允许源精确为该 HTTPS 源；OPTIONS 预检允许 GET/POST/OPTIONS 与 Authorization/Content-Type。`/api/worker` Service Binding 检查 200，`/api/d1` 只读检查 200。当前 Pages HTML 为 HTTP 200，含正确公开 Site Key，未见 localhost、127.0.0.1 或 file: 地址。此轮为当前自动化网络，不代表国内网络复验。

## Turnstile 密钥处置补充 · 2026-12-14

- Cloudflare 控制台核对：正式 Widget `christmas-eve-production` Site Key 与 `wrangler.toml` 的 `TURNSTILE_SITE_KEY` 完全一致，允许主机名为 `fxlgod.github.io`。生产 Worker `secret list` 仍为空，所以无法证明 Secret 与 Widget 匹配；服务端 Siteverify 尚未完成。
- 探针 Widget `ChristmasTree Pages connectivity probe` 允许 `christmas-tree-network-check-4nx.pages.dev`。其控制台“旋转密钥”按钮已打开并显示在 Edge 页面，未点击；密钥变更必须由用户本人完成。
- 公网检查到旧预览 `8d01399f`、`82d8aab9`、`b98d6649`、`40328712` 均 HTTP 200，页面 `siteKey` 与当前正确公开 Site Key 不同。由于旧构建包含错误配置，按泄露部署处理，待在 Pages 控制台删除。Wrangler deployment-list 因网络 `fetch failed` 未返回，未删除任何部署。
- PowerShell GUI 启动请求被本机产品策略拒绝；没有通过其他启动方式绕过。`.tools\turnstile-secret.tmp` 仍存在（仅核验存在，不读取内容）。

- 用户报告已轮换测试 Widget Secret但未保存新值；因探针只测客户端加载，不需要配置这个 Secret，也不要再次轮换。需要先关闭/离开可能显示新值的页面，再检查 Dashboard 状态。
