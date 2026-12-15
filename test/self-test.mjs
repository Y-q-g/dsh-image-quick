// 最小自测：不依赖 DSH，直接跑 core 里的配置读取 + key 读取 + 一次真实生成。
// 用法：
//   node test/self-test.mjs "一只红苹果"
//   node test/self-test.mjs "a red apple" --size 512x512
import { DEFAULT_CONFIG, loadConfig, loadKey, generateImage, configPath } from "../lib/core.js";

const args = process.argv.slice(2);
let prompt = "一只红苹果";
let size;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--size" && args[i + 1]) {
    size = args[++i];
  } else if (!prompt || prompt === "一只红苹果") {
    prompt = args[i];
  }
}

const config = { ...DEFAULT_CONFIG, ...loadConfig() };
const finalSize = size || config.size;

console.log("config 路径:", configPath());
console.log("baseUrl:", config.baseUrl);
console.log("model:", config.model);
console.log("size:", finalSize);

const key = loadKey(config.apiKeyEnv);
if (!key) {
  console.error("FAIL: 未找到 " + config.apiKeyEnv + "（环境变量或 secrets/media-tools.env）");
  process.exit(1);
}
console.log("key: 已找到（长度 " + key.length + "，不回显）");

try {
  const result = await generateImage({ prompt, size: finalSize }, config, key);
  console.log("OK ->", result.path);
  console.log("provider:", result.provider, "| model:", result.model, "| size:", result.size);
  if (result.url) console.log("remote url:", result.url);
} catch (err) {
  console.error("FAIL:", err && err.message ? err.message : String(err));
  process.exit(1);
}
