# 发布与上架（让 dsh-image-quick 变成公用插件）

插件本身已具备公开分发的条件：`package.json` 声明了 `dsh.bundle.patch`、`files` 白名单不含任何 key/配置，`pnpm publish --dry-run` 已通过。剩下两步各需要对应的账号。

## 第 1 步：发布到 npm（需要 npm 账号）

在装好 Node 的终端里：

```bash
cd C:/Users/fgddt/.dsh/src/dsh-image-quick

# 登录（浏览器/OTP）；或者配置 token：
#   npm config set //registry.npmjs.org/:_authToken npm_xxxxxxxx
pnpm login

# 发布公开包（版本号 0.1.0；再次发布前先改 package.json 的 version）
pnpm publish --access public --no-git-checks
```

验证：

```bash
curl -s https://registry.npmjs.org/dsh-image-quick | head -c 200
```

发布后任何人都能装：

```bash
dsh plugin --profile desktop add dsh-image-quick
# 新版本 24 小时内请写明确版本号
dsh plugin --profile desktop add dsh-image-quick@0.1.0
```

> pnpm 不在 PATH 时用 DSH 内置的：
> `node "C:\Users\fgddt\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs" publish --access public --no-git-checks`

## 第 2 步：GitHub 仓库（可选，但进市场必须有）

1. 新建仓库 `<owner>/dsh-image-quick`，把本目录内容推上去（LICENSE、README、package.json、lib、cordis.patch.yml、test）。
2. 给仓库加 topic `dsh-plugin`。
3. 可选：打 tag `v0.1.0`，把 `dsh-image-quick-0.1.0.tgz` 作为 Release 附件（`tarball` 安装方式用）。

## 第 3 步：提交市场收录（需要 GitHub PR）

插件市场的数据来自 `awesome-dsh-plugin/awesome-dsh-plugin` 的 `data/plugins/*.yml`，一个插件一个文件。在 GitHub 上 fork 该仓库，新增文件 `data/plugins/<owner>__dsh-image-quick.yml`：

```yaml
url: https://github.com/<owner>/dsh-image-quick
name: <owner>/dsh-image-quick
category: tools
description:
  en: Text-to-image tool for DeepSeek Harness using any OpenAI-compatible images/generations endpoint, SiliconFlow by default.
  zh: DeepSeek Harness 原生文生图工具，走任意 OpenAI 兼容 images/generations 接口，默认硅基流动。
```

要求：
- 仓库创建满 1 天后提交（CI 自动检查）；
- 仓库有真实可用代码、加 `dsh-plugin` topic；
- 描述写实际功能，不写营销词；
- 合并后市场（插件 → 发现）和 dshmarket 会自动收录。

## 本机已完成的准备

- `package.json`：`files` / `keywords` / `publishConfig.access=public` / `dsh.bundle.patch`。
- `LICENSE`（MIT）、通用版 `README.md`、本说明 `PUBLISHING.md`。
- `dsh-image-quick-0.1.0.tgz` 打包验证通过（7 个文件，无 key、无本地配置）。
