import { useState } from "react";
import { Link } from "react-router-dom";

// FAQ data
const faqData = [
  {
    question: "什么是回忆录？",
    answer: "回忆录是一种记录个人成长历程、重要经历和人生感悟的个性化文档。我们通过AI技术，将您的故事整理成精美、富有情感的PDF文档。"
  },
  {
    question: "制作需要多长时间？",
    answer: "通常情况下，从下单到收到PDF文档大约需要10-15分钟。具体时间取决于您提供的内容量和复杂程度。"
  },
  {
    question: "如何保证隐私安全？",
    answer: "我们采用业界领先的加密技术保护您的个人信息和内容。所有数据仅用于生成回忆录，不会存储或分享给第三方。"
  },
  {
    question: "可以修改内容吗？",
    answer: "在正式生成前，您可以随时编辑和修改内容。一旦开始生成，我们将严格按照您的最终输入进行制作。"
  },
  {
    question: "支持哪些文件格式？",
    answer: "我们支持文本、图片等多种格式的内容输入。您可以通过文字描述、语音录制、照片等多种方式提供回忆素材。"
  }
];

// Pricing plans
const pricingPlans = [
  {
    name: "基础版",
    price: 299,
    description: "适合记录简单的人生片段",
    features: [
      "1000字原创内容",
      "基础排版设计",
      "3个版本选择",
      "24小时客服支持"
    ],
    popular: false
  },
  {
    name: "标准版",
    price: 599,
    description: "适合完整人生回忆",
    features: [
      "3000字原创内容",
      "精美排版设计",
      "5个版本选择",
      "优先客服支持",
      "个性化封面"
    ],
    popular: true
  },
  {
    name: "高级版",
    price: 999,
    description: "适合深度人生记录",
    features: [
      "不限字数内容",
      "专业排版设计",
      "无限版本选择",
      "专属客服支持",
      "定制化封面",
      "电子书格式"
    ],
    popular: false
  }
];

// Sample memoir fragments
const sampleFragments = [
  {
    title: "童年时光",
    content: "那些阳光洒满教室的日子，老师温柔的笑容，还有同学们一起嬉戏的笑声。每一刻都是那么珍贵，仿佛能照亮整个童年。",
    author: "李明"
  },
  {
    title: "求学岁月",
    content: "深夜里为了一道数学题苦思冥想，图书馆里的安静氛围，还有考试前紧张又兴奋的心情。这些点滴构成了青春最美好的记忆。",
    author: "张小红"
  },
  {
    title: "职场成长",
    content: "第一次独立完成项目时的激动心情，团队合作中的默契配合，以及面对挑战时的坚持和勇气。这些经历让我不断成长。",
    author: "王建国"
  }
];

export default function Home() {
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Hero Section */}
      <section className="py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            用心记录，让回忆永存
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-10 max-w-3xl mx-auto">
            通过AI技术，将您的生活故事整理成精美的回忆录PDF，让珍贵的回忆在时光中永恒绽放
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              to="/create"
              className="px-8 py-4 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition shadow-lg hover:shadow-xl"
            >
              立即创作回忆录
            </Link>
            <Link
              to="/payment"
              className="px-8 py-4 bg-white text-indigo-600 font-medium rounded-lg border border-indigo-600 hover:bg-indigo-50 transition"
            >
              查看价格方案
            </Link>
          </div>
        </div>
      </section>

      {/* Sample Fragments */}
      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-16">
            精彩回忆片段
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {sampleFragments.map((fragment, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-indigo-50 to-white rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow border border-indigo-100"
              >
                <h3 className="text-xl font-semibold text-gray-900 mb-3">{fragment.title}</h3>
                <p className="text-gray-600 mb-4 italic">"{fragment.content}"</p>
                <p className="text-indigo-600 font-medium">—— {fragment.author}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">
            选择适合您的方案
          </h2>
          <p className="text-gray-600 text-center mb-16 max-w-2xl mx-auto">
            我们提供三种不同级别的服务，满足您对回忆录的各种需求
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {pricingPlans.map((plan, index) => (
              <div
                key={index}
                className={`bg-white rounded-xl p-8 shadow-md hover:shadow-lg transition-shadow border ${
                  plan.popular
                    ? "border-indigo-500 ring-2 ring-indigo-200 relative"
                    : "border-gray-200"
                }`}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-indigo-500 text-white text-sm font-medium px-4 py-1 rounded-full">
                    最受欢迎
                  </div>
                )}

                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <p className="text-gray-600 mb-6">{plan.description}</p>

                <div className="mb-6">
                  <span className="text-4xl font-bold text-gray-900">¥{plan.price}</span>
                  <span className="text-gray-600">/份</span>
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start">
                      <svg className="h-5 w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-gray-600">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  to="/create"
                  className={`w-full py-3 px-4 rounded-lg font-medium text-center ${
                    plan.popular
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "bg-gray-100 text-gray-900 hover:bg-gray-200"
                  } transition`}
                >
                  选择此方案
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-16">
            常见问题解答
          </h2>

          <div className="space-y-4">
            {faqData.map((faq, index) => (
              <div key={index} className="border border-gray-200 rounded-lg overflow-hidden">
                <button
                  className="w-full flex justify-between items-center p-6 text-left bg-gray-50 hover:bg-gray-100 transition-colors"
                  onClick={() => toggleFaq(index)}
                >
                  <span className="font-medium text-gray-900">{faq.question}</span>
                  <svg
                    className={`h-5 w-5 text-gray-500 transform transition-transform ${
                      expandedFaq === index ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {expandedFaq === index && (
                  <div className="p-6 bg-white border-t border-gray-100">
                    <p className="text-gray-600">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-indigo-600 to-purple-600">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            开始您的回忆之旅
          </h2>
          <p className="text-xl mb-10 opacity-90 max-w-2xl mx-auto">
            现在就创建属于您的独特回忆录，让珍贵的时光成为永恒的珍藏
          </p>
          <Link
            to="/create"
            className="inline-block px-8 py-4 bg-white text-indigo-600 font-bold rounded-lg hover:bg-gray-100 transition shadow-lg"
          >
            立即开始创作
          </Link>
        </div>
      </section>
    </div>
  );
}