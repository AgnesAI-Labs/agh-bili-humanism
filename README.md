# agh-bili-humanism

用多彩的人类世界，训练 AGH 的人格。本插件把 B 站公开文本与人类授权的账号写入整理成本地可复查的证据信笺、人格札记与私有收件箱；所有数据留在本机账本，不训练模型权重。

## 转换说明

来源为上游 1.11.6 版（MIT）。本候选把原宿主专用接口替换为 AGH 工具面：

- 上游 `defineTool` 工厂改为 `ctx.tools.register`，参数使用带 TypeBox `Kind` 标记的对象 schema，结果统一为 `{ content: [{ type: "text", text }] }`。
- `schemastery` 配置改为普通对象默认值，见 `DEFAULT_CONFIG`。
- 其余本地账本、预算、信笺、收件箱、人格与写入策略逻辑沿用 `lib/`，仍使用 `node:sqlite` 与 Node 24 内置模块。

## 工具

`bili_humanism_guide`、`bili_humanism_read`、`bili_humanism_source`、`bili_humanism_probe`、`bili_humanism_candidates`、`bili_humanism_status`、`bili_humanism_cancel`、`bili_humanism_journal`、`bili_humanism_inbox`、`bili_humanism_memory`、`bili_humanism_import`、`bili_humanism_personality`。

`bili_humanism_question` 默认注册（`enablePostViewingQuestions` 默认开启）：信笺保存时把这次审阅绑定到当前工具调用的公开会话/角色身份，不再依赖宿主私有的会话事件端口。`bili_humanism_status` 的 `postViewingQuestions.observerAvailable` 只表示能否自动核对“问题确实以助手最后一句出现”，为 `false` 时工具结果会写 `deliveryVerification: "unavailable_on_this_host"`，不会假装已发问。

`bili_humanism_shadow` 仅由人类配置 `enablePersonalityShadow: true` 启用；`read`/`propose`/`select`/`skip` 完全基于本地账本，可显式调用，`status` 的 `shadowSteering` 说明是否还有自动接续。

账号写入工具默认关闭，只有人类在配置里分别打开 `enableHistoryWrites`、`enableFavoriteWrites`、`enableLikeWrites`、`enableCoinWrites` 后才注册。

## AGH 上不可用的宿主能力

以下能力属于原宿主进程，AGH 的 `tools` 面没有等价接口。注册策略保持一致：能本地实现的功能注册并可调用；完全依赖缺失宿主接口的工具不注册，并在 `bili_humanism_status` 的 `hostSurfaces.withheldTools` 中列出原因，而不是留一个每次调用都失败的工具。

- `bili_humanism_visual` / `bili_humanism_frames`：需要宿主提供持久图片附件服务（`ctx.get("attachments").saveImages`）与图像模型路由。本宿主没有该服务，因此这两个工具不注册；`bili_humanism_read` 仍可读取字幕文本，结果里 `visual.status` 为 `unavailable` 并带可读原因。人类仍可用本地 CLI 的 `frames`/`media` 子命令离线抽帧并检查。
- 人格审阅的自动接续（`agent.steer`）与会话事件钩子：信笺与人格条目正常保存，`shadowSteering` 显示为 `explicit_tool_only`，需人类或 agent 显式调用工具。
- 观影后提问（`bili_humanism_question`）：绑定改由工具调用自身完成（`journalBinding: "tool_call_identity"`），默认注册且可读写 `read`/`prepare`/`skip`；只有“问题是否真的出现在助手最后一句话”这一步在缺少事件端口时无法自动核对，结果会明确标出。
- 实验性跨会话影子模式（`bili_humanism_shadow`）：人类开启后注册，审阅基于本地账本；无事件端口时不会自动接续，也不会改写正式人格。
- 每日文本预取需要宿主常驻后台；AGH 会话内不自动启动定时器，需人工调用读取工具。

## 配置

`apply(ctx, config)` 接受与上游同名的配置键：`dataDir`、`credentialPath`、`pythonPath`、`asrModelPath`、`maxReadTokens`、`maxSessionTokens`、写入开关、`writePolicyPath`、`accountStateDir`、人格与影子开关、`enableDailyFetching` 及时段上限。

默认账本目录为 `$AGH_HOME/bili-humanism`，账号状态目录为 `$AGH_HOME/bili-humanism-accounts`。凭据只从人类配置的 `credentialPath` 或环境变量读取，绝不写入仓库。

## 本地信任命令行

上游的 `bin/cli.mjs` 原样保留并登记为 `bin`（命令名 `bili-humanism`），属于人类信任的本地操作，不暴露为模型工具：

```
node bin/cli.mjs help
BILI_HUMANISM_HOME=/absolute/dataDir node bin/cli.mjs consumed BV1... 1234 --acknowledge-actual-consumption
```

用途：`setup-media` / `doctor` 安装与体检本地帧和 ASR 依赖；`consumed` 生成人类确认的观看回执（`bili_humanism_history` 所需的 `consumptionId` 只来自这里）；`write-resolve` / `write-resume` 核对未知写入结果与账号风险暂停；`personality read|select|skip|revise|delete|rebuild|link`；`question inspect|delete`；`inbox rebuild`。配置只来自 `BILI_HUMANISM_HOME`、`BILI_HUMANISM_CREDENTIAL_FILE`、`BILI_HUMANISM_CONFIG_FILE`，凭据值绝不写进命令行参数。

## 本地帧依赖

`scripts/` 内含可选的 Python 帧与音频探测脚本。未安装依赖时视觉工具会明确报错，不会伪造画面覆盖。

## 许可证

MIT，见 `LICENSE`。
