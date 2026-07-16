# FastGPT Discourse Plugin

只读接入 Discourse API，为 FastGPT 提供论坛主题、帖子、搜索结果和用户公开活动查询。

## 工具

- **读取主题**：按主题 ID、slug 或 `slug/ID` 读取完整主题。
- **列出主题帖子**：按主题 ID 和页码读取帖子。
- **搜索 Discourse**：搜索帖子、主题和用户；每组结果可限制数量。
- **读取用户概览**：读取用户公开活动统计。

插件只使用 Discourse 的 GET API，不会创建、编辑或删除论坛数据。

## 配置

在 FastGPT 插件配置中填写：

- `baseUrl`：Discourse 站点地址，例如 `https://forum.example.com`。本地开发可使用 HTTP；生产环境建议 HTTPS。
- `apiKey`：Discourse 管理员签发的 API key，作为 secret 保存。
- `apiUsername`：与 API key 配套的 Discourse 用户名。

API key 只放在 FastGPT 的 secret 配置中，不要写入源码、日志或 README。

## 本地开发

需要 Node.js 22+ 和 pnpm 10+：

```bash
pnpm install
pnpm run type-check
pnpm test
pnpm run build
pnpm run check
pnpm run pack
```

测试使用 mock fetch 覆盖请求路径、查询参数、认证请求头、成功响应和错误响应，不需要真实 Discourse 凭证。真实站点集成测试尚未执行。

本地调试需要真实凭证时，请使用未纳入 Git 的 secret 文件，并确认 key 不出现在命令历史或输出中。
