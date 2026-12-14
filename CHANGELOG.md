# 版本更新

## 2026-12-14 · 网络容错

- Pages API 请求增加 6 秒超时；有限重试仅用于幂等读取，写入请求不自动重放。刷新忙碌锁与失败退避避免慢网络下轮询重叠或反复请求。
- 创建树增加客户端稳定 request ID，并由原有 D1 `trees` 行支持幂等重试，不新增表或迁移；留言仍使用服务端既有冷却和重复内容拦截。
- 新增 GitHub Pages、Pages API、Turnstile 三项连通性检测、各自耗时与失败说明；网络故障提示切换手机移动数据。表单和装扮状态在请求失败时继续保留。
- 新增 `npm run test:network`，在隔离本地环境验证网络故障识别、响应丢失后的建树重试和留言去重。构建及既有业务测试通过；本轮发布状态另见 STATE.md。
- commit `57709eb` / Actions run `49308812756` 已成功发布 Pages 与 Worker。公网首页、前端 bundle、Pages API `/api/time` 检查均通过；没有触碰生产 D1 数据。
- commit `e68933f` / Actions run `49311181996` 部署轮询退避修订；Pages 发布成功，Worker 因无源码变化而跳过。最新公网首页、JS bundle 与 Pages API 均 HTTP 200。

## 2026-12-14 · Pages Functions API 切换

- GitHub Pages 的 `VITE_API_URL` 改为 Cloudflare Pages Functions 入口；请求通过 Service Binding 转至既有 Worker，正式网址、Worker、D1 和解锁时间保持不变。
- 配置生产 Worker `TURNSTILE_SECRET`（Cloudflare Secret Store 类型为 secret_text）；有效挑战令牌尚待实际人工交互验证。错误的旧 Pages 预览部署已删除；隔离测试树待清理。
- workflow 固定 Wrangler 4.173.1，以匹配 `deploy --message` 参数；后续 run `49300530443` 已验证 Pages/Worker jobs 全绿。
- 验证 Pages API GET 与 POST、原站 CORS、真实无效令牌被服务端拒绝、前端 bundle 不含 workers.dev/本地地址。未完成完整功能验收和国内切换后复测。
- commit `93f6d77` 的 GitHub Actions run `49300530443` 已全绿，Pages 发布成功；未变更 Worker 源码，CI 正确跳过上传。两棵隔离测试树均已清理并公网确认 404，D1 现有其余数据未更改。
- 有效 Turnstile token、国内切换后复测、手机真机及照片/海报/恢复码/完整业务验收仍待完成。本机 `.tools` 中 Secret 与 Site Key 临时文件随后已由文件资源管理器移至回收站，未读取内容。

## 公网交互验收进展 · 2026-12-14

- Cloudflare Wrangler 与 GitHub CLI 登录已确认；Cloudflare Dashboard 显示 Workers Free 活跃且未绑定付款方式，没有执行升级。
- 在公网使用隔离数据完成建树、分享、独立访客读取、访客留言及树主会话同步；解锁前树主与访客界面均显示密封提示。
- 访客直接调用公网 API 时，树列表只返回 `id,kind`，未解锁正文未下发；直接 `/api/read` 和 `/api/export` 均为 HTTP 403。
- 核验首页五个场景切换、DIY 编辑器入口和 30 种礼物目录/推荐语可见；实际照片上传、海报二维码、恢复码及直接 API 保密尚未验收。
- 原树主浏览器成功进入装扮编辑器，照片面板已显示；当前 IAB 未打开文件选择器。使用隔离测试树在公网下载雪夜、莓红、松绿三款 1440×2160 PNG，并用 jsQR 确认三张二维码均精确指向该树的 HTTPS 分享链接。文件仅保存在被忽略的本地验收目录，没有推送；照片实际上传/显示/删除仍未验证。
- 2026-12-14 使用 Playwright Chromium 对公网首页做只读检查，HTTP 200，标题和正式 HTTPS 地址正确；保存桌面 1440×900 与移动视口 390×844 实际页面截图至 `docs/public-acceptance/`。
- 远程 D1 预清理 SQL 备份通过 SQLite `integrity_check`，只包含当前测试树/留言与 schema/init 项；备份目录已加入 `.gitignore`，禁止推送。
- 正式 D1 暂有 1 棵测试树和 1 封测试祝福，尚未清理。Turnstile 服务端 Secret 尚未配置；自动 Worker 发布失败，完整部署验收未完成。
- 先前创建的一枚 Cloudflare Token 曾在自动化可访问页面文本中显示，之后创建了新的单 Worker Token 并按用户授权保存到 GitHub Secret。当前 Token 仅限现有 Worker，无法发布账户级 workers.dev 子域；在确认账户级权限及轮换方案前，不应假定旧 Token 已撤销。

## 自动部署凭证复核 · 2026-12-14

