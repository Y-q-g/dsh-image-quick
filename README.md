# dsh-image-quick

DeepSeek Harness 原生图片生成插件：注册 `image_quick_gen(prompt, size?)` 工具，走任意 OpenAI 兼容的 `POST {baseUrl}/images/generations` 接口（默认硅基流动 SiliconFlow），把生成的图片存到本地并返回本地路径。

## 功能

- 原生工具 `image_quick_gen(prompt, size?)`，返回 `{ path, url, provider, model, size, revisedPrompt }`，其中 `path` 是本地保存路径。
- 默认 provider 为硅基流动（`https://api.siliconflow.cn/v1`），也可换成任何 OpenAI 兼容的图像接口。
- 请求超时 60 秒，失败自动重试一次；错误信息明确（401/403 不重试）。
- API key 只从环境变量或 `~/.dsh/secrets/media-tools.env` 读取，不写日志、不回显。

## 安装

通过 DSH 插件市场安装（上架后），或使用命令行：

```bash
dsh plugin --profile <profile> add dsh-image-quick
```

> 刚发布到 npm 的版本，`dsh plugin add` 可能仍解析到 24 小时前的旧版本；要立刻试新版本请写明版本号，例如 `dsh-image-quick@0.1.0`。

也可以从 GitHub 仓库或 Release 的 `.tgz` 安装：

```bash
dsh plugin --profile <profile> add https://github.com/<owner>/dsh-image-quick/releases/download/v0.1.0/dsh-image-quick-0.1.0.tgz
```

安装完成后重启 DSH，工具列表里会出现 `image_quick_gen`。

### 手动安装（本地源码）

1. 在 profile 的 `package.json` 的 `dependencies` 加入 `"dsh-image-quick"`，在 `dsh.profile.bundles` 数组加入 `"dsh-image-quick"`。
2. 在 profile 目录执行 `pnpm install --no-frozen-lockfile`。
3. 重启 DSH。

## 配置（`$DSH_HOME/image-quick.json`）

`$DSH_HOME` 取环境变量 `DSH_HOME`，缺省为 `~/.dsh`（Windows：`C:\Users\<你>\.dsh`）。文件或字段缺失时使用内置默认值，不报错。

```json
{
  "baseUrl": "https://api.siliconflow.cn/v1",
  "model": "Kwai-Kolors/Kolors",
  "provider": "siliconflow",
  "size": "1024x1024",
  "n": 1,
  "outputDir": "",
  "apiKeyEnv": "SILICONFLOW_API_KEY",
  "timeoutMs": 60000,
  "retries": 1
}
```

- `outputDir` 留空时保存到 `~/Pictures/dsh-image-quick/`。
- 硅基流动与 OpenAI 的字段有差异：请求用 `image_size` / `batch_size`，响应在 `images[0].url`；本插件两种格式都兼容（按 `provider` 或 `baseUrl` 是否含 `siliconflow.cn` 自动判断）。
- `provider` 可设为任意字符串用于标注；只要 `baseUrl` 指向 OpenAI 兼容接口即可工作。

## API Key

按顺序读取，命中即止：

1. 环境变量 `SILICONFLOW_API_KEY`（变量名可用 `apiKeyEnv` 修改）；
2. `~/.dsh/secrets/media-tools.env`（dotenv 格式）：

   ```
   SILICONFLOW_API_KEY=sk-xxxxxxxx
   ```

Key 不会写入日志，也不会出现在返回结果或错误信息里。

## 使用

在 DSH 会话中直接调用工具：

```
image_quick_gen(prompt="一只红苹果", size="1024x1024")
```

返回本地文件路径后即可用 `<path>` 在回复中内联展示图片。

## 开发与自测

```bash
# 需要先设置 SILICONFLOW_API_KEY 或写好 ~/.dsh/secrets/media-tools.env
node test/self-test.mjs "一只红苹果"
```

## 卸载

```bash
dsh plugin --profile <profile> remove dsh-image-quick
```

或手动从 profile 的 `package.json` 移除 `dependencies` 与 `dsh.profile.bundles` 中的条目，重新 `pnpm install`，然后重启 DSH。配置文件和 `~/.dsh/secrets/media-tools.env` 不会自动删除。

## License

MIT
