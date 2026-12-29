# ResourceHub 资源搜索

在 DeepSeek Harness（DSH）里直接问「帮我找 Stardew Valley 的资源」或「哪些来源现在能用？」。ResourceHub 会优先查 CS.RIN.RU，必要时改查其他已开启的站点。需要登录时，可从回复打开桌面端右侧的内置浏览器。

[下载 v0.5.0](https://github.com/QzxLearn/dsh-resource-hub/releases/tag/v0.5.0) · [更新记录](CHANGELOG.md) · [工具与接口](docs/API.md) · [English guide](docs/DETAIL.md) · [MIT](LICENSE)

## 安装

桌面端已在 DSH `0.3.0-rc.5` 上验证。插件声明的 DSH 兼容范围是 `^0.3.0-rc.5`，运行环境为 Node.js 22 或更高版本。使用 DSH 自带运行环境时，无需单独编译插件。内置浏览器登录仅适用于 DSH Desktop。

### 在 DSH 桌面端安装

1. 在左侧打开 **插件 → 添加插件 → 安装第三方插件**。
2. 将下方完整地址粘贴到「包名或地址」。这是固定版本的安装包，包含运行所需文件。
3. 确认来源为本仓库、包名为 `dsh-resource-hub`，按提示安装并启用。若 DSH 提示需要重启，请按提示重启。
4. 打开左侧 **资源搜索**，开启总开关。回到任意对话，发送「列出当前已开启的资源来源」，即可检查安装结果。

```text
https://github.com/QzxLearn/dsh-resource-hub/releases/download/v0.5.0/dsh-resource-hub-0.5.0.tgz
```

也可以在同一个输入框使用 Git 来源 `github:QzxLearn/dsh-resource-hub#v0.5.0`。两种方式任选一种。GitHub 自动生成的 Source code 压缩包用于查看源码，安装时请选择上述 `.tgz` 文件。

### 在 DSH Web 中安装

安装到 Web 使用的 profile。下方命令以 `web` 为例，桌面端请使用上面的插件管理页。

```sh
dsh plugin --profile web add https://github.com/QzxLearn/dsh-resource-hub/releases/download/v0.5.0/dsh-resource-hub-0.5.0.tgz
```

若已下载 [安装包](https://github.com/QzxLearn/dsh-resource-hub/releases/download/v0.5.0/dsh-resource-hub-0.5.0.tgz) 和 [SHA256SUMS.txt](https://github.com/QzxLearn/dsh-resource-hub/releases/download/v0.5.0/SHA256SUMS.txt)，可先在下载目录用 PowerShell 核对 SHA-256，再从本地安装。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath ./dsh-resource-hub-0.5.0.tgz
Get-Content -LiteralPath ./SHA256SUMS.txt
```

两个摘要一致后，在同一目录执行 `dsh plugin --profile web add ./dsh-resource-hub-0.5.0.tgz`。若未自动载入，请重启对应的 Web 服务并刷新页面。

### 更新与卸载

在「插件 → 已安装」中找到 ResourceHub。若没有更新选项，先卸载旧包，再使用新版本的安装地址安装，避免同一插件重复加载。Web 用户可用 `dsh plugin --profile web remove dsh-resource-hub` 卸载。更新不会自动开启之前关闭的站点。

## 文字使用说明

### 第一次使用

总开关默认关闭，此时不会探测站点或发送搜索词。首次开启后，7 个常用站点开始检查，状态显示在每行右侧。更多来源按每页 10 个加载，每个站点默认关闭。开启想参与检索的站点后，直接回到对话即可，无需一直打开面板。

### 在对话里查资源和状态

| 可以这样问 | 插件会做什么 |
| --- | --- |
| 帮我找 Stardew Valley 的资源，附链接和摘要 | 先查论坛，命中后返回主题链接和实际读到的内容 |
| 只查 CS.RIN.RU 的 Stardew Valley 讨论 | 只查论坛，未登录时在回复下方提供按钮 |
| 当前开启的来源有几个能用？哪些支持直接检索？ | 分开报告可用数量和直接检索名单 |
| 列出所有来源，按是否开启和连接状态分组 | 检查 90 个来源，包括未开启的站点，保留现有开关 |
| 重新检查常用站点，告诉我哪些需要登录 | 强制复查 7 个常用站点并报告状态 |

### 登录和备用来源

1. 看到回复下方的 **登录 CS.RIN.RU** 后点击一次。右侧内置浏览器将打开登录页，按钮进入等待状态。
2. 在论坛页面完成登录。插件会用同一浏览器会话复查身份，成功后自动隐藏按钮，聊天仍停在原对话。不要在聊天中发送账号、密码或 Cookie。
3. 在原对话中发送「继续查询」。若登录中断，关闭未完成的登录标签后可重试。等待 15 分钟后也可重新点击。
4. 若从「资源搜索」面板发起登录，验证后会自动返回面板。若按钮无法打开，请先进入桌面端的一个会话，确认右侧浏览器可用。

普通请求在论坛未登录、会话过期、站点关闭、未命中或读取失败时会自动使用其他已开启且可达的来源。明确要求只查论坛时不会切换来源。论坛命中后，插件最多提取两个主题的简短正文并移除链接中的会话参数。没有取到正文时只列标题和链接。插件不会代为下载或安装文件。

### 如何解读结果

| 显示 | 含义和可选操作 |
| --- | --- |
| 可获取 | 站点可达。只有开关已开启的站点才计入当前可用数量 |
| 可直接检索 | 插件能直接读取站内结果。其他可达站点可通过站内入口或 DSH 网页搜索服务提供结果 |
| 需登录 | 登录后重新查询。CS.RIN.RU 可以直接点击回复里的按钮 |
| 需验证 | 站点限制访问或要求人机验证，本次无法直接读取 |
| 不可达 | 网络超时或服务异常，可稍后要求重新检查 |
| 已暂停 | 总开关关闭。打开侧栏「资源搜索」恢复检查与检索 |

对话与侧栏共用 10 分钟的状态缓存。列出全部来源时，插件可以检查未开启的站点，但不会向其发送搜索词。只想检查当前会用到的来源时，请说「只检查已开启的来源」。

## 会话工具

| 工具 | 用途 |
| --- | --- |
| `resourcehub_search` | 默认优先论坛并可回退，`source: "csrin"` 限定论坛 |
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
- 在桌面端登录时，Cookie 由工作区的内置浏览器管理。插件仅在目标站点内复查登录并提取结果，不扫描系统浏览器，不把登录表单或原始 Cookie 发给模型。退出 DSH 后可能需要重新验证。
- 搜索词会发送给本次查询所使用的站点。论坛命中后不会再把关键词交给其他来源。回退时可能使用 DSH 配置的网页搜索服务。搜索结果与帖子摘录会进入当前对话，请按所选模型的隐私设置使用。
- 如需了解凭据库和环境变量的兼容方式，请参阅 [API 说明](docs/API.md#可选登录态)。

## 开发和打包

仓库使用原生 JavaScript，无需构建运行时。Host 入口为 `index.js`，站点检查与检索逻辑在 `core.js`，客户端在 `client.js`。原始目录快照与离线测试仅供开发使用。

```sh
npm test
npm run release:pack
```

`release:pack` 会先执行离线测试，再核对清单、版本、语言文件和打包内容，将安装包与 `SHA256SUMS.txt` 写到 `dist/`。只有更新站点目录时才需要运行 `npm run build:catalog`。

参考 DSH 官方的[插件打包与安装](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.zh.md)、[插件管理](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-plugin-manager/README.zh.md)和[插件展示元信息](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/cookbook/adding-a-package.zh.md#plugin-display-metadata)。
