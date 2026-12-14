# 圣诞不失约 · 本地验收报告

## Wi-Fi 网络容错优化 · 2026-12-14

- 用户报告关闭代理后正式网站已通过其实际业务测试；手机流量基本正常，部分 Wi-Fi 响应快，另一些 Wi-Fi 长时间无法连接。该信息为用户实测反馈；未获得具体 Wi-Fi、设备与逐项清单，不将未明确的项目拆分记为通过。
- 本轮本机隔离故障注入验证 Pages 静态页、Pages API、Turnstile 三种连接失败能被分别指出，并提供移动数据建议；验证建树请求在服务端已写入但响应丢失后，表单仍保留且再次提交返回同一棵树；重复祝福未产生第二条数据。没有向公网制造故障或进行压力测试。
- `npm run build`、`npm test`、`npm run test:network` 均通过。故障注入在本地隔离服务执行，不是公网压测。
- 发布 commit `57709eb` 的 GitHub Actions run `49308812756` 全绿（Pages 与 Worker 部署、Worker 活动版本校验均通过）。发布后正式首页、JS bundle 和 Pages `/api/time` 均 HTTP 200；bundle 确认包含网络诊断且无 `workers.dev`、`localhost`、`127.0.0.1`。发布后只读冒烟检查未新建生产数据或修改 D1。
- 最终退避修订 commit `e68933f` / Actions run `49311181996` 全绿，Pages 更新成功、Worker 按无代码变化规则跳过。最新正式首页、JS bundle、Pages `/api/time` 均 HTTP 200；bundle 含诊断/移动数据提示且未含 `workers.dev`、`localhost` 或 `127.0.0.1`。每个 Wi-Fi 网络的实际稳定性仍需现场体验，本地故障注入不能代替真实校园网络测试。

## 正式公网入口更新 · 2026-12-14

- 正式地址仍是 <https://fxlgod.github.io/ChristmasTree/>；发布构建的 API URL 已切换到 Pages Functions `https://christmas-tree-network-check-4nx.pages.dev`，其 `/api/*` 经 Service Binding 调用现有 Worker。主页 HTTP 200，bundle 检查确认不含 workers.dev、localhost、127.0.0.1 或 file: 地址。
- 公网 Pages `/api/time` 返回 200 且 CORS 精确允许 GitHub Pages 来源。Pages 的 POST `/api/create` 成功；隔离测试的 `/api/send` 无效令牌返回 403（失败关闭），证明真实 Siteverify 请求路径已接通。Cloudflare Secret Store 已列出正式 `TURNSTILE_SECRET`。**有效 token 的完整成功挑战仍未通过**。
- 用户此前报告关闭代理后，国内普通 4G 下静态网页、Pages Functions GET/POST、Service Binding、D1 只读均通过。当前 API 切换后的国内业务、Turnstile challenge、手机真机均未复测。
- 两棵隔离测试树均已由用户确认清理，并分别以公网查询验证为 404。D1 其余 3 棵树、1 封祝福保持原状；本地私人数据仍只在 E 盘并由备份保护。临时 owner token 已删除；本机 `.tools` 中 Secret 与 Site Key 临时文件已移至回收站，未读取其内容。
- commit `93f6d77` 的 Actions run `49300530443` 全绿，Pages 发布成功，Worker 源码未变所以跳过上传。D1 24 小时读取 1,985 行 / 写入 133 行，库 106,496 bytes；这些是账号/数据库当前指标，不是免费额度上限。
- 真实用户完整验收待做：创建树与跨会话同步、留言及有效 Turnstile、五场景与 DIY、照片上传/显示/删除、30 礼物与推荐语、三款海报二维码、主人恢复码与权限、解锁前私信保密、防刷、更新后持久化、数据库备份恢复、手机与电脑视图。未验证项目均不计通过。

## 公网验收 · 2026-12-14

这是公网验收进行中的证据记录。已通过场景与未通过/未验证项分开列明；缺少的安全密钥和未覆盖项未计为通过。

本轮补验：通过 Playwright Chromium 从真实公网读取 Pages 首页，HTTP 200，页面标题和 HTTPS 正式地址正确；桌面 1440×900 与移动视口 390×844 截图保存在 [docs/public-acceptance](docs/public-acceptance/)。这证明当前 Pages 静态页面可返回并渲染，不代表真实手机或国内无代理网络验收。

|项目|实际结果|
|---|---|
|公开代码仓库|`https://github.com/fxlgod/ChristmasTree`，远程分支 `main`。当前检查发布清单未包含数据库、用户祝福、备份、缓存、临时工具或本地照片。|
|本地备份|部署前源码和 `data/` 四个 SQLite 文件保存在 `backup-predeploy-20261214-153725`。原始用户数据未迁移或删除。|
|D1 云端备份|`backup-cloud/d1-precleanup-20261214.sql` 已导出。载入临时 SQLite 后 `integrity_check=ok`，记录计数与远端查询吻合；远端 D1 大小 106,496 bytes。本轮只读计数查询读取 5 行、写入 0 行。该 SQL 含测试祝福明文，已由 `.gitignore` 排除，禁止上传。尚未演练恢复到新 D1。|
|Cloudflare D1|`christmas-eve-production` 按 `schema.sql` 建表，APAC。公网验收期间仅有 1 棵隔离测试树、1 封测试祝福，未含本地数据；等待用户确认后清理。|
|Cloudflare Worker|`christmas-eve-production-api` 已部署；公网 `/api/time` 返回 HTTP 200，解锁时刻为北京时间 2026-12-24 20:00。|
|GitHub Pages|Actions run `49247113714` 成功，HTTPS 已强制开启。2026-12-14 由 Playwright Chromium 真实访问首页 HTTP 200；桌面截图 [homepage.png](docs/public-acceptance/homepage.png)（1440×900）和移动尺寸截图 [mobile-homepage.png](docs/public-acceptance/mobile-homepage.png)（390×844）均已保存。页面标题、创建入口、五个场景选项、倒计时及树画面可见。|
|实际用户流程|已建临时树并生成分享页；另一个无登录浏览器会话读取同一棵树、提交祝福，树主会话同步显示。两侧未解锁 UI 均显示密封提示。独立公网 API 检查确认访客树列表项只有 `id,kind`（不含正文），直接 `/api/read` 与 `/api/export` 均返回 HTTP 403。原树主会话成功打开 DIY 编辑器；跨设备恢复及 owner 的未解锁 423 响应仍未验证。|
|V2 交互|首页五个场景可选择；DIY 编辑器可打开且能切换场景和树色。礼物表单呈现全部 30 种礼物及推荐句。隔离测试树的公网分享面板实际下载雪夜、莓红、松绿三款海报；各 PNG 为 1440×2160，使用 jsQR 逐张解码，均精确匹配该树的 HTTPS 公网分享链接。验收 PNG 只保存在被 `.gitignore` 排除的本地 `output/public-acceptance/`，未公开提交。照片面板可见并声明每棵最多 3 张、单张不超过 5 MB；当前浏览器未弹出文件选择器，照片实际上传/显示/删除未验证。|
|Turnstile|真实 Managed widget 只允许 `fxlgod.github.io`，生产配置仅设置公开 Site Key。2026-12-14 Wrangler `secret list` 对正式 Worker 返回 `[]`；服务端 Secret 尚缺，因此真实 challenge、server-side validation 及防刷行为未验证，额外验证请求按现配置失败关闭。|
|Actions 后端|GitHub Secret `CLOUDFLARE_API_TOKEN` 与 `DEPLOY_CLOUDFLARE=true` 已配置。run `49260927215` 的 Wrangler 日志确认脚本上传；Cloudflare Worker 部署页显示新版本 `5e82af00` 为 100% 准备就绪，workers.dev 路由存在。该 Worker job 在上传后因 `/accounts/{id}/workers/subdomain` 认证错误（10000）标红。run `49265082037` 因文档提交错误触发 Worker 版本核验，导致 job 失败；Pages 成功。run `49266057293` 验证差异检测修订后整体 success：Pages build/artifact/deploy 成功，Worker 检测无源码变更并跳过。未扩大 Token 权限。真实 Worker 源码变更时的 run 标记/活动版本核验仍待下次变更。|
|免费计划|Dashboard 显示 Workers Free 活跃，付款方式未记录；没有付费升级。Spectrum 页“没有数据”仅为该面板，不代表 Workers/D1 账户总使用量。完整用量尚未核对。|
|地区及设备|中国大陆普通无代理网络、手机真机、应用内浏览器均未验证。测试机启用 FlClash，不能代表国内普通网络。免费 Turnstile 不包括中国境内服务，见 DEPLOY.md。|

### 尚未通过或未验证

