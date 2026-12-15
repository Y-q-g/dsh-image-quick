import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import os from "node:os";

export const DEFAULT_CONFIG = {
  baseUrl: "https://api.siliconflow.cn/v1",
  model: "Kwai-Kolors/Kolors",
  provider: "siliconflow",
  size: "1024x1024",
  n: 1,
  outputDir: "",
  apiKeyEnv: "SILICONFLOW_API_KEY",
  timeoutMs: 60000,
  retries: 1
};

export function dshHome() {
  return process.env.DSH_HOME || path.join(os.homedir(), ".dsh");
}

export function configPath() {
  return path.join(dshHome(), "image-quick.json");
}

export function secretsPath() {
  return path.join(dshHome(), "secrets", "media-tools.env");
}

export function loadConfig() {
  let file = {};
  try {
    const text = readFileSync(configPath(), "utf8");
    file = JSON.parse(text);
  } catch {
    // 配置缺失或非法 -> 用默认值，不抛错、不写日志
  }
  return { ...DEFAULT_CONFIG, ...file };
}

// key 只从环境变量或 secrets 文件读，绝不回显、绝不写日志
export function loadKey(apiKeyEnv = DEFAULT_CONFIG.apiKeyEnv) {
  const fromEnv = process.env[apiKeyEnv];
  if (fromEnv && fromEnv.trim()) return fromEnv.trim();
  try {
      let text;
    try {
      text = readFileSync(secretsPath(), "utf8");
    } catch {
      text = readFileSync(path.join(os.homedir(), ".dsh", "secrets", "media-tools.env"), "utf8");
    }
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!m || m[1] !== apiKeyEnv) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      return v;
    }
  } catch {
    // 无 secrets 文件
  }
  return "";
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithTimeout(url, init, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error("请求超时 (" + timeoutMs + "ms)")), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function shortHash(s) {
  return createHash("sha1").update(String(s)).digest("hex").slice(0, 8);
}

function extFromContentType(ct) {
  if (!ct) return "";
  const m = ct.split(";")[0].trim().toLowerCase();
  return {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif"
  }[m] || "";
}

export async function generateImage({ prompt, size }, config, key) {
  const url = config.baseUrl.replace(/\/+$/, "") + "/images/generations";
  const headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + key
  };
  const n = config.n ?? 1;
  const isSiliconFlow = /siliconflow\.cn/i.test(config.baseUrl) || config.provider === "siliconflow";
  const body = isSiliconFlow
    ? { model: config.model, prompt, image_size: size, batch_size: n }
    : { model: config.model, prompt, n, size };

  const attempt = async () => {
    const res = await fetchWithTimeout(
      url,
      { method: "POST", headers, body: JSON.stringify(body) },
      config.timeoutMs
    );
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const err = new Error("图片接口返回 " + res.status + (text ? "：" + text.slice(0, 500) : ""));
      err.status = res.status;
      err.retryable = res.status >= 500 || res.status === 429;
      throw err;
    }
    return res.json();
  };

  let data;
  try {
    data = await attempt();
  } catch (first) {
    const retries = config.retries ?? 1;
    if (retries > 0 && (!first.status || first.retryable)) {
      await sleep(500);
      data = await attempt();
    } else {
      throw first;
    }
  }

  const item = data && ((data.data && data.data[0]) || (data.images && data.images[0]));
  if (!item) {
    throw new Error("接口未返回图片数据：" + JSON.stringify(data).slice(0, 500));
  }

  let buffer;
  let remoteUrl = "";
  let contentType = "";
  if (item.b64_json) {
    buffer = Buffer.from(item.b64_json, "base64");
  } else if (item.url) {
    remoteUrl = item.url;
    const img = await fetchWithTimeout(item.url, {}, config.timeoutMs);
    if (!img.ok) throw new Error("下载图片失败：" + img.status);
    contentType = img.headers.get("content-type") || "";
    buffer = Buffer.from(await img.arrayBuffer());
  } else {
    throw new Error("接口返回既无 url 也无 b64_json");
  }

  const outDir = config.outputDir || path.join(os.homedir(), "Pictures", "dsh-image-quick");
  await mkdir(outDir, { recursive: true });
  const ext = extFromContentType(contentType) || (buffer.length > 0 && buffer[0] === 0xff ? ".jpg" : ".png");
  const name = "img-" + Date.now() + "-" + shortHash(prompt) + ext;
  const outPath = path.join(outDir, name);
  await writeFile(outPath, buffer);

  return {
    path: outPath,
    url: remoteUrl,
    provider: config.provider,
    model: config.model,
    size,
    revisedPrompt: item.revised_prompt || ""
  };
}
