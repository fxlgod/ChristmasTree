# 项目状态与交接 · 2026-12-14

## 当前接手状态（2026-12-14，优先于下方早期记录）

- 正式前端仍为 <https://fxlgod.github.io/ChristmasTree/>，GitHub Pages 构建变量 `VITE_API_URL` 已切换至 `https://christmas-tree-network-check-4nx.pages.dev`。新部署主页 HTTP 200；生产 JS bundle 指向 Pages Functions，不含 workers.dev、localhost、127.0.0.1 或 file: 地址。
- Pages Functions 的 `/api/*` 通过 `PRODUCTION_API` Service Binding 转发至原 Worker；Worker 和 D1 未更换。Pages `/api/time` 与 POST `/api/create` 已实际访问成功；通过 Service Binding 的 POST `/api/send` 无效令牌返回 403，确认 Siteverify 调用失败关闭。有效 Turnstile 挑战/令牌尚未由人工完成验证。
- Cloudflare Dashboard 的正式 Worker Secret 列表已显示 `TURNSTILE_SECRET` 为 `secret_text`；其值未读取或暴露。生产 Widget 的公开 Site Key 与 Worker 配置匹配，允许 hostname 为 `fxlgod.github.io`。旧错误预览部署已删除；探针现行部署和正式 API Worker 保留。
- `.github/workflows/deploy.yml` 固定 Wrangler 4.173.1。提交 `93f6d77` 的 Actions run `49300530443` 成功：Pages build/deploy 与 Worker job 均为 success；Worker 源码未变，因此按规则跳过上传。此前一次 workflow_dispatch 使用 Wrangler 3.90.0 失败，没有覆盖 Worker 或 D1。
- 本轮两棵隔离树均已确认清理，分别以公网查询验证为 404；临时 owner token 文件已删除。当前 D1 只读统计为 3 棵树、1 封祝福，大小 106,496 bytes；未触碰其余数据库记录。原本地数据库和源码备份仍在 `backup-predeploy-20261214-153725`，未上传；远程 D1 备份仍在 gitignore 路径 `backup-cloud/`。
- `.tools` 中的 `turnstile-secret.tmp` 与 `turnstile-sitekey.tmp` 已由文件资源管理器移至回收站；未读取文件内容。
- 用户先前报告 Pages 探针在关闭代理后的国内 4G 可用；随后又报告正式网站已通过本人关闭代理后的实际业务测试，手机流量基本正常，但不同 Wi-Fi 的稳定性有差异。具体业务测试项目及设备型号未提供，照片/删除、恢复码跨设备等仍按独立验收项跟踪。

**下一步**：用户可在出现问题的 Wi-Fi 上通过页面诊断查看故障域/耗时，并试用移动数据对照；不同网络的实际稳定性仍须按现场测试。其余照片、恢复码及剩余公网验收按既有清单继续。

## 网络容错优化 · 2026-12-14

- 用户报告正式网站已通过关闭代理后的实际业务测试；手机流量基本正常，但部分 Wi-Fi 网络连接很慢或无法建立。此处记录为用户实测反馈，不等同于助手在各 Wi-Fi 网络的独立测量。
- 前端 API 请求现在有 6 秒超时；`time/tree/read/blocks/export` 等只读动作最多执行 3 次（初次加 2 次重试），只对网络失败、502/503/504 重试。写入请求不自动重发，并以同步忙碌锁防止重复点击。
- 建树请求由浏览器为一次尝试生成稳定 request ID 与恢复凭证；Worker 在原有 `trees` 表按 ID 幂等写入，不增加表或迁移。相同尝试在响应丢失后重试会返回同一树；同 ID 不同内容拒绝为 409。重复留言继续由原有访客/树/内容去重及冷却规则阻止。
- API 读取失败自动检查 GitHub Pages、Pages API 和 Turnstile 脚本，显示各自结果/耗时，并提示可切换手机移动数据。Turnstile 加载单独设 6 秒超时；页面自动轮询改为单请求进行，连续失败后逐步延后至最多 60 秒，避免慢网络下重叠/重复请求。
- 网络失败不会主动关闭或清空祝福表单、建树表单和装扮编辑器；遇到未确定的建树结果，当前表单重试会复用同一 ID/凭证。无数据库变更，保持现有网址、架构、安全验证和免费套餐。
- 本地 `npm run build`、`npm test`、`npm run test:network` 均通过。网络故障测试使用本地隔离服务模拟三类域名不可达、自动轮询退避与创建响应丢失，不是公网压测。
- 提交 `57709eb` 的 GitHub Actions run `49308812756` 已全绿，Pages 与 Worker 均已部署，Worker 活动版本校验通过。部署后正式首页、JS bundle 和 Pages `/api/time` 均返回 HTTP 200；bundle 含网络诊断界面，未检出 `workers.dev`、`localhost` 或 `127.0.0.1`。本轮未创建生产测试树，未运行 D1 迁移或写入生产数据。
- 最终轮询退避修订 commit `e68933f` 的 Actions run `49311181996` 全绿，Pages 重新发布成功，Worker 源码无变化并跳过部署。公网最新首页、前端 bundle、Pages `/api/time` 均 HTTP 200；最新 bundle 含诊断/移动数据提示且不含 Worker 域名或本地地址。工作树干净。

## 早期部署记录（已由上方当前接手状态更新）