- 按用户授权创建并保存 GitHub Secret `CLOUDFLARE_API_TOKEN`，启用仓库变量 `DEPLOY_CLOUDFLARE=true`。Actions run `49260927215` 上传了 Worker 脚本；Cloudflare 控制台显示新版本 `5e82af00` 为 100% 准备就绪且 workers.dev 路由存在。因此脚本实际已发布，Wrangler 随后的 `/workers/subdomain` 请求返回 Cloudflare 10000，导致 job 标红。没有修改 D1 数据；随后远程只读查询仍为 1 棵测试树、1 封测试祝福，写入 0 行。
- 同一 run 的 Pages build 与 artifact upload 成功，deploy-pages 因 artifact 元数据未找到而失败；此前 Pages run `49258707105` 成功，公网首页与 Worker `/api/time` 仍实测 HTTP 200。
- 该 `/workers/subdomain` 错误是在脚本上传后出现，现有 workers.dev 仍运行新版本，当前没有证据证明需要额外账户级写权限；不扩大 Token。需要查明具体 Wrangler 子域调用及为何其错误使 job 标红。Turnstile Secret 仍按用户选择待稍后手动输入。
- 修订 `.github/workflows/deploy.yml`：Worker 源码/配置无差异时（如 docs-only push）跳过部署；真实部署携带唯一 Actions run/attempt 消息，并通过 Cloudflare deployment-list API 核对对应版本处于 100% 流量。Wrangler 非零退出仍会显示，且验证不通过会使 job 失败。Pages 部署增加一次重试，第二次失败仍使 job 失败。commit `8a04423` 推送此修订；run `49266057293` 验证了 docs-only 路径及 Pages 部署成功。

- Actions run `49266057293` 验证差异检测修订：GitHub Pages build、artifact 上传与 deploy 全部成功；Worker 源码没有变化，部署步骤正确跳过。公网首页返回 HTTP 200，API 解锁时间保持北京时间 2026-12-24 20:00；正式 D1 只读计数仍为 1 棵隔离树、1 封测试祝福，写入 0 行，数据库大小 106,496 bytes。

## 公网部署准备 · 2026-12-14

- 新建独立公开 GitHub 仓库，按 `.gitignore` 排除本地数据库、备份、截图、缓存及压缩包；加入 GitHub Pages / Cloudflare Workers Actions 工作流。
- 创建干净 Cloudflare D1 生产库并应用 V2.1 schema；创建仅允许 `fxlgod.github.io` 的真实 Managed Turnstile widget；部署 `christmas-eve-production-api` Worker。
- 本地预览提示仅在开发构建显示，防止 `127.0.0.1` 文案进入生产静态资源。
- GitHub Pages Actions run `49247113714` 成功，公网首页现可访问 `https://fxlgod.github.io/ChristmasTree/` 并已浏览器实测；Worker `GET /api/time` 公网返回 200。
- 没有迁移本地树或祝福，没有付费升级。真实 Turnstile Secret、GitHub Actions Worker Token 和完整公网验收仍待完成；详见 DEPLOY.md、STATE.md 和 ACCEPTANCE.md。

## V2.1 · 2026-12-14 · 留言防刷

- 在服务端实施 30 秒全站冷却、北京时间每天每树 5 封和全站 30 封上限，增加原子准入、防重复提交和归一化去重。
- 保留 IP 请求频率检测，增加访客标识、共享网络额外验证、整树流量检测和 Turnstile 服务端校验。本地运行无需云端密钥。
- 新增树主拉黑、解除、批量删除，旧留言可批删。升级前后均已备份。详见 [安全报告](SECURITY-ACCEPTANCE.md)。


## V2 · 2026-12-14

- 保留雪夜小镇与四款 V1 树色，新增冬日海边、壁炉小屋、林间木屋、极光雪原。首页可预览，主人可从树页保存装扮。
- 新增独立装扮编辑器、自由配色与三色渐变、树顶和树下陈设、三种灯串排列与三种闪烁节奏、触摸拖放、撤销、恢复默认与好友挂件预览。
- 新增五种照片框与本机裁剪压缩。每棵树最多三张公开照片。海报默认排除照片，可手动开启。
- 保留旧六种挂件编号，扩展至 30 种 SVG 礼物、30 条寓意、60 条可编辑的推荐祝福。
- 新增独立 designs 表和版本冲突保护。原链接、凭证、留言、时间限制和备份机制延续。新增暂停动态效果选项。
- 修复超大请求后的连接中断、WebKit 对部分 WebP 文件类型识别不一致和极光动画边缘问题。

## V1 · 2026-12-14

创建、邀请、留言、定时开信、举报、导出与本地备份。原验收记录见 ACCEPTANCE.md 下半部分。


## Pages Functions 国内网络探针进度 · 2026-12-14

- 新建独立 Pages 项目 `christmas-tree-network-check`，通过 Service Binding 代理至原 Worker，D1 接口为只读。用户报告国内 4G 下静态、GET、POST、Worker 代理、D1 五项均成功。
- 纠正探针 Turnstile Site Key 与 Cloudflare 控制台值不一致的问题，重新部署后本机确认 Turnstile 组件加载成功。旧部署曾包含误填的测试 Secret，需用户轮换该测试 widget Secret；正式 Worker Secret 也尚未设置。
- 正式网站入口和 GitHub Actions 变量暂未更改；等待用户完成安全密钥步骤并进行国内 Turnstile 验证后再切换。

## Turnstile 密钥处置核验 · 2026-12-14

- 核对正式 Cloudflare Widget Site Key 与 Worker 配置一致；主机名限制仍为 `fxlgod.github.io`，正式 Worker Secret 尚未配置。
- 测试 Widget 轮换密钥控件已在 Edge 打开，待用户本人确认；旧测试部署仍公开可访问，需删除。
- Wrangler Pages 部署列表因网络错误未取回；PowerShell GUI 启动被本机产品策略阻止。没有设置密钥、删除部署或切换正式 API 变量。

- 用户报告探针测试 Widget Secret 已轮换、未保存新值。探针不需配置此 Secret；后续不再轮换，继续处理生产 Worker Secret 与旧部署清理。
