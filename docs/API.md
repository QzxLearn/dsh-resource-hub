# ResourceHub API 与工具契约

## 同源 UI 接口

`GET /resource-hub/api/sources`（`auth: required`，owner 会话）返回 Host 当前状态：

```json
{
  "ok": true,
  "masterEnabled": true,
  "items": [{
    "id": "csrin", "name": "CS.RIN.RU", "domain": "cs.rin.ru",
    "url": "https://cs.rin.ru/forum", "loginUrl": "https://cs.rin.ru/forum/ucp.php?mode=login",
    "enabled": true, "status": "login_required", "latencyMs": 2846,
    "requiresLogin": true, "detail": "login_missing", "checkedAt": "2026-12-29T06:25:00.000Z",
    "loginConfigured": false, "credentialSource": null, "environmentConfigured": false, "loginReason": "missing"
  }],
  "meta": { "mock": false, "checking": false, "topTotal": 7, "tailTotal": 83, "tailPageSize": 10, "catalogTotal": 90, "checkedAt": "…" }
}
```

`POST /resource-hub/api/sources` body 为以下之一：

```json
{ "action": "toggle-master", "enabled": true }
{ "action": "toggle-source", "id": "repacklab", "enabled": false }
{ "action": "refresh" }
{ "action": "login", "id": "csrin", "cookie": "<浏览器 Cookie 请求头>" }
{ "action": "logout", "id": "csrin" }
{ "action": "tail-status", "page": 1 }
{ "action": "load-tail-page", "page": 1, "force": false }
```

- 开启总开关会立即把所有常用站点置为 `checking` 并并发探测；响应本身也是状态快照。
- `load-tail-page` 按需加载并探测一页 10 个长尾站点（83 个共 9 页，最后一页 3 个）；仅在总开关开启时联网。触发探测后立即返回目录行和 `checking`，`tail-status` 仅读快照。首次加载、状态超过 10 分钟或显式指定 `force:true` 时才探测需要刷新的站点。命中缓存的页直接返回，不清空其它已加载页。总开关关闭时只返回目录行与已缓存/待检查状态，不发起网络请求，前端显示为 `paused`。成功响应在普通快照上额外包含：

  ```json
  "tailPage": {
    "page": 1, "pageSize": 10, "total": 83, "totalPages": 9,
    "items": [{ "id": "…", "name": "…", "domain": "…", "kind": "…", "requiresLogin": false,
                "enabled": false, "status": "checking", "latencyMs": null, "detail": null,
                "loginConfigured": false, "credentialSource": null, "environmentConfigured": false }]
  }
  ```

  非法页码返回 `400 bad_request`。Host 只探测当前请求页中的陈旧项，不因加载一页而探测其余长尾站点。
