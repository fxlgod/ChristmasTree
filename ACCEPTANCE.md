# 圣诞不失约 · 本地验收报告

## 公网部署预验收 · 2026-12-14

这是部署进行中的证据记录，不代表正式网站已完成验收。

|项目|实际结果|
|---|---|
|公开代码仓库|已创建 `https://github.com/fxlgod/ChristmasTree`，首提交 `47f3c06`。原项目无 Git 历史。检查提交清单未包含 data、output、zip、缓存、数据库、备份、dotenv 或证书文件。Actions 暂停时推送；尚未发布 Pages。|
|备份|项目源码压缩包和部署前 `data/` 完整复制保存在 E 盘 `backup-predeploy-20261214-153725`。原始数据库未删除、未迁移。|
|Cloudflare D1|`christmas-eve-production` 已按 `schema.sql` 建表；查询证实 8 张业务表、1 行 `spam_salt`，树、祝福、装扮、防刷账本及黑名单均为 0 行。运行区域 APAC；远程命令返回正常。|
|Cloudflare Worker|`christmas-eve-production-api` 已部署；公网 `GET https://christmas-eve-production-api.christmas-eve.workers.dev/api/time` 实际返回 HTTP 200 JSON，`open:false`，解锁时刻与北京时间 2026-12-24 20:00 一致。|
|GitHub Pages|Actions run `49247113714` 成功，HTTPS 已强制开启。真实公网首页 `https://fxlgod.github.io/ChristmasTree/` 在浏览器实际打开，标题、创建入口、五个场景选项、倒计时及树画面可见；仅首页视图已验收。|
|Turnstile|真实 Managed widget 已创建，hostname 为 `fxlgod.github.io`，公开 Site Key 已配置。真实 Secret 尚未写入 Worker Secret Store；因此额外验证分支尚未上线验收，当前须失败关闭。|
|GitHub Pages / Actions|Pages 前端部署成功。Worker job 由 `DEPLOY_CLOUDFLARE=false` 跳过；需 GitHub Secret `CLOUDFLARE_API_TOKEN` 才能自动部署 Worker。|
|国内网络与移动真机|未验证。当前操作机启用了 FlClash，公网请求不能代表大陆普通无代理网络。Cloudflare 官方免费 Turnstile 不提供中国境内服务；相关可用性风险见 DEPLOY.md。|

仍未完成的公网验收：建树与清理隔离测试树、跨浏览器发送与同步、DIY/五场景操作/照片/30礼物/海报二维码、主人恢复权限、开信时限与导出权限、真实 Turnstile、防刷边界、手机实机与国内普通网络、D1 云端备份及更新后持久化。不能把部分部署状态宣传为完整功能验收。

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


