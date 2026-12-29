# ResourceHub（DSH 插件）

`dsh-resource-hub@0.3.3`（MIT）：极简的资源入口。不在面板里做搜索台；面板只负责**站点连通性、登录提示和开关**。真正的检索由当前会话的 DSH 模型调用 `resourcehub_search` 完成，并把真实抓到、可点击的资源直接列回当前会话。

仓库：<https://github.com/QzxLearn/dsh-resource-hub>。它是一个标准 DSH bundle（Host + Client + locale + icon + cordis patch），可把本目录作为本地插件安装，或用 DSH 插件管理器从 GitHub 仓库安装。

## 用户路径

1. 点侧栏「资源搜索」打开面板。默认总开关关闭（所有站点显示已暂停，侧栏小圆点灰色）。
2. 打开「资源搜索总开关」：Host 立即并发探测 7 个保留站点，显示 `可获取` / `需登录` 及延迟；侧栏图标圆点同步汇总（绿=全部可获取，黄=有需登录，蓝=检查中，灰=暂停）。
3. 看提示决定启用哪些站点（单站开关只影响对话检索；关闭总开关会取消探测并暂停全部）。
4. 回到当前会话直接说需求，例如「帮我搜一下 Adobe 全家桶破解版」。当前对话模型理解中文意图，调用 `resourcehub_search({query, keywords:["Adobe Creative Cloud", …]})`。
5. 插件读取 Host 实际开关/状态，只查询已开启且可访问的源：可直连的站点抓取真实条目；其它源给出可点的站内搜索入口或登录提示。模型把具体资源列在当前会话，**不下载、不安装、不接管下载器**。

## 站点覆盖

目录来自 GitHub 上公开维护的资源聚合清单（原文快照保存在 `data/sources/`）：

- 主要：`fmhy/edit` 的 `docs/gaming.md`、`docs/downloading.md`；`privateersclub/wiki` 的 `docs/download.md`。
- 交叉核对：`dwongdev/THE-OMEGATHREAD`、`banzoxOG/pirat`、privateersclub 的 software/useful、FMHY non-English/torrenting；快照与哈希在 `data/catalog.json` 的 `provenance`。
- 生成后共 **90 个站点 = 7 个保留的详细状态站点 + 83 个长尾可搜索站点**。长尾在每次工具返回里以 `more_search_links`、`sites_context` 缩略传递，全部上下文都会交给会话模型。
- 按维护策略，被标记风险或复验不可达/被拦截的站点会加入构建 blocklist，并从原始快照清理，不再进入面板、工具上下文或搜索链接；仅保留复验可访问的 6 个站点和需要登录的 CS.RIN.RU。

常用站点顺序（按通用程度/口碑整理，而非单纯字母序）：

1. CS.RIN.RU — 游戏补丁/资源论坛（需登录，保留）
2. LRepacks — 软件 RePack
3. Soft98 — 波斯语软件站
4. World of PC Games — 游戏/软件直链，已接搜索页直连适配器
5. Repacklab — 预激活重打包，已接搜索页直连适配器
6. GOG Revived — GOG 游戏离线包
7. Online Fix — 联机修复/整合资源

长尾包括 AnkerGames、ElAmigos、KaOsKrew、SteamGG、SteamUnderground、AstralGames、GameBounty、Gload、Ova Games、Mobilism/Nsane 论坛、Rutor、AppCake/AppKed、My Abandonware、Xatab 等；完整列表见 [data/catalog.json](data/catalog.json)。个别聚合条目可能已迁移或有多个镜像域名，长尾搜索入口为通用 `?s=`/站内搜索模板，不保证每个站点的搜索参数都完全匹配，但都会传给会话作为上下文。

## 真实探测与登录

- 总开关打开后，Host 用 Node `GET` 真实访问各保留站点入口（7s 超时），不是 Mock。
- `401/403` 且站点标记需登录 → `需登录`；其它公开站点 403/429 → `需验证`（Cloudflare/人机校验或限流，插件不绕过）；网络错误/超时/5xx → `不可达`。这些只说明当前这台机器、当前网络下的可达性。
- 可选登录 Cookie（仅从环境读取，不写入仓库/状态文件，也不会发给不相关站点）：
  - `RESOURCEHUB_COOKIE_CSRIN`（CS.RIN.RU）
  - 任意保留站点可用 `RESOURCEHUB_COOKIE_<ID 大写>`，如 `RESOURCEHUB_COOKIE_LREPACKS`。
  设置 Cookie 后重新点「重新检查」。当前只做连接级登录提示；CS.RIN.RU 等需登录论坛的真实帖子抓取尚未适配，设置了 Cookie 也不会伪造抓取结果（会给出站内搜索入口）。

截至 2026-12-29 最终复验：保留站点中 World of PC Games、Repacklab、LRepacks、Soft98、GOG Revived、Online Fix 为 `ready`，CS.RIN.RU 为 `login_required`。真实 Adobe 请求经 `resourcehub_search` 从 Repacklab 与 World of PC Games 抓到 12 条可点资源；其余 83 个长尾搜索入口与全部 90 个站点上下文仍随工具返回。

## 文件

- `host-v033.js`：Host 注册 `resourcehub_search` 工具、`/resource-hub/api/sources` 同源接口、生命周期清理。
- `core-v033.js`：目录加载、状态探测、开关持久化、HTML 搜索页适配器、检索编排、目录上下文构建。
- `client.js`：只调用 Host API 的真实状态面板与侧栏状态圆点（无直接第三方联网）。
- `data/catalog.json` 与 `data/sources/*.md`：生成的站点目录及公开聚合快照。
- `scripts/build-catalog.mjs`：从快照重建目录。
- `docs/API.md`：接口/状态/工具返回契约和可选环境变量。
- `tests/core.test.mjs`、`tests/smoke.cjs`：离线契约与 Host-backed 客户端交互测试（`npm test`）。

偏好保存在 `~/.dsh/resource-hub/state.json`；探测结果只在 Host 内存中缓存（检索前超过 10 分钟会刷新）。本仓库不自动提交或推送。