从 E:\ChristmasTree 原项目直接部署，没有重写业务代码。原目录没有 Git 仓库或历史记录；新建公开仓库 [fxlgod/ChristmasTree](https://github.com/fxlgod/ChristmasTree)，首个提交 `47f3c06`。公开清单排除数据库、备份、缓存、截图和压缩包。源码与本地数据库在部署前另存于 `backup-predeploy-20261214-153725`。

- Worker `christmas-eve-production-api` 已部署至 <https://christmas-eve-production-api.christmas-eve.workers.dev>，生产 D1 绑定 `DB`。`GET /api/time` 公网实测返回 200，解锁时间为 `2026-12-24T20:00:00+08:00`。
- D1 `christmas-eve-production`（APAC，ID `2ba96017-d960-4c34-902d-e234edf3fb88`）已应用 `schema.sql`。未导入本地记录。公网交互验收临时创建了 1 棵树和 1 封留言，等待确认清理；此前导出的 SQL 在 `backup-cloud/d1-precleanup-20261214.sql`，完整性检查通过，文件被 `.gitignore` 排除。
- Managed Turnstile widget 已创建，只允许 `fxlgod.github.io`。Site Key 在 `wrangler.toml`；Secret 尚未写入 Worker Secret Store，因为安全机制阻止自动读取及传送本地凭证。用户需在本机用项目内 Wrangler `secret put TURNSTILE_SECRET` 交互式粘贴本地临时文件内容，不要把密钥发到聊天或仓库。
- GitHub Pages Actions 发布源、HTTPS 与 `VITE_API_URL` 已配置；公网首页 <https://fxlgod.github.io/ChristmasTree/> 实测 HTTP 200。GitHub Secret `CLOUDFLARE_API_TOKEN` 已配置，`DEPLOY_CLOUDFLARE=true`。run `49260927215` 上传的 Worker 新版本 `5e82af00` 在 Cloudflare 控制台显示 100% 准备就绪，现有 workers.dev 路由仍正常；公网 `/api/time` 返回 200。run `49265082037` 暴露出 docs-only push 不应强制要求新 Worker 版本标记的问题；随后加入源码差异检测。run `49266057293` 验证修订成功：Pages build/artifact/deploy 全部成功，Worker job 明确检测无源码差异并跳过上传，整体运行 success。部署后 D1 只读计数仍为 1 tree、1 wish，写入 0，大小 106,496 bytes。后端有真实源码变化时的 run 标记校验尚待下次正常变更验证。
- Wrangler 安装在 E 盘项目 `.tools`；Cloudflare OAuth 登录现已恢复。Dashboard 显示 Workers Free 活跃且未记录付款方式；没有进行付费升级。连接 Cloudflare 使用进程级临时代理变量，不改变系统代理。
- 公网验收已实际覆盖首页、建树/分享、独立会话读取与发信、同步、五种场景选择、DIY 打开、礼物目录与推荐语、未解锁密封提示。访客公网树列表只含 `id,kind`，直接 `/api/read` 与 `/api/export` 返回 403。原树主会话打开编辑器成功；隔离测试树在公网成功下载雪夜、莓红、松绿三款 1440×2160 PNG，jsQR 解码结果均精确匹配正式 HTTPS 分享地址；海报仅本地忽略目录保存。照片实际上传删除、主人跨设备恢复、owner 凭证下 423、真实 Turnstile/防刷尚未验收。Playwright Chromium 对公网首页返回 200，桌面和移动视口截图保存在 `docs/public-acceptance/`。中国大陆普通网络与手机真机未验证；免费 Turnstile 不含中国境内服务，见 [DEPLOY.md](DEPLOY.md)。

**下一步**：现已验证 docs-only 更新会跳过 Worker 并成功发布 Pages；下一次真实 Worker 源码/配置变更时，核对唯一 run 标记是否对应活动的 100% 部署版本。Turnstile 用户选择稍后手动执行命令 `wrangler secret put TURNSTILE_SECRET`，在提示符粘贴 `.tools\turnstile-secret.tmp`（不可发到聊天）。真实 challenge/防刷、照片上传、主人恢复、全量额度监控、备份恢复、中国普通网络/真机测试仍待处理。最后按 action-time 确认流程清理隔离测试数据，核对 D1 计数，再更新文档与验收报告。

## V2.1 防刷交接 · 2026-12-14

此节取代下方 V1 的留言限流说明。worker.mjs 集中规则并对 send 执行事务式准入，新增 block、blocks、unblock、bulk 及仅本地 captcha 路由。schema.sql 新增 spam_salt、deliveries、senders、blocked 及索引，保留原表。storage.mjs 提供本地事务，server.mjs 负责本地数字验证。Verification.tsx 与 main.tsx 负责持久访客标识、额外验证、批量和黑名单界面，art.tsx 补充树主字段。test.mjs、v2.mjs、d1-test.mjs 已适配新请求。wrangler.example.toml 和 DEPLOY.md 补充 Turnstile 配置。没有新增 npm 依赖、提交或部署。

node security-test.mjs 仅使用 127.0.0.1 的 8994–8998 端口，node security-browser.mjs 使用 8999，node security-worker.mjs 仅用进程内模拟。详见 SECURITY-ACCEPTANCE.md 和 output/security/results.json。运行测试会更新隔离统计和截图。下一步在获准上线前为目标域配置免费 Turnstile，并仅做正常流量的真实交互验证。


## V2 交接 · 2026-12-14

升级前已备份 V1 本地库，保留原压缩包。无 Git 仓库。升级时仅执行幂等建表。主库和备份均含私人数据，未打包。V1 页面和数据流见下方，以下变更优先。

- Studio.tsx、studio.css 负责装扮草稿、最多 40 步撤销、指针捕获、裁剪及场景光效。main.tsx 接入预览、分享开关、访客推荐、减少动态和跨设备同步。art.tsx 共用 Canvas 绘制器，主树与海报使用同一组标准坐标，彩灯动画用 CSS。gifts.ts 追加原创 SVG、寓意和可编辑文案。art/scene0–4.png 为生成的四景与裸树源画，public 下使用 WebP。
- worker.mjs 与 schema.sql 增加 designs(tree, revision, design)，按树外键级联。无记录的树按 V1 显示。POST /api/design 复用原授权，整份替换、条件版本写入，过期返回 409。POST /api/tree 携带已知 revision 时省略没有变化的设计，客户端保留已知配置。公开字段白名单不含正文、署名、密钥；未新增读信接口。API 的礼物编号范围从 0–5 扩到 0–29。
- 仅保存装扮时提交照片。客户端检查字节签名、解码尺寸、用 Canvas 重绘并重新编码去除原有元数据。服务端限制格式、JPEG 头和尺寸、数量、总长度及频率。服务器不进行完整图像解码或图像内容识别。表内仅保存裁剪结果，后续恢复原图需重新选择源文件。
- server.mjs 提前处理超大请求。设计限制 155000 字节，其余接口仍为 4096 字节。不合法的字段、文件、冲突和权限明确报错。浏览器解码错误提示重新选择；不重试写入，不做替代存储。照片压缩按质量阶梯尝试，仍超限则提示更换。照片开关默认关，访客无法发布照片。页面选择的低动态偏好只存在本机。
- v2.mjs、cross.mjs、d1-test.mjs 补充触摸、跨浏览器、照片、并发、海报及本地 D1 覆盖。测试数据库和浏览器保留在 E 盘 .cache。V2 没有新增 npm 依赖。下一步在获准的独立测试环境中用 iOS 和 Android 实机验证扫码、相册、手势和保存。



目标是无需注册即可创建并分享圣诞树，平安夜由树主逐封拆信。空目录新建，无旧代码、历史版本或旧数据迁移。仅本机交付。未创建仓库、提交、部署、付费或更改云端资源。

## 结构与决策

- index.html、main.tsx、style.css 负责响应式交互、弹窗、分享和状态。art.tsx 负责树色渲染、SVG 挂件、雪、铃声与海报。art/ 保存源画，public/ 保存压缩插画和许可。采用本地字体和浏览器 Canvas 以避免把私人链接送给第三方二维码服务。
- server.mjs 只监听 127.0.0.1:8787，静态文件限 dist 和明确资源类型；API 复用 worker.mjs。storage.mjs 用 Node 24 内建 SQLite 实现所需的 D1 查询接口。schema.sql 建表并开启外键。SQLite/D1 是唯一业务数据源。
- worker.mjs 的 GET /api/time 返回服务端时间。其他请求全部 POST /api/ 加操作名。create、tree、send、report 支持公开交互，管理操作 remove、dismiss、delete 只对匹配树的持码人开放。read 与 export 还要求服务端到达北京时间 2026-12-24 20:00。公开列表仅查询挂件 ID 和种类，树主额外获得举报标志。客户端倒计时不参与授权。
- 公开 ID 为随机 UUID。浏览器生成 192 位随机秘密，恢复码组合 ID 和秘密。秘密只在本机凭证存储、恢复界面和 API 授权头出现，服务端只存 SHA-256 摘要。链接与海报不含秘密。该模式无需账号，代价是丢失全部副本不能恢复，泄露后不能自行轮换。只在可信设备上保存。
- 同步采用可见页面轮询，不依赖长连接。同步错误提示用户，刷新时不以空数组覆盖已知数据。手动刷新、标签页恢复可见和倒计时归零会重新核对服务端。15 个不相交挂件位置，超过时分组。共享页面仍会获取全部挂件元数据，小规模好友使用优先。
- package.json、package-lock.json、tsconfig.json、vite.config.ts、.npmrc、.gitignore、start.cmd 和 wrangler.example.toml 管理本地构建与后续部署。test.mjs、fixture.mjs、layout.mjs、cross.mjs、.playwright-env.mjs、d1-test.mjs 是隔离验收。review.mjs 用于本地首页预览缩图。
- 运行与恢复见 README.md，云端步骤见 DEPLOY.md，验收与限制见 ACCEPTANCE.md。保留 .cache 下的浏览器和 npm 缓存可避免重复下载。正式构建不含测试时钟、备份、原始插画或脚本。

## 错误处理与边界

- 必填项、长度、主题、挂件、链接和广告过滤在服务端执行。格式错误 400，请求长度缺失、为零或超过 4096 字节返回 413。参数化 SQL、React 文本插值、明确静态路径、来源限制和禁止缓存共同减小泄露面。
- 新树缺凭证 401，管理身份错误或来源不匹配 403，树或挂件不存在 404，未解锁 423。每分钟每来源建树 5 次，留言、举报各 12 次，超限 429。使用当前分钟和来源地址的摘要作桶，同一网络的人可能互相影响，不抵御分布式滥用。
- JSON 解析异常返回 400，数据层和未知故障返回 500，日志只写异常类型及代码。初始化、备份、恢复遇到文件或完整性异常直接失败。无数据库替代存储、伪成功、自动重发留言或后台迁移。
- 前端按功能判断无树、无挂件、空寄语和匿名署名。默认首个主题、首款海报、第一组、音乐关闭。只有用户勾选匿名才在表单省略署名。读取中、绘制中与提交中均有单独状态。权限和同步以 API 为准。异步绘图和刷新忽略失效响应，避免旧状态覆盖新选择。
- 剪贴板失败时提示手选，系统分享不可用时回退复制，用户取消系统分享不记为成功，其他异常提示保存或复制。设备存储写入失败提示保存恢复码。减少动态效果时停止动画。网页无可用本地存储或禁用脚本时不能保证完整使用。

## 下一步

获得公网发布授权后，先在独立免费测试环境用手机扫码完成一次跨设备全流程验证，再邀请朋友。



## 2026-12-14 · Pages Functions / Turnstile 接力

当前新增独立 Pages Functions 探针 `https://christmas-tree-network-check-4nx.pages.dev/`，API `/api/*` 经 Service Binding 转发到原 Worker，绑定生产 D1 的接口只读。用户报告国内 4G 下静态、GET、POST、Worker、D1 五项通过；本机浏览器也确认修正后的公开 Site Key 能加载 Turnstile 组件。Turnstile 真实挑战和 Siteverify 尚未验收。

一次探针配置错误曾把测试 widget Secret 放入公开页面；公开页面已更正并重新部署，但需用户在 Edge Cloudflare Dashboard 轮换测试 widget Secret。正式 Worker 尚缺 `TURNSTILE_SECRET`（只读检查 `secret list` 返回空）；用户需要交互式写入本机 `.tools\turnstile-secret.tmp` 内容，不要将密钥发入聊天。完成后验证国内真实挑战/服务器校验，再更新仓库变量 `VITE_API_URL` 指向 Pages 探针并验证原 GitHub Pages 地址及业务流程。当前正式前端仍直连 workers.dev。

## 2026-12-14 · Turnstile 密钥交接补充

已在 Edge Cloudflare 控制台核对生产 Widget Site Key 与 `wrangler.toml` 一致，主机名只有 `fxlgod.github.io`；Worker Secret Store 仍为空。测试 Widget 轮换按钮已展开，等待用户本人点击/确认。四个旧测试 Pages 预览地址仍 HTTP 200，且包含错误配置的 Site Key，必须删除。Wrangler Pages deployment list 此次网络失败，未删除。产品策略阻止启动 PowerShell GUI；用户需自行执行 CLI secret put 并粘贴本地临时密钥，确认 Worker secret 列表存在后方能验收 Siteverify。剩余工作：旋转测试 Secret、删除旧预览、设置生产 Worker Secret、由真实隔离操作触发 challenge 验证、清理本地临时文件、切换 GitHub `VITE_API_URL`、实际公网业务验收与国内网络复测。

## User update · 2026-12-14

用户报告已成功轮换探针测试 Widget Secret，但没有保存新值。该测试 Widget 只用于客户端加载，不需要把它的新 Secret 配入任何服务；不要再次轮换。仍需用户先离开可能显示该 Secret 的结果页，之后再由助手接管 Cloudflare 控制台并继续删除错误旧部署、配置正式 Worker Secret 与 Siteverify。
