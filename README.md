# ResourceHub 资源搜索

在 DeepSeek Harness（DSH）里直接问「帮我找 Stardew Valley 的资源」或「哪些来源现在能用？」。搜索时优先检查 CS.RIN.RU 登录态。需要你操作时，DSH Desktop 会打开右侧浏览器。登录后自动继续原查询。

[下载 v0.6.0](https://github.com/QzxLearn/dsh-resource-hub/releases/tag/v0.6.0) · [更新记录](CHANGELOG.md) · [工具与接口](docs/API.md) · [English guide](docs/DETAIL.md) · [MIT](LICENSE)

## 安装

桌面端已在 DSH `0.3.0-rc.5` 上验证。插件声明的 DSH 兼容范围是 `^0.3.0-rc.5`，运行环境为 Node.js 22 或更高版本。使用 DSH 自带运行环境时，无需单独编译插件。内置浏览器登录仅适用于 DSH Desktop。

### 在 DSH 桌面端安装

1. 在左侧打开 **插件 → 添加插件 → 安装第三方插件**。
2. 在「包名或地址」中粘贴下方固定版本地址，或填入本地安装包 `dsh-resource-hub-0.6.0.tgz` 的绝对路径。
3. 确认来源为本仓库、包名为 `dsh-resource-hub`，按提示安装并启用。若 DSH 提示需要重启，请按提示重启。
4. 打开左侧 **资源搜索**，开启总开关。回到任意对话，发送「列出当前已开启的资源来源」，即可检查安装结果。

```text
https://github.com/QzxLearn/dsh-resource-hub/releases/download/v0.6.0/dsh-resource-hub-0.6.0.tgz
```

也可在同一个输入框使用 Git 来源 `github:QzxLearn/dsh-resource-hub#v0.6.0`。GitHub 自动生成的 Source code 压缩包用于查看源码，安装时请选择上述 `.tgz` 文件。

### 在 DSH Web 中安装

安装到 Web 使用的 profile。下方命令以 `web` 为例。Web 无法使用桌面端的账密管理和右侧登录流程。

```sh
dsh plugin --profile web add https://github.com/QzxLearn/dsh-resource-hub/releases/download/v0.6.0/dsh-resource-hub-0.6.0.tgz
```

若已下载 [安装包](https://github.com/QzxLearn/dsh-resource-hub/releases/download/v0.6.0/dsh-resource-hub-0.6.0.tgz) 和 [SHA256SUMS.txt](https://github.com/QzxLearn/dsh-resource-hub/releases/download/v0.6.0/SHA256SUMS.txt)，可先在下载目录用 PowerShell 核对 SHA-256，再从本地安装。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath ./dsh-resource-hub-0.6.0.tgz
Get-Content -LiteralPath ./SHA256SUMS.txt
```

两个摘要一致后，在同一目录执行 `dsh plugin --profile web add ./dsh-resource-hub-0.6.0.tgz`。若未自动载入，请重启对应的 Web 服务并刷新页面。

### 更新与卸载

在「插件 → 已安装」中找到 ResourceHub。若没有更新选项，先卸载旧包，再使用新版本的安装地址安装，避免同一插件重复加载。Web 用户可用 `dsh plugin --profile web remove dsh-resource-hub` 卸载。更新不会自动开启之前关闭的站点。

## 文字使用说明

### 第一次使用

总开关默认关闭，此时不会探测站点或发送搜索词。首次开启后，7 个常用站点开始检查，状态显示在每行右侧。更多来源按每页 10 个加载，每个站点默认关闭。开启想参与检索的站点后，直接回到对话即可，无需一直打开面板。

### 在对话里查资源和状态

| 可以这样问 | 插件会做什么 |
| --- | --- |
| 帮我找 Stardew Valley 的资源，附链接和摘要 | 先查论坛，命中后返回主题链接和实际读到的内容 |
| 只查 CS.RIN.RU 的 Stardew Valley 讨论 | 只查论坛，需要登录时暂停，验证通过后自动继续 |
| 当前开启的来源有几个能用？哪些支持直接检索？ | 分开报告可用数量和直接检索名单 |
| 列出所有来源，按是否开启和连接状态分组 | 检查 90 个来源，包括未开启的站点，保留现有开关 |
| 重新检查常用站点，告诉我哪些需要登录 | 强制复查 7 个常用站点并报告状态 |

### 跟着一次搜索完成登录

1. 在 DSH Desktop 发出查询，留意输入框上方的进度。**会话有效**时直接查论坛，不读账密文件。
2. **会话缺失或过期**时，本次搜索暂停。已有本地账密时，插件在当前工作区的浏览器里尝试一次正常登录。成功就继续查询。
3. **没有账密、自动登录失败或需要验证**时，右侧打开论坛登录页，输入框上方显示本地文件位置。可直接在右侧登录，或在插件的独立表单填写账密，点 **保存并填入右侧**，再到右侧确认登录。保存即允许以后自动登录。不要把账密或 Cookie 发到对话里。
4. **验证通过**后，原查询在同一次工具调用中继续，无需发送「继续」。等待时不调用模型，也不查其他来源。点 **取消等待**、关闭未完成的登录标签或等待 15 分钟会结束本次查询。需要时可重新发起。

单独询问站点状态不会启动登录。也可以从状态回复或「资源搜索」面板手动登录。没有可用的桌面登录界面时，本轮搜索会停止。

普通请求仅在论坛开关关闭、无匹配或论坛不可用时使用其他已开启且可达的来源。明确要求只查论坛时不会切换来源。命中后最多提取两个主题的简短正文并移除链接中的会话参数。没有取到正文时只列标题和链接。

### 查看和删除本地账密

在 **资源搜索 → CS.RIN.RU → 管理本地账密** 中，可查看、更新、删除账密。点 **查看本地账密** 后可在本机看到明文，切离窗口或 20 秒后自动隐藏。请在没有共享屏幕或桌面自动化时查看。删除文件不会退出已有会话。

默认文件是 `~/.dsh/resource-hub/csrin.credentials.json`。配置了 `DSH_HOME` 时使用该目录。文件只存密文，密钥由当前 DSH 桌面配置的 IndexedDB 保存。单独打开文件看不到明文。清除桌面应用数据或更换配置后，可能需要重新保存账密。

已有加密文件的用户无需迁移。可在启动 DSH 前设置以下环境变量，变更后重启 DSH。

| 环境变量 | 作用 |
| --- | --- |
| `RESOURCEHUB_CSRIN_CREDENTIALS_FILE` | 指定以 `.credentials.json` 结尾的绝对路径，建议放在仓库外。仅切换位置，不自动移动旧文件 |
| `RESOURCEHUB_CSRIN_CREDENTIALS` | 提供原桌面配置生成的完整加密 JSON，优先于文件，插件只读。不要填写明文用户名或密码 |
| `RESOURCEHUB_COOKIE_CSRIN` | 可选的会话 Cookie。仅在没有内置浏览器会话和 DSH 凭据库记录时使用 |

优先使用加密文件。不要把凭证写入仓库、命令历史或模型提示词。使用环境变量前请考虑同一进程及子进程的读取权限。

### 如何解读结果

| 显示 | 含义和可选操作 |
| --- | --- |
| 可获取 | 站点可达。只有开关已开启的站点才计入当前可用数量 |
| 可直接检索 | 插件能直接读取站内结果。其他可达站点可通过站内入口或 DSH 网页搜索服务提供结果 |
| 需登录 | 搜索会自动等待登录，检查状态时也可点击回复中的登录按钮 |
| 需验证 | 站点限制访问或要求人机验证，本次无法直接读取 |
| 不可达 | 网络超时或服务异常，可稍后要求重新检查 |
| 已暂停 | 总开关关闭。打开侧栏「资源搜索」恢复检查与检索 |

对话与侧栏共用 10 分钟的状态缓存。列出全部来源时，插件可以检查未开启的站点，但不会向其发送搜索词。只想检查当前会用到的来源时，请说「只检查已开启的来源」。

## 会话工具

| 工具 | 用途 |
| --- | --- |
| `resourcehub_search` | 默认优先论坛，`source: "csrin"` 限定论坛。两种模式均等待登录 |
| `resourcehub_list_sources` | 只读检查，`scope` 支持 `all`、`enabled`、`top`，`refresh: true` 可强制复查 |

普通搜索不再附上全目录。完整字段与状态定义见 [API 说明](docs/API.md)。

## 站点覆盖

目录来自 GitHub 上公开维护的资源聚合清单（原文快照保存在 `data/sources/`）：

- 主要：`fmhy/edit` 的 `docs/gaming.md`、`docs/downloading.md`；`privateersclub/wiki` 的 `docs/download.md`。
- 交叉核对：`dwongdev/THE-OMEGATHREAD`、`banzoxOG/pirat`、privateersclub 的 software/useful、FMHY non-English/torrenting；快照与哈希在 `data/catalog.json` 的 `provenance`。
- 共 **90 个站点**，包括 7 个常用站点和 83 个按需加载的目录站点。站点是否开启与当前连接状态分别记录。
- 按维护策略，被标记风险或复验不可达/被拦截的站点会加入构建 blocklist，并从原始快照清理，不再进入面板、工具上下文或搜索链接；仅保留复验可访问的 6 个站点和需要登录的 CS.RIN.RU。

常用站点顺序（按通用程度/口碑整理，而非单纯字母序）：

1. CS.RIN.RU — 游戏补丁/资源论坛（需登录，保留；已接登录后检索适配器）
2. LRepacks — 软件 RePack
3. Soft98 — 波斯语软件站
4. World of PC Games — 游戏/软件直链，已接搜索页直连适配器
5. Repacklab — 预激活重打包，已接搜索页直连适配器
6. GOG Revived — GOG 游戏离线包
7. Online Fix — 联机修复/整合资源

长尾包括 AnkerGames、ElAmigos、KaOsKrew、SteamGG、SteamUnderground、AstralGames、GameBounty、Gload、Ova Games、Mobilism/Nsane 论坛、Rutor、AppCake/AppKed、My Abandonware、Xatab 等；完整列表见 [data/catalog.json](data/catalog.json)。个别聚合条目可能已迁移或有多个镜像域名，长尾搜索入口为通用 `?s=`/站内搜索模板，不保证每个站点的搜索参数都完全匹配，仅启用后才向会话提供搜索链接。

## 数据和隐私

- 站点偏好保存在 DSH 用户目录下的 `resource-hub/state.json`。探测结果保留在 Host 内存中。安装包不含本地偏好、浏览器数据或测试记录。
- 在桌面端登录时，Cookie 由工作区的内置浏览器管理。插件不读取你在论坛输入的账密。选择保存的账密在桌面端加密，只有登录时会填入论坛表单。账密、密文、文件路径和原始 Cookie 均不进入模型工具结果。
- 搜索词会发送给本次查询所使用的站点。论坛命中后不会再把关键词交给其他来源。回退时可能使用 DSH 配置的网页搜索服务。搜索结果与帖子摘录会进入当前对话，请按所选模型的隐私设置使用。
- 如需了解凭据库和环境变量的兼容方式，请参阅 [API 说明](docs/API.md#可选登录态)。

## 开发和打包

仓库使用原生 JavaScript，无需构建运行时。Host 入口为 `index.js`，站点检查与检索逻辑在 `core.js`，客户端在 `client.js`。原始目录快照与离线测试仅供开发使用。

```sh
npm test
npm run release:pack
```

`release:pack` 在 Git 工作区里执行离线测试、暂存内容审计和安装包校验，将安装包、`SHA256SUMS.txt` 与发布说明 `RELEASE.md` 写到 `dist/`。只有更新站点目录时才需要运行 `npm run build:catalog`。

在 Codex 中发版时，仓库会使用 [resourcehub-release Skill](.agent/skills/resourcehub-release/SKILL.md)。推送指向 main 历史中对应版本提交的 `vX.Y.Z` 标签后，[GitHub Actions](.github/workflows/release.yml) 自动复查版本和凭证、运行测试、发布安装包和校验文件，随后下载两个附件逐字节核对。普通分支推送不会发布。

参考 DSH 官方的[插件打包与安装](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.zh.md)、[插件管理](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-plugin-manager/README.zh.md)和[插件展示元信息](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/cookbook/adding-a-package.zh.md#plugin-display-metadata)。
