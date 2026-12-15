import { DEFAULT_CONFIG, loadConfig, loadKey, generateImage } from "./core.js";

export const name = "dsh-image-quick";
export const inject = ["tools"];

export function apply(ctx) {
  ctx.effect(() => {
    const dispose = ctx.tools.register({
      name: "image_quick_gen",
      description:
        "根据文本提示词生成一张图片，走可配置的 OpenAI 兼容图片接口（默认硅基流动 SiliconFlow），" +
        "并把图片保存到本地后返回本地文件路径。",
      parameters: {
        type: "object",
        properties: {
          prompt: { type: "string", description: "生成图片的文本提示词。" },
          size: { type: "string", description: "可选，图片尺寸，例如 1024x1024；缺省用配置文件里的默认尺寸。" }
        },
        required: ["prompt"]
      },
      output: {
        schema: {
          type: "object",
          properties: {
            path: { type: "string", description: "本地保存的图片绝对路径" },
            url: { type: "string", description: "接口返回的远程图片地址（可能为空）" },
            provider: { type: "string" },
            model: { type: "string" },
            size: { type: "string" },
            revisedPrompt: { type: "string" }
          }
        },
        render(_args, value) {
          if (value && value.path) {
            return [{ type: "text", text: "已生成图片并保存到本地：" + value.path }];
          }
          return [{ type: "text", text: "图片生成失败，未返回本地路径。" }];
        }
      },
      timeoutMs: 130000,
      async execute(args) {
        const config = { ...DEFAULT_CONFIG, ...loadConfig() };
        const key = loadKey(config.apiKeyEnv);
        if (!key) {
          throw new Error(
            "未找到 API key：请设置环境变量 " + config.apiKeyEnv +
              "，或在 $DSH_HOME/secrets/media-tools.env / ~/.dsh/secrets/media-tools.env 里写入 " +
              config.apiKeyEnv + "=你的key"
          );
        }
        const size = (args && args.size) || config.size;
        return await generateImage({ prompt: args.prompt, size }, config, key);
      }
    });
    return () => { try { dispose?.() } catch {} };
  }, "dsh-image-quick: tool image_quick_gen");
}
