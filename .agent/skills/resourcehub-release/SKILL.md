---
name: resourcehub-release
description: 在 QzxLearn/dsh-resource-hub 发版、创建 GitHub Release、推送版本标签或复核发布包时使用。执行凭证审计、版本同步、测试、打包和远端校验。普通开发、单独提交和本地打包不触发发布。
---

# ResourceHub 发版

在仓库根目录执行。先确认当前请求允许的范围。发版请求包含准备版本、提交、推送版本标签和核对 GitHub Release。只要求检查、打包或提交时，在相应步骤结束。

## 版本和发布范围

1. 检查 `git status --short --branch`、`git diff --stat`、`git diff --cached --stat` 和 origin 的仓库身份。正式发布目标为 `QzxLearn/dsh-resource-hub` 的 main。确认远端 main 可快进，列出远端标签并检查目标 Release 是否存在。已发布版本不可覆盖。遇到同名标签时，先核对其解引用提交和工作流状态。
2. 优先使用用户指定版本，或已准备且未发布的 package.json 版本。需要新版本时，修复递增补丁号，兼容功能递增次版本。更新 package.json、core.js 的 User-Agent、client.js 的客户端标识、README 安装链接、docs/API.md、测试和 CHANGELOG.md。保留历史版本记录。最新变更记录将直接成为发布说明。
3. 核对凭证来源和工具响应。论坛会话可用 RESOURCEHUB_COOKIE_CSRIN，账密使用 RESOURCEHUB_CSRIN_CREDENTIALS 的加密内容或 RESOURCEHUB_CSRIN_CREDENTIALS_FILE 指定的加密文件。保留默认 DSH_HOME 路径兼容。不要把真实凭证、用户名、个人绝对路径或会话参数写入源码、示例、日志、对话和提交。查看文件清单即可，避免读取本地凭证。exports、本地浏览器脚本、.env、.dsh、dist 不入库。

## 本地检查

1. 逐个指定本次变更文件执行 `git add -- <paths>`。用 `git diff --cached --name-status` 和 `git diff --cached --check` 检查范围。保留其他工作，不能一并提交无关的暂存内容。
2. 运行 `npm run release:pack`。它运行离线测试，审计 Git 索引里的实际内容，检查打包白名单、版本和压缩包内容，生成 dist 下的安装包、SHA256SUMS.txt 和 RELEASE.md。失败时先修复并重新暂存，检查日志不输出疑似凭证的值。核对发布说明和包名。
3. 只有请求包括提交时，才提交已核准的变更。正式发布前再次检查工作树和提交内容，确保打包输入与拟发布提交一致。

## 发布和复核

1. 确认用户已要求发布。先用 `git push origin HEAD:refs/heads/main` 推送提交，核实远端 main 和发布工作流后创建与 package.json 对应的附注标签 `vX.Y.Z`，再用 `git push origin refs/tags/vX.Y.Z` 推送标签。不要强推或移动已发布标签。普通分支推送不触发发版。
2. 版本标签触发 .github/workflows/release.yml。等待对应提交的工作流结束。查看 GitHub Release 的目标、发布状态和两个附件。下载 .tgz 和 SHA256SUMS.txt 到单独的临时目录，重新计算 SHA-256，核对文件名、远端摘要与本地包。GitHub 自动生成的源码压缩包不参与核对。
3. 请求超时先读取远端状态。已有运行中的工作流、草稿或正式 Release 时，避免重复创建。若确认标签存在且没有触发运行，可从 main 手动触发 release.yml 一次，输入 tag 为原标签，工作流会检出相应提交。若流程失败，说明失败步骤与本地、远端各自完成的部分。完成后报告版本、提交、Release 和安装包链接及校验结果。