- `TURNSTILE_SECRET`、真实挑战、服务端验证、生产防刷限制。
- 真正 Worker 源码变更后，还需用唯一 run 标记证明自动部署与 100% 活动版本核验。
- 照片实际上传/显示/删除。
- 树主人跨设备恢复；owner 凭证下的未解锁 423、解锁后读信及导出权限。
- Worker/Pages 更新后数据库持久化；新 D1 的云端备份恢复演练。
- 真实照片删除后的数据核对、树和祝福测试数据清理（须用户 action-time 确认）。
- 中国大陆普通网络、手机真机、学校网络与应用内浏览器。

## V2.1 防刷专项

[安全验收报告](SECURITY-ACCEPTANCE.md)记录了实际并发结果、误拦截、配置、数据核对与剩余风险。[原始统计](output/security/results.json)取自真实时钟隔离测试。下方历史验收中的旧留言限流描述已由 V2.1 替代。


## V2 本地复验 · 2026-12-14

Windows、Node 24.19.0。V2 最终构建通过 TypeScript 和 Vite。原有 lucide-react 模块级 use client 提示仍在。无新增依赖。已从 start.cmd 启动 8787，并用 Chromium 检查桌面和手机首页。升级前备份 data/backup-1797226885494.sqlite。先在副本演练，再对真实库用 EXCEPT 核对升级前后记录，原来两棵树、零条留言均匹配，integrity_check 为 ok。留言保留另在有内容的隔离库中验证。

|项目|实际结果|
|---|---|
|四景和主题|v2.mjs 在 1440 × 900 下分别保存海边白树、室内绿树、室外粉树、极光渐变树，并在另一会话看到极光配置。cross.mjs 另测海边自选色。未穷举全部排列。|
|DIY|浏览器操作重置、撤销、添加铃铛、改变大小色相、鼠标拖动、灯串波浪/亮度/流光、保存重载。390 × 844 Chromium 触摸事件拖动照片，检查坐标变化和持久化。|
|照片与权限|选取项目木屋插画模拟照片，测试裁剪、缩放及五种框切换。256 像素 JPEG 不含 EXIF，本次数据 URL 38695 字符。验证超大文件、伪图片、数量、请求体上限、访客拒绝和过期版本冲突。删照片后原祝福逐字一致。含照片的在线快照恢复后配置、原文一致。|
|礼物|逐一点击 30 种选择，检查 SVG 来源互异、每种两条推荐、第一句可填入。手工改写并匿名提交。|
|海报|实际下载含照片和默认不含照片两种 PNG。分别用 jsQR 解出公开链接，比较像素差并查看样张。早期公开响应无测试私信，主人读信、导出均为 423。海报绘图仅使用公开字段和本地选项。|
|性能|独立数据库装入 302 份祝福。刷新到显示数量本轮约 195 ms，树上同时显示 15 份，能换组，1.5 秒内记录 74 次 requestAnimationFrame 回调。该数字反映本机浏览器调度，不等于低端真机实际帧率或并发承载量。|
|兼容性|Chrome 159、Edge 159、Firefox 162、WebKit 27.2 均跑通建树、自选色、WebP 上传、圆框保存、照片海报预览、访客跨会话留言与同步。|
|回归|node test.mjs、node layout.mjs、node cross.mjs、node d1-test.mjs、node v2.mjs 均通过。含 V1 核心流程、六种宽度及本地 workerd/D1 设计版本增改、读取权限和级联删除。|

**修复记录**：WebKit 对部分 WebP 的文件类型识别不一致，改用文件头和解码验证。过大请求在读取前直接拒绝可能影响后续连接，本地适配器改为主动处理请求流并关闭该连接。两项均已复测。仅一次性隔离测试库使用的临时凭证曾出现在一次失败的测试工具输出中，相关测试进程已关闭，测试改用不回显标头的请求方式。正式库凭证没有进入交付包。

**V2 截图**　[冬日海边](output/v2/scene1.png) · [壁炉小屋](output/v2/scene2.png) · [林间木屋](output/v2/scene3.png) · [极光雪原](output/v2/scene4.png) · [手机树页](output/v2/mobile.png) · [编辑器](output/v2/studio.png) · [调整挂件](output/v2/decorate.png) · [裁剪](output/v2/crop.png) · [照片挂件](output/v2/photo.png) · [触摸操作](output/v2/touch.png) · [礼物](output/v2/gifts.png) · [分享](output/v2/share.png) · [照片海报](output/v2/poster.png) · [无照片海报](output/v2/without-photo.png)

