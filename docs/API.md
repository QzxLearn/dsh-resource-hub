# ResourceHub API 与工具契约

## 同源 UI 接口

`GET /resource-hub/api/sources`（`auth: required`，owner 会话）返回 Host 当前状态：

```json
{
  "ok": true,
  "masterEnabled": true,
  "items": [{
    "id": "csrin", "name": "CS.RIN.RU", "domain": "cs.rin.ru",
    "enabled": true, "status": "login_required", "latencyMs": 2846,
    "requiresLogin": true, "detail": "HTTP 401", "checkedAt": "2026-12-29T06:25:00.000Z"
  }],
  "meta": { "mock": false, "checking": false, "topTotal": 7, "catalogTotal": 90, "checkedAt": "…" }
}
```

`POST /resource-hub/api/sources` body 为以下之一：

```json
{ "action": "toggle-master", "enabled": true }
{ "action": "toggle-source", "id": "repacklab", "enabled": false }
{ "action": "refresh" }
```

- 开启总开关会立即把所有常用站点置为 `checking` 并并发探测；响应本身也是状态快照。
- UI 每 650ms 轮询一次直到没有 `checking`。
- 关闭总开关会取消在途探测并把前端有效状态派生为 `paused`。
- 开关状态原子写入 `~/.dsh/resource-hub/state.json`（或 `$DSH_HOME/resource-hub/state.json`）；状态探测结果只保存在 Host 内存中。
- 客户端头：`Accept: application/json`、`Content-Type: application/json`、`X-ResourceHub-Client: dsh-ui/0.3.3`。

状态枚举：`pending`、`checking`、`ready`、`login_required`、`blocked`（403/429 人机校验或访问限制）、`offline`（超时、网络错误、5xx 等）、`disabled`（单站关闭）、`paused`（总开关关闭，前端派生）。

## 可选登录态

- `RESOURCEHUB_COOKIE_CSRIN`：CS.RIN.RU 的 Cookie 请求头；设置后探测会带上，HTTP < 400 视为 `ready`。没有 Cookie 时标记 `login_required`。
- 任意保留站点也可用 `RESOURCEHUB_COOKIE_<ID 大写>`，例如 `RESOURCEHUB_COOKIE_LREPACKS`；不会发给其它站点。
- Cookie 只从环境读取，不写入仓库或状态文件。登录判断是可用性级探测：能识别“没有配置 Cookie”与 401/403；HTTP 200 且带 Cookie 时不进一步验证登录账号是否过期。

## 会话工具 `resourcehub_search`

Host 通过 `ctx.tools.register` 注册；`apply` 后当前会话直接可用。工具是实际执行入口，不只是提示词：参数由当前对话模型理解后给出，Host 读取自己的开关状态并抓取站点。

入参：

```ts
{
  query: string                 // 用户原话
  keywords?: string[]           // 1–5 个；第一项为最短英文官方产品/系列名
  limit?: number                // 1–20，默认 12
}
```

返回 JSON 字符串，主要字段：

```ts
{
  ok: boolean
  error?: 'disabled'
  items: { title, url, source, source_id, via: 'direct' | 'web_search',
           magnet?, seeders?, size?, snippet? }[]
  found_count: number
  sources: { counts, ready, login_required, blocked, offline, adapters, web_search }
  top_search_links: { site, domain, status, requires_login, search_url, direct_results }[]
  more_search_links: { site, domain, categories, requires_login, search_url }[]
  sites_context: SiteContext[]   // 全部 90 个站点的 id/name/domain/tier/status/search_url/note
  sites_total: number
}
```

行为：

1. 总开关关闭时不联网，返回 `error: "disabled"`，让当前对话提示用户去侧栏开启；仍返回全量站点目录。
2. 总开关开启时，只对**已开启**常用站点运行直接适配器；探测结果超过 10 分钟会在检索前刷新。
3. 直接适配器：`repacklab.com` 与 `worldofpcgames.com` 的 WordPress 搜索页（真实标题与链接）。其它站点不会编造价资源。
4. 可选调用 DSH 的 `ctx.web.search`，只保留域名属于已启用/可访问站点的结果，未知域名和禁用的置顶站点过滤掉；当前 provider 对长尾的覆盖率随返回结果而定，未命中时不伪造。
5. 结果按相关性排序（精确产品/套件标题优先），同分按目录优先级（常用站点在前）；同 URL 优先直接适配器。导航、分类、标签和图片链接被过滤。
6. `top_search_links` 给已开启但需登录/被拦截/无适配器的常用站点；`more_search_links` 给全部长尾站点的站内搜索入口（缩略）；`sites_context` 永远带全量目录，供当前对话理解与自行补充链接。

## 数据目录

- `data/sources/*.md`：下载的 GitHub 公开聚合文档快照（FMHY、privateersclub、THE-OMEGATHREAD、banzoxOG/pirat 等，SHA-256 在 `data/catalog.json` 的 `provenance.snapshots`）。
- `data/catalog.json`：`scripts/build-catalog.mjs` 生成的 90 条归一化目录（7 个 `top` + 83 个 `more`）。风险站点及复验不可达/被拦截的站点由构建 blocklist 排除；原始快照中的相关行已清理。
- 更新目录：在插件目录运行 `npm run build:catalog` 重新生成 `data/catalog.json`。