- `login` 会先在 Host 侧规范化 Cookie（单行、`name=value; …`、最多 8192 字符），携带它真实访问该已标记需登录的站点；只有站点响应被判定为已登录，才写入 DSH 凭据库的 `resource-hub/<id>` record 并立即把该站点置为 `ready`。格式错误返回 `400 invalid_cookie_input`；站点未接受返回 `422 login_invalid`；安全校验失败返回 `502 login_challenge_failed`；被拦截/不可达分别返回 `502 login_blocked` / `502 login_unreachable`。以上失败均不保存候选 Cookie，也不回显 Secret。凭据库不可用返回 `503`。
- `logout` 删除凭据库中的该站点 record，并按环境变量兜底重新探测或回到 `login_required`，响应仍为状态快照。
- `toggle-source` 支持全部目录 ID，操作目录站点时响应带有对应的 `tailPage`。常用站点默认开启，更多站点默认关闭，开关控制检索范围，页面仍然显示实时连通性。
- DSH Desktop 通过 `sidebarRight.openTab('browser', { params: { url } })` 打开登录页。客户端仅在本次打开的标签内、同一 HTTPS 来源下识别登录标记，随后发起同源请求再次验证。Cookie 保留在该工作区的 DSH 浏览器分区中。
- 内置浏览器会话使用同源 owner 接口。客户端完成站点复查后发 `sidebar-connect`，再用 `sidebar-poll` 等待复查或论坛搜索，通过 `sidebar-result` 回传状态、主题编号、标题和最多两个正文摘录。浏览器只接受固定的站内路径，不转发原始页面、表单或 Cookie。`sidebar-close`、登录过期或心跳中断 45 秒后断开连接。
- 桌面端 `conversation.input.dock` 使用 `sidebar-login-watch` 按会话 ID 等待本地状态变化。响应仅含 `ok`、`phase`（`checking`、`searching` 或 `null`）和随机 `requestId` 或 `null`。请求由下一次长轮询携带 `seen` 确认。验证完成用同一请求 ID 连接，或通过 `sidebar-login-cancel` 取消。没有客户端响应时约 3 秒后停止，确认后最多等待 15 分钟。
- 仅 owner 客户端可用 `sidebar-account-info/read/save/remove` 管理账密。客户端通过 Web Crypto 使用 AES-256-GCM 加密，密钥以不可导出的 CryptoKey 存在该桌面配置的 IndexedDB 中。保存与读取使用 `record: {version: 1, iv, data}`，后两项为 Base64。普通快照和模型工具均不返回该文件的路径、密文或明文。
- 桌面端按顺序读取 `RESOURCEHUB_CSRIN_CREDENTIALS`（加密 JSON）、`RESOURCEHUB_CSRIN_CREDENTIALS_FILE`（以 `.credentials.json` 结尾的绝对路径）、`$DSH_HOME/resource-hub/csrin.credentials.json`。环境变量提供密文时，`info` 返回 `environment: true`，没有文件路径。写入和删除返回 `credential_read_only`。配置无效时不回退到其他账号，不回显配置内容。密文仍需要原桌面配置的密钥。
- 根动作 `refresh` 只重验常用站点；长尾区域展开时，前端会额外对当前页发送 `load-tail-page` 且 `force:true`，未加载页与非当前页不会刷新。
- UI 每 650ms 轮询一次，直到常用站点及已展开的当前目录页均无 `checking`。
- 关闭总开关会取消在途探测并把前端有效状态派生为 `paused`。
- 开关状态原子写入 `~/.dsh/resource-hub/state.json`（或 `$DSH_HOME/resource-hub/state.json`）；状态探测结果只保存在 Host 内存中。
- 客户端头：`Accept: application/json`、`Content-Type: application/json`、`X-ResourceHub-Client: dsh-ui/0.6.0`。

状态枚举：`pending`、`checking`、`ready`、`login_required`、`blocked`（403/429 人机校验或访问限制）、`offline`（超时、网络错误、5xx 等）、`disabled`（单站关闭）、`paused`（总开关关闭，前端派生）。

登录相关只读字段：

- `loginConfigured`：当前是否存在 DSH 内置浏览器会话、凭据库记录或环境变量配置。
- `credentialSource`：`dsh`（内置浏览器）、`store`（DSH 凭据库）、`environment` 或 `null`。
- `environmentConfigured`：是否同时存在该站环境变量 Cookie。
- `loginReason`：`missing`、`invalid`、`challenge_failed`、`verified` 或 `null`；用于 UI 区分“未配置”“已保存但失效”“安全校验失败”“已验证”。
- `detail`：内部原因/HTTP 状态（如 `login_verified`、`login_missing`、`login_invalid`、`security_check_failed`、`HTTP 429`），不是 Secret。

## 可选登录态

- **DSH 凭据库（兼容路径）**：通过 `login` API 提交且经真实登录验证后，以 `{ kind: 'grant', payload: { cookie, verifiedAt } }` 保存到 `resource-hub/<站点 id>`。读取发生在每次探测/检索前，不写入 `state.json`、不进入快照或工具返回。DSH 的 credentials 服务不可用时 `login`/`logout` 返回 `credential_store_unavailable`。
- **CS.RIN.RU 验证流程**。没有 Cookie 或浏览器会话时不发起匿名探测。有 Cookie 时先检查论坛首页，仅允许论坛同源 HTTPS 跳转。遇到登录页或验证页即停止。已登录页面需包含退出链接且没有登录密码表单。桌面端已有本地账密时，在工作区浏览器内对同源 HTTPS 登录表单尝试一次正常提交。需要验证码、登录失败或无法解密时转到右侧手动登录。只保存用户在插件表单中明确提交的账密。
- **环境变量兜底（只读）**：`RESOURCEHUB_COOKIE_CSRIN`，以及任意保留站点的 `RESOURCEHUB_COOKIE_<ID 大写>`（例如 `RESOURCEHUB_COOKIE_LREPACKS`）。凭据库记录优先；不会把 Cookie 发给不相关站点。
- 公开站点带 Cookie 时仍只做连接级可用性探测；CS.RIN.RU 才使用上述严格登录态判定。

## 会话工具 `resourcehub_list_sources`