**限制**　未访问公网服务、未做真实手机、macOS Safari、应用内浏览器、系统分享投递、跨地域或并发压力测试。样张二维码来自已停止的隔离端口。照片默认不画入海报，但树上的照片是公开信息。手工放置可能相互遮挡，建议开启好友预览。原图不会上传，照片内容未自动审查。恢复码、数据库和备份需要单独保护。

## V1 原验收记录



2026-12-14，Windows，Node.js 24.19.0。项目 E:\ChristmasTree。最后一次 npm test、node cross.mjs、node layout.mjs、node d1-test.mjs 均正常结束。14 项在下表所列的本地范围内通过。浏览器真实运行，使用自动化会话、测试数据及独立后端时钟，没有公网部署。

|序号|项目|实际验证和结果|
|---|---|---|
|1|建树|在 Chromium 填写昵称和寄语，切换四个主题，创建并取得恢复码，其他引擎另测蓝色树。|
|2|专属链接|从分享界面取出地址，断言精确等于前端地址加树 UUID，剪贴板内容一致。第二棵树 ID 不同。|
|3|海报和二维码|依次选择雪夜、莓红、松绿并重新生成，用独立 jsQR 解码下载文件的二维码区域，三次均逐字匹配实际访问链接。|
|4|高清保存|浏览器实际触发三次下载，pngjs 读取尺寸均为 1440 × 2160。|
|5|多个好友|两个隔离浏览器上下文分别用礼物盒署名和雪花匿名提交。|
|6|同步|树主和两位访客页面都自动出现 2 份祝福。第二页另用 16 份挂件验证。|
|7|开信前限制|访客列表每项只有 id、kind，树主点击显示密封信息，页面无正文。树主携带有效授权并提交伪造时间，read、export 都返回 423。|
|8|定时开启|仅测试子进程推进至北京时间 2026-12-24 20:00 之后，已打开页面自动改变状态。主人点击两个挂件，分别看见签名信和匿名信。|
|9|访客隐私|解锁后访客点击仍显示密封，直接请求正文、导出返回 403。其他树主凭证也无法取得管理权限。|
|10|恢复身份|全新手机尺寸会话输入原恢复码，在恢复的数据库中重新取得管理权限并拆信。|
|11|导出与备份|在线快照检查举报记录，复制恢复到空目标后重启。浏览器下载 JSON 并核对 2 封信、正文和无管理摘要。另在临时目录运行初始化、备份、拒绝覆盖和恢复命令。|
|12|布局|真实浏览器截图。320、390、768、1024、1440、1920 六种宽度测量满组 15 个圆形挂件的中心距和宽度，无重叠，第二组可点击。减少动画模式通过。|
|13|服务重启|关闭测试进程，重新用原 SQLite 文件启动，刷新树主页仍显示两封信。再从备份独立启动验证恢复。|
|14|异常与权限|空值、超长文本、广告、脚本标记被拒，带 SQL 特殊字符的树 ID 查无结果。并发留言触发 429。测试错误密钥、跨树删信、无权删树、举报及树主审核保留，主人删单封后查无此信，删树后核对关联记录为零。|

## 补充验证

- start.cmd 已从项目目录实际构建并启动，浏览器访问 http://127.0.0.1:8787/，时间接口返回未开放。常规库初始树数为零。测试在 8989、8991、8992 和本地模拟器运行。
- npm run build 包含 TypeScript 类型检查与 Vite 打包，均通过。lucide-react 两条 use client 模块级指令提示仍在，纯浏览器构建运行正常。升级本地 Miniflare 测试依赖后 npm audit 报告 0 个已知漏洞。没有进行独立安全审计或公网压力测试。
- Chrome 159.0.8154.58、Edge 159.0.4402.55、Firefox 162.0、Playwright WebKit 27.2 各自完成建树、预览海报、独立访客留言、同步及窄屏检查。完整流程由 Playwright Chromium 执行。测试音乐开关和无系统分享能力时的剪贴板回退。未做听感评估或实际发送到社交平台。
- Miniflare 5 实际运行 workerd 和本地 D1，执行建表、建树、访客提交、允许源响应头、树主识别、读信时限及删树级联检查。线上 Workers、D1 和 GitHub Pages 均未调用。
- 排查并修复了树色按钮无障碍名称重复、背景光晕导致手机横向溢出、两个挂件的圆形点击范围相交。修正了测试脚本进程消息断言和匿名复选框定位。所有受影响用例已重新运行。

## 截图和样张

