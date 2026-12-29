# dsh-usage

在 [DSH（DeepSeek Harness）](https://github.com/deepseek-ai/dsh) 侧栏查看 **智谱 GLM Code Plan、千问 Token Plan、移动云 Token Plan 剩余额度** 与 **DeepSeek API 账户余额**。

侧栏底部「设置」行右侧有一个用量小图标，点击弹出统计面板：

- **智谱 Code Plan**：5 小时 / 每周窗口的剩余百分比、重置时间、积分余额；剩余 <50% 转警示色、低于阈值转错误色
- **DeepSeek**：账户余额（含赠送/充值构成）；未配置 DeepSeek 凭据时整卡隐藏，绝不显示伪造的 0
- **千问 Token Plan**：总积分 / 剩余积分、订阅到期时间与席位明细
- **移动云 Token Plan**：团队版套餐总额度、剩余额度、订阅到期时间，以及各 API Key 的已用量；未配置移动云 AK/SK 时整卡隐藏
- 卡片按自身内容高度自适应排列，并在两列间按高度重新平衡以尽量减少滚动（不拉伸等高）；移动端窄屏自动单列；明暗主题跟随宿主；界面文案中英双语
- 支持 SMTP 邮件通知：每个套餐可设置剩余阈值与耗尽提醒，DeepSeek 可设置余额阈值与币种；设置页的套餐卡片可折叠

## 安装

```bash
dsh plugin --profile <你的profile> add github:gmugu/dsh-usage
```

重启 DSH 后生效。插件包含 `nodemailer` 运行时依赖，DSH 安装/更新插件时会一并安装；如通过本地链接开发，先在插件目录执行 `npm install` 并重新加载插件。卸载：

```bash
dsh plugin --profile <你的profile> remove dsh-usage
```

## 配置

**设置 → 用量统计** 页面集中管理各供应商的 API Key、移动云 AK/SK、套餐参数、卡片开关、刷新间隔、警示阈值和邮件通知。DSH 的插件管理页是侧栏的 **Plugins**，不在 Settings 里；本插件已在 Settings 中注册“用量统计”配置页，同一配置页也会出现在 Plugins 页的 dsh-usage 详情里。

页面把 API Key / AK/SK / SMTP 密码写入 DSH 本机凭据库，把其余非敏感字段写入 profile 的插件 `config`。页面留空的供应商 API Key 会自动复用 DSH 模型配置中的对应 Key（见下文）。套餐卡片默认折叠，点击标题展开；邮件通知与通用卡片保持展开。下表列出对应字段和显式凭据引用名，供手工配置参考：

| 字段 | 默认 | 说明 |
|---|---|---|
| `zhipuEnabled` | `true` | 启用智谱 Code Plan 额度 |
| `zhipuType` | `2` | 套餐类型：`1`=个人，`2`=团队 |
| `zhipuOrganization` | 空 | **团队套餐必填**，浏览器 DevTools 里 `quota/limit` 请求的 `bigmodel-organization` 头 |
| `zhipuProject` | 空 | **团队套餐必填**，同上的 `bigmodel-project` 头 |
| `zhipuEndpoint` | `https://open.bigmodel.cn` | 智谱站点（国际站为 `https://api.z.ai`） |
| `deepseekEnabled` | `true` | 启用 DeepSeek 余额 |
| `refreshMinutes` | `5` | 后台刷新间隔（分钟） |
| `warnRemainingPct` | `20` | 控制进度条低额度变色；不控制邮件通知 |
| `qwenEnabled` | `true` | 启用千问 Token Plan 用量（数据来自官方千问 CLI 的登录态） |
| `momaEnabled` | `true` | 启用移动云 Token Plan 用量（需配置移动云 AK/SK） |
| `smtpHost` | 空 | SMTP 服务器地址 |
| `smtpPort` | `465` | SMTP 端口 |
| `smtpSecurity` | `tls` | `tls`=TLS/SSL（通常 465），`starttls`=STARTTLS（通常 587），`none`=无加密（通常 25） |
| `smtpUsername` | 空 | SMTP 用户名；留空表示不认证 |
| `smtpFrom` | 空 | 发件人，支持 `名称 <address>` |
| `smtpTo` | 空 | 收件人，多个地址用逗号或分号分隔 |
| `zhipuNotifyEnabled` | `false` | 智谱套餐邮件通知 |
| `zhipuNotifyThresholdPct` | `20` | 智谱剩余百分比阈值；`0` 表示只在耗尽时通知 |
| `qwenNotifyEnabled` | `false` | 千问套餐邮件通知 |
| `qwenNotifyThresholdPct` | `20` | 千问剩余百分比阈值；`0` 表示只在耗尽时通知 |
| `momaNotifyEnabled` | `false` | 移动云套餐邮件通知 |
| `momaNotifyThresholdPct` | `20` | 移动云剩余百分比阈值；`0` 表示只在耗尽时通知 |
| `deepseekNotifyEnabled` | `false` | DeepSeek 余额邮件通知 |
| `deepseekNotifyThreshold` | `10` | DeepSeek 余额阈值（`< 0` 无效；`0` 表示余额耗尽） |
| `deepseekNotifyCurrency` | `CNY` | DeepSeek 余额通知使用的币种 |

| 凭据引用名 | 用途 |
|---|---|
| `ZAI_CODING_CN_API_KEY` | 智谱 API Key |
| `DEEPSEEK_API_KEY` | DeepSeek API Key |
| `QWEN_TOKEN_PLAN_CN_API_KEY` | 千问卡片显示门控凭据（实际用量来自官方 CLI 登录态） |
| `MOMA_ACCESS_KEY` / `MOMA_SECRET_KEY` | 移动云 OpenAPI AccessKey ID / Secret |
| `USAGE_SMTP_PASSWORD` | SMTP 密码 / 授权码（设置页输入，保存后不回显） |

旧版的 `zhipuApiKey`、`deepseekApiKey` 以及各 `*CredentialRef` 配置字段已移除；请改用设置页管理凭据（写入 DSH 凭据库）。如果 profile 的插件 config 里仍留有这些旧字段，它们不会再被读取，可手动删除。设置页为移动云 AK/SK 和 SMTP 密码提供“清除本机凭据”按钮；智谱、DeepSeek、千问凭据可能同时被 DSH 模型使用，设置页只更新，不删除它们。

### 模型配置 Key 自动复用

设置页中某供应商的 API Key 留空时，插件会从 DSH **设置 → 模型** 的 provider 配置里读取 `apiKeyEnv`，再通过 DSH 凭据库 / 环境变量解析该引用；不会复制密钥，也不会回显。显式填写的插件凭据优先；如果显式引用正好就是模型配置所用的同名引用，则来源显示为模型配置（两者共用同一份凭据）。设置页会显示“使用模型配置的 Key（provider）”。

- **智谱**：pi-ai 的 `zai-coding-cn` / `zai` provider。`zhipuEndpoint` 指向 `z.ai` 时优先 `zai`，否则优先 `zai-coding-cn`。
- **DeepSeek**：`llm-deepseek`（`deepseek-official`）的 `apiKeyEnv`，或 pi-ai 的 `deepseek` provider。
- **千问**：pi-ai 的 `qwen-token-plan-cn` / `qwen-token-plan-individual-cn` 等 `qwen-token-plan*` provider；该 Key 仅用于卡片显示门控，实际用量仍来自官方 CLI 登录态。

`qwen-token-plan-cn` 里挂载的 GLM 模型不会被当作智谱 API Key；智谱卡只匹配智谱 provider。移动云没有模型配置对应项，仍使用 `MOMA_ACCESS_KEY` / `MOMA_SECRET_KEY`。

### 邮件通知（SMTP）

在 **设置 → 用量统计** 的“邮件通知”卡片中配置 SMTP；是否发送由各套餐卡片内的通知开关控制，并设置阈值后生效。

- **SMTP 设置**：主机、端口、加密方式、用户名、密码/授权码、发件人、收件人。TLS/SSL 默认端口 465，STARTTLS 默认 587，无加密默认 25；证书校验始终开启。
- **密码**：只保存在 DSH 本机凭据库，引用名为 `USAGE_SMTP_PASSWORD`，保存后不回显；也可通过同名 DSH 环境变量提供。需要认证时必须同时填写 SMTP 用户名和密码/授权码；QQ/163 等邮箱通常使用完整邮箱地址和 SMTP 授权码，只有不认证的中继才同时留空用户名并清除密码。
- **测试邮件**：使用已保存的 SMTP 配置和收件人发送；修改配置或密码后需先保存再发送测试邮件。测试邮件不改变额度通知的去重状态。
- **配额套餐**：剩余百分比 `<=` 阈值时通知；阈值设 `0` 表示只在耗尽时通知；额度耗尽时自动通知。
- **DeepSeek**：所选币种的总余额 `<=` 阈值时通知；阈值为 `0` 表示只在余额耗尽时通知。账户有多个币种时只判断所选币种。
- **防重复**：同一目标（智谱 5 小时/每周窗口、千问总额度、移动云每个实例、DeepSeek 每个配置币种）的同一事件只发一次；恢复到阈值以上后在下次触发时重建提醒；重启后保留去重状态。一次刷新里同时命中阈值与耗尽的同一目标只发耗尽邮件；不同目标会分别发送。
- **发送失败**：SMTP 配置不完整或套餐开关关闭时不发送；SMTP 发送失败时保留待发送状态，下一轮刷新重试。套餐开关关闭会清除该套餐的提醒状态，重新开启后按当前值判断。
- **范围**：邮件文案为中文纯文本，包含当前剩余/余额、阈值、窗口或实例标识和时间；不包含 API Key、AK/SK、SMTP 密码或上游原始错误。
- **触发时机**：宿主按“后台刷新间隔”检查额度并发送，DSH 宿主需处于运行状态；DSH 停机期间发生的阈值跨越会在下次启动后检查。

设置页的四个套餐卡片默认收起，点击标题展开/收起；邮件通知卡片和通用卡片保持展开。折叠不会丢失未保存的表单输入。

### 卡片显示门控

某供应商未在 DSH 中配置对应凭据时，对应用量卡整体隐藏：智谱探测 `ZAI_CODING_CN_API_KEY`（或模型配置中的智谱 Key），DeepSeek 探测 `DEEPSEEK_API_KEY`（或模型配置中的 DeepSeek Key），千问探测 `QWEN_TOKEN_PLAN_CN_API_KEY`（或模型配置中的千问 Key；该 Key 不用于查询，仅作为"你在 DSH 使用该套餐"的依据；千问数据经官方千问 CLI 的登录态获取），移动云探测 `MOMA_ACCESS_KEY` / `MOMA_SECRET_KEY`。这些凭据都可以在 **设置 → 用量统计** 页面填写，也可直接通过 DSH 凭据库或同名环境变量提供。

### 千问 Token Plan

数据来自官方 [`@qianwenai/qianwen-cli`](https://www.npmjs.com/package/@qianwenai/qianwen-cli)：

```sh
npm install -g @qianwenai/qianwen-cli
qianwen login
```

插件在宿主侧执行 `qianwen usage summary --format json`（固定参数、不经 shell、15 秒超时），读取 `token_plan` 的总 Credits / 剩余 Credits 与订阅到期时间；登录凭据始终由 CLI 自己保管。CLI 未安装或未登录时，千问卡会显示对应的安装/登录指引。`QWEN_TOKEN_PLAN_CN_API_KEY` 仅用于决定千问卡是否显示，可在设置页填写，也可继续使用 DSH 中已有的凭据；留空时自动复用模型配置中的千问 Key。

### 移动云 Token Plan（团队版）

数据来自移动云 MoMA 开放接口（OpenAPI V2 签名，HMAC-SHA1）：

- `GET /api/openapi-maas/model/token-plan/team/instance/usage`：套餐总额度、已用、剩余与到期时间
- `GET /api/openapi-maas/model/token-plan/team/apikey/usage`：各 API Key 的已用量

在移动云控制台创建 AccessKey ID / Secret 后，到 **设置 → 用量统计** 页面填写并保存即可（两个字段都要填）。凭据写入 DSH 本机凭据库的 `MOMA_ACCESS_KEY` / `MOMA_SECRET_KEY`，保存后不会回显；也可以直接通过同名 DSH 凭据或环境变量提供（页面会显示已配置）。页面上的清除按钮只移除本机凭据库里的值。

移动云卡片在设置页有“启用移动云 Token Plan”开关；关闭后不请求移动云接口并隐藏卡片，已保存的 AK/SK 会保留。

套餐余量来自移动云 OpenAPI。移动云文档注明套餐包用量明细展示可能存在一定时延，实际扣减以真实用量为准。实测移动云的用量汇总快照不会按固定周期自动更新：控制台关闭期间通过 Token Plan 产生的用量，`instance/usage` 和 `apikey/usage` 可能一直停留在旧值；访问 MoMA 控制台后已用量才会更新。本项目在刷新移动云卡片前，会先调用 OpenAPI 的 `POST /api/openapi-maas/model/token-plan/team/apikey/list`（带信封加密 DEK）对账号下的实例逐个触发同样的汇总刷新，然后再读取 `instance/usage` 和 `apikey/usage`。这条路径只用 AK/SK，不需要控制台登录态；如果触发失败，卡片会显示错误。

卡片会自动查询账号下全部团队版实例。接口的 `mode` 为 `MT` 时按移动 Token（MT）显示，否则按 Token 显示。卡片以实例接口的总额度 / 余量为准，API Key 明细展示各 Key 的已用量。如果移动云返回“需要主账号才能进行此操作”，请改用主账号创建的 AccessKey。

### 智谱团队套餐必读

智谱团队套餐的用量接口要求携带 `bigmodel-organization` 与 `bigmodel-project` 请求头，缺了会返回空 `data:{}`（HTTP 200、`success:true`，极易误判为"没有套餐"）。获取方法：

1. 浏览器打开 `https://bigmodel.cn/coding-plan/` 并登录
2. F12 → Network → 刷新，找到 `quota/limit` 请求
3. 复制 Request Headers 里的 `bigmodel-organization: org-xxxx` 与 `bigmodel-project: proj-xxxx`

个人套餐在设置页把套餐类型改为 `1` 即可，无需这两个头。

## 隐私

- 所有 API Key、移动云 AK/SK 与 SMTP 密码只保存在宿主侧的 DSH 凭据库，**从不下发浏览器**；插件 config 只保存开关、ID、地址、阈值、SMTP 主机/用户名/收件人等非敏感设置
- 邮件通知通过用户配置的 SMTP 服务器发出；正文仅含额度/余额数字与阈值，不含凭据；通知去重状态文件同样不含密码
- 复用模型配置 Key 时只解析其 `apiKeyEnv` 引用，不复制或回显密钥；`/dsh-usage/provider-credentials` 只返回“是否可用 / 来源 provider”
- 插件读取的内容只有额度/余额数字；不写会话日志，不上报数据
- 数据经宿主本地 HTTP 端点 `/dsh-usage/quota` 提供，仅含统计数字

## 数据来源

- 智谱：`GET {endpoint}/api/monitor/usage/quota/limit?type=<1|2>`，`unit:3` 为 5 小时窗口、`unit:6` 为每周窗口，剩余 % = 100 − `percentage`
- DeepSeek：`GET https://api.deepseek.com/user/balance`
- 千问：通过官方 `qianwen` CLI 的本地登录态读取 Token Plan 与席位数据
- 移动云：`GET .../token-plan/team/instance/usage` 与 `GET .../token-plan/team/apikey/usage`，请求按移动云 OpenAPI V2 规范签名

## 已知限制

- 已按 DSH `0.3.0-rc.4` 适配 + Node 24（`engines.dsh` 声明兼容 0.2 / 0.3 线）
- 智谱团队套餐必须配置组织/项目 ID，插件无法用 API Key 反查
- 移动云团队版用量接口需要对应套餐实例的访问权限；若提示需要主账号，请使用主账号 AK/SK
- DeepSeek 官方无订阅套餐接口，这里显示的是 API 账户余额
- 邮件通知目前只有中文纯文本，不含 HTML 模板、附件、抄送/密送或发送历史；智谱的 5 小时/每周窗口共享一个阈值，移动云多个实例共享一个阈值，千问不按席位通知
- SMTP 目前只支持用户名/密码（授权码）认证，不支持邮件服务商 OAuth 或 HTTP API

## 致谢

- 请求形态与响应结构参考了社区插件的踩坑记录：[takboo/dsh-usage-state](https://github.com/takboo/dsh-usage-state)、[focksor/pi-glm-quota](https://github.com/focksor/pi-glm-quota)

## 许可

[MIT](LICENSE)