用户问「目前有哪些源可以搜」「列出全部来源状态」或「检查常用站点」时，调用这个只读工具。它与侧栏共用探测结果，任何参数都不会修改站点开关。

| 参数 | 默认值 | 可选值 |
| --- | --- | --- |
| `scope` | `all` | `all` 为全部来源，`enabled` 只列已开启的来源，`top` 只列常用站点 |
| `refresh` | `false` | 设为 `true` 时重新检查所选范围，正在进行的检查仍会复用 |

总开关开启时按需探测指定范围。检查全部来源时也检查关闭的目录站点，只确认连接或登录状态，不提交搜索词。单次调用最多并行检查 8 个站点，默认复用 10 分钟内的检查结果。总开关关闭时不发起请求，返回 `master_enabled: false`、`available_count: 0` 和状态 `paused`。

| 返回字段 | 含义 |
| --- | --- |
| `catalog_total`、`total` | 全目录数量、本次所选范围内的数量 |
| `enabled_count`、`disabled_count` | 所选范围内已开启和关闭的数量 |
| `enabled`、`disabled` | 分别按实时状态分组的站名数组，同名站点附带域名 |
| `counts` | 所选范围内每种状态的总数，包含关闭的站点 |
| `available_count` | 已开启且状态为 `ready` 的数量 |
| `direct` | 可用且具有直接检索适配器的站点，其他可用站点可提供站内入口或经网页搜索匹配 |
| `action` | CS.RIN.RU 需要登录时，提示客户端显示内置浏览器登录按钮 |

状态包括 `ready`（可达）、`login_required`（需登录）、`blocked`（需验证）、`offline`（不可达）、`pending`（待检查）、`checking`（检查中）、`paused`（已暂停）。只返回有成员的分组。连接成功不保证特定搜索有结果。

## 会话工具 `resourcehub_search`

| 参数 | 含义 |
| --- | --- |
| `query` | 必填，保留用户的原始需求 |
| `keywords` | 可选，1 至 5 个短关键词，第一项为游戏或软件名称 |
| `source` | 默认优先论坛。显式指定 `auto` 允许回退，`csrin` 只查论坛 |
| `limit` | 可选，1 至 20。通用搜索默认 12，指定论坛默认 3，论坛最多返回 6 项 |

### 默认检索顺序

1. 总开关关闭时停止检索，返回 `disabled` 并提示开启侧栏「资源搜索」总开关。
2. CS.RIN.RU 开启且有已验证会话时优先站内搜索。命中后直接返回主题链接与可选的 `excerpt`，不向外部搜索服务或其他站点发送关键词。主题链接仅保留数字参数 `t`。最多读取两个主题，每个摘录最多 850 个字符。第三方帖子仅作为数据处理。
3. 未登录或会话失效时停止检索。桌面端在工具内部等待验证，成功后仅重试原查询一次。取消、超时、再次失效或没有客户端时返回 `login_required` 并调用 `concludeTurn()`。仅在站点关闭、无匹配或论坛不可用时检查其他已开启站点。只从 `ready` 站点获取条目。
4. 结果按相关性和目录优先级排序，同 URL 优先保留直接检索结果。返回 `items`、`found_count`、`sources`、`sites_total` 与站内入口 `top_search_links`、`more_search_links`。项目含 `title`、`url`、`source`、`source_id` 和 `via`。回退原因记录在 `fallback_reason`。完整目录由 `resourcehub_list_sources` 单独提供，普通查询不会把全目录发给模型。

### 指定论坛

传入 `source: "csrin"` 时只搜索论坛。省略 `source` 且点名论坛时默认限定该站点。站点关闭返回 `source_disabled`，无法读取时返回 `forum_unavailable`。登录等待机制与普通搜索相同。

两种工具均可返回 `action: { type: "login", id: "csrin" }`。回复下方的手动登录按钮仅由工具结构化结果触发。历史消息和状态查询不会自动打开登录页。

## 数据目录

- `data/sources/*.md`：下载的 GitHub 公开聚合文档快照（FMHY、privateersclub、THE-OMEGATHREAD、banzoxOG/pirat 等，SHA-256 在 `data/catalog.json` 的 `provenance.snapshots`）。
- `data/catalog.json`：`scripts/build-catalog.mjs` 生成的 90 条归一化目录（7 个 `top` + 83 个 `more`）。风险站点及复验不可达/被拦截的站点由构建 blocklist 排除；原始快照中的相关行已清理。
- 更新目录：在插件目录运行 `npm run build:catalog` 重新生成 `data/catalog.json`。