[电脑首页](output/playwright/home.png) · [手机首页](output/playwright/mobile.png) · [创建](output/playwright/create.png) · [分享](output/playwright/share.png) · [树主](output/playwright/tree.png) · [访客](output/playwright/friend.png) · [写信](output/playwright/write.png) · [拆信](output/playwright/letter.png)

[雪夜海报](output/playwright/poster-雪夜.png) · [莓红海报](output/playwright/poster-莓红.png) · [松绿海报](output/playwright/poster-松绿.png)

截图使用隔离时钟，海报二维码指向测试会话，测试结束后该地址停止服务。当前运行的网站会按真实时间生成自己的链接。

## 未覆盖和已知限制

- 未验证 Android、iOS、macOS 真机、正式 Safari、微信或其他应用内置浏览器。WebKit 与手机视口测试无法覆盖系统分享面板、长按保存、实际扫码和应用存储清理差异。
- 本机链接只对本机有效，跨设备通过隔离浏览器会话模拟。公网访问速度、免费配额和网络可达性尚未实测。
- 私信在服务器和备份中明文存储。服务端验证限制网站用户，拥有数据库文件或服务端管理权限的人能访问原始数据。恢复码属于持有者凭证，请防止外泄和丢失。
- 审核由基础规则、用户举报、树主处理组成。地址限流会影响共用出口的朋友。当前轮询拉取所有挂件元数据，适合小规模邀请。备份须主动运行。



## Pages Functions 与 Turnstile 连通性补充 · 2026-12-14

- 用户报告国内普通 4G 关闭代理后，探针静态页面、Pages Functions GET（641 ms）、POST（609 ms）、Service Binding 到现有 Worker（477 ms）、D1 只读（567 ms）通过。这些耗时为用户在其网络实测并报告。
- 修正测试 widget 的公开 Site Key 后，本机公网浏览器测得页面及 Functions、Worker、D1 正常，Turnstile 真实脚本与组件可加载（约 5.3 s）。此项不等同于挑战完成或服务器 Siteverify 成功；国内网络的 Turnstile 尚待用户复验。
- 测试 widget Secret 曾误入旧的公开部署；页面已更正，旧部署可能仍可按版本子域访问，因此须轮换测试 widget Secret。生产 Worker `TURNSTILE_SECRET` 当前为空，真实服务器校验未通过/未验收。
- 正式 GitHub Pages 入口尚未切换，仓库 `VITE_API_URL` 仍是 workers.dev。不得把 API 代理切换记录为完成，直到密钥配置、Turnstile 验证及切换后真实访问都经验证。

## Pages 代理与 CORS 检查 · 2026-12-14

- 探针的 `/api/time` 通过 Pages Function 与 Service Binding 调用生产 Worker 返回 HTTP 200。携带 `Origin: https://fxlgod.github.io` 时响应 CORS 允许该准确源；OPTIONS 预检 200，允许 GET、POST、OPTIONS 和 Authorization/Content-Type。
- `/api/worker` 与 D1 只读探针分别返回 200。公网 HTML 含修正后的公开 Turnstile Site Key，未发现 localhost、127.0.0.1、file: 开发地址。以上本机公网验证不替代国内网络复验；正式 GitHub Pages API 变量仍未切换。

## Turnstile 密钥处置核验 · 2026-12-14

- Cloudflare Dashboard 中生产 Widget `christmas-eve-production` 的公开 Site Key 匹配 `wrangler.toml`，且允许主机名为 `fxlgod.github.io`。正式 Worker `wrangler secret list` 为 `[]`，Secret 未设置，不能确认后台密钥与生产 Widget 的 Secret 匹配，也不能宣称服务端验证通过。
- 测试 Widget 已在 Cloudflare Dashboard 打开“旋转密钥”控件，等待用户本人完成凭证轮换。
- 四个旧探针部署 `8d01399f`、`82d8aab9`、`b98d6649`、`40328712` 当前仍可 HTTP 200 访问，HTML Site Key 与正确公开 Site Key 不一致；应清理。Wrangler 本次无法取得部署列表（网络 fetch 失败），未执行删除。
- PowerShell GUI 受本机产品策略阻止启动；密钥将由用户在本机交互式 Wrangler 提示输入。此次仅检查临时文件存在，未读取其内容。

- 用户报告测试 Widget Secret 已轮换，未保存新值；探针不需要该 Secret，后续不得重复轮换。Dashboard 状态等待安全返回 Widget 列表后核实。
