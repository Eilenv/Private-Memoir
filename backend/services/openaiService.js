const OpenAI = require("openai");

// 8 个回忆录问题（与前端 Create.tsx QUESTIONS 保持一致）
const QUESTIONS = [
  "你出生在哪里？童年的家是什么样的？",
  "你的父母是什么样的人？他们对你影响最大的是什么？",
  "你童年最深刻的记忆是什么？",
  "你求学过程中最难忘的经历是什么？",
  "你的第一份工作是什么？它如何塑造了你？",
  "你人生中最艰难的时刻是什么？你是如何度过的？",
  "你最珍惜的一段关系或友谊是什么？",
  "你希望后人记住你什么？你想对他们说什么？",
];

// 各版本目标字数
const VERSION_WORD_COUNTS = {
  basic: 3000,
  standard: 6000,
  premium: 10000,
};

let client = null;

function getClient() {
  if (!client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("未配置 OPENAI_API_KEY 环境变量");
    }
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL || undefined,
    });
  }
  return client;
}

/**
 * 按 8 个问题和回答拼接提示词，要求 AI 输出第一人称回忆录。
 * @param {string[]} answers - 8 个问题的回答数组
 * @param {number} wordCount - 目标字数
 * @returns {string} 拼接后的完整提示词
 */
function buildPrompt(answers, wordCount) {
  const qaPairs = QUESTIONS.map(
    (q, i) => `【问题 ${i + 1}】${q}\n【回答】${answers[i] || "（未回答）"}`
  ).join("\n\n");

  return `你是一位专业的回忆录代笔作家。请根据以下 8 个问题的回答，以第一人称撰写一篇约 ${wordCount} 字的回忆录。

要求：
- 使用第一人称"我"叙述
- 语气真诚、朴实、有温度
- 按时间线自然组织内容，不要逐条罗列问答
- 将回答融入连贯的叙事中，补充合理的细节与情感描写
- 保留回答中的关键事实和独特个性
- 不要添加虚构的重大事件

以下是素材：

${qaPairs}`;
}

/**
 * 调用 OpenAI 兼容 API 生成回忆录。支持重试一次。
 * @param {string[]} answers - 8 个问题的回答数组
 * @param {string} version - 版本：basic / standard / premium
 * @returns {Promise<string>} 生成的回忆录文本
 */
async function generateMemoir(answers, version) {
  const wordCount = VERSION_WORD_COUNTS[version] || VERSION_WORD_COUNTS.basic;
  const prompt = buildPrompt(answers, wordCount);
  const model = process.env.OPENAI_MODEL || "qwen-plus";

  const callApi = async () => {
    const openai = getClient();
    const response = await openai.chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content:
            "你是一位温暖而专业的回忆录作家，擅长将零散的人生片段编织成动人的生命故事。",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.8,
      max_tokens: Math.ceil(wordCount * 1.5),
    });
    return response.choices[0].message.content;
  };

  try {
    return await callApi();
  } catch (err) {
    console.error(`[OpenAI] 首次调用失败: ${err.message}`);
    // 重试一次，间隔 2 秒
    await new Promise((r) => setTimeout(r, 2000));
    return await callApi();
  }
}

module.exports = { buildPrompt, generateMemoir, VERSION_WORD_COUNTS };
