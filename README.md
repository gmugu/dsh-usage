# dsh-usage

在 [DSH（DeepSeek Harness）](https://github.com/deepseek-ai/dsh) 侧栏查看 **智谱 GLM Code Plan、千问 Token Plan、移动云 Token Plan 剩余额度** 与 **DeepSeek API 账户余额**。

侧栏底部「设置」行右侧有一个用量小图标，点击弹出统计面板：

- **智谱 Code Plan**：5 小时 / 每周窗口的剩余百分比、重置时间、积分余额；剩余 <50% 转警示色、低于阈值转错误色
- **DeepSeek**：账户余额（含赠送/充值构成）；未配置 DeepSeek 凭据时整卡隐藏，绝不显示伪造的 0
- **千问 Token Plan**：总积分 / 剩余积分、订阅到期时间与席位明细
- **移动云 Token Plan**：团队版套餐总额度、剩余额度、订阅到期时间，以及各 API Key 的已用量；未配置移动云 AK/SK 时整卡隐藏
- 卡片按自身内容高度自适应排列，并在两列间按高度重新平衡以尽量减少滚动（不拉伸等高）；移动端窄屏自动单列；明暗主题跟随宿主；界面文案中英双语

## 安装

```bash
dsh plugin --profile <你的profile> add github:gmugu/dsh-usage
```

重启 DSH 后生效。卸载：

```bash
dsh plugin --profile <你的profile> remove dsh-usage
```

## 配置

**设置 → 用量统计** 页面集中管理各供应商的 API Key、移动云 AK/SK、套餐参数、卡片开关、刷新间隔和警示阈值。DSH 的插件管理页是侧栏的 **Plugins**，不在 Settings 里；本插件已在 Settings 中注册“用量统计”配置页，同一配置页也会出现在 Plugins 页的 dsh-usage 详情里。

页面把 API Key / AK/SK 写入 DSH 本机凭据库，把其余非敏感字段写入 profile 的插件 `config`。页面留空的供应商 API Key 会自动复用 DSH 模型配置中的对应 Key（见下文）。下表列出对应字段和显式凭据引用名，供手工配置参考：

| 字段 | 默认 | 说明 |
|---|---|---|
| `zhipuEnabled` | `true` | 启用智谱 Code Plan 额度 |
| `zhipuType` | `2` | 套餐类型：`1`=个人，`2`=团队 |
| `zhipuOrganization` | 空 | **团队套餐必填**，浏览器 DevTools 里 `quota/limit` 请求的 `bigmodel-organization` 头 |
| `zhipuProject` | 空 | **团队套餐必填**，同上的 `bigmodel-project` 头 |
| `zhipuEndpoint` | `https://open.bigmodel.cn` | 智谱站点（国际站为 `https://api.z.ai`） |
| `deepseekEnabled` | `true` | 启用 DeepSeek 余额 |
| `refreshMinutes` | `5` | 后台刷新间隔（分钟） |
| `warnRemainingPct` | `20` | 剩余百分比低于该值时进度条转错误色 |
| `qwenEnabled` | `true` | 启用千问 Token Plan 用量（数据来自官方千问 CLI 的登录态） |
| `momaEnabled` | `true` | 启用移动云 Token Plan 用量（需配置移动云 AK/SK） |

| 凭据引用名 | 用途 |
|---|---|
| `ZAI_CODING_CN_API_KEY` | 智谱 API Key |
| `DEEPSEEK_API_KEY` | DeepSeek API Key |
| `QWEN_TOKEN_PLAN_CN_API_KEY` | 千问卡片显示门控凭据（实际用量来自官方 CLI 登录态） |
| `MOMA_ACCESS_KEY` / `MOMA_SECRET_KEY` | 移动云 OpenAPI AccessKey ID / Secret |

旧版的 `zhipuApiKey`、`deepseekApiKey` 以及各 `*CredentialRef` 配置字段已移除；请改用设置页管理凭据（写入 DSH 凭据库）。如果 profile 的插件 config 里仍留有这些旧字段，它们不会再被读取，可手动删除。设置页只为移动云提供“清除本机凭据”按钮；智谱、DeepSeek、千问凭据可能同时被 DSH 模型使用，设置页只更新，不删除它们。

### 模型配置 Key 自动复用

设置页中某供应商的 API Key 留空时，插件会从 DSH **设置 → 模型** 的 provider 配置里读取 `apiKeyEnv`，再通过 DSH 凭据库 / 环境变量解析该引用；不会复制密钥，也不会回显。显式填写的插件凭据优先；如果显式引用正好就是模型配置所用的同名引用，则来源显示为模型配置（两者共用同一份凭据）。设置页会显示“使用模型配置的 Key（provider）”。

- **智谱**：pi-ai 的 `zai-coding-cn` / `zai` provider。`zhipuEndpoint` 指向 `z.ai` 时优先 `zai`，否则优先 `zai-coding-cn`。
- **DeepSeek**：`llm-deepseek`（`deepseek-official`）的 `apiKeyEnv`，或 pi-ai 的 `deepseek` provider。
- **千问**：pi-ai 的 `qwen-token-plan-cn` / `qwen-token-plan-individual-cn` 等 `qwen-token-plan*` provider；该 Key 仅用于卡片显示门控，实际用量仍来自官方 CLI 登录态。

`qwen-token-plan-cn` 里挂载的 GLM 模型不会被当作智谱 API Key；智谱卡只匹配智谱 provider。移动云没有模型配置对应项，仍使用 `MOMA_ACCESS_KEY` / `MOMA_SECRET_KEY`。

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

卡片会自动查询账号下全部团队版实例。接口的 `mode` 为 `MT` 时按移动 Token（MT）显示，否则按 Token 显示。卡片以实例接口的总额度 / 余量为准，API Key 明细展示各 Key 的已用量。如果移动云返回“需要主账号才能进行此操作”，请改用主账号创建的 AccessKey。

### 智谱团队套餐必读

智谱团队套餐的用量接口要求携带 `bigmodel-organization` 与 `bigmodel-project` 请求头，缺了会返回空 `data:{}`（HTTP 200、`success:true`，极易误判为"没有套餐"）。获取方法：

1. 浏览器打开 `https://bigmodel.cn/coding-plan/` 并登录
2. F12 → Network → 刷新，找到 `quota/limit` 请求
3. 复制 Request Headers 里的 `bigmodel-organization: org-xxxx` 与 `bigmodel-project: proj-xxxx`

个人套餐在设置页把套餐类型改为 `1` 即可，无需这两个头。

## 隐私

- 所有 API Key 与移动云 AK/SK 只保存在宿主侧的 DSH 凭据库，**从不下发浏览器**；插件 config 只保存开关、ID、地址、阈值等非敏感设置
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

## 致谢

- 请求形态与响应结构参考了社区插件的踩坑记录：[takboo/dsh-usage-state](https://github.com/takboo/dsh-usage-state)、[focksor/pi-glm-quota](https://github.com/focksor/pi-glm-quota)

## 许可

[MIT](LICENSE)
