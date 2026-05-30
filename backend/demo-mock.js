/**
 * Demo Mode Mock Services
 * Provides mock implementations for:
 * - OpenAI API (returns fixed response for generating memoir content)
 * - Payment services (auto-successful mock payment)
 */

const path = require('path');

// Demo response for OpenAI API
const DEMO_MEMOIR_CONTENT = `# 回忆录

## 序言
感谢您选择我们的回忆录服务。以下是根据您提供的资料整理的内容。

## 童年时光
童年是人生中最美好的时光。记得夏天的傍晚，和小伙伴们在巷子里追逐打闹，蝉鸣声此起彼伏。妈妈在阳台上喊我们回家吃饭，空气中飘来红烧肉的香味。那些简单的时光仿佛就在昨天，虽然已经过去了很多年，但每当我回想起那些画面，心中依然充满温暖和快乐。

## 成长经历
第一次离开家乡去外地读书，火车站台上，父母的身影越来越小，直到看不见。我握紧手中的行李，心中既有对未来的期待，也有一丝不舍和忐忑。火车缓缓启动，我透过窗户向父母挥手告别。那一刻，我意识到自己已经长大，要开始独立面对生活的挑战了。

## 工作生涯
踏入职场的第一个月，充满了新鲜感和紧张。每天学习新知识，认识新同事，适应新的工作节奏。虽然有时会感到疲惫，但看到自己一点点进步，内心充满成就感。感谢公司给予的机会，让我能够在这里成长。未来的路还很长，我会继续努力，不断突破自己。

## 家庭生活
家庭是我最温暖的港湾。无论外面的世界多么喧嚣，回到家总能感受到平静和安宁。与爱人携手走过的岁月，与孩子共同成长的点滴，都是生命中最珍贵的财富。

## 结语
人生就像一本书，每一页都记载着不同的故事。感谢您分享您的回忆，愿未来的日子充满欢笑与幸福。

---
*本文由 AI 辅助生成，内容基于用户提供的资料整理*
*生成时间: ${new Date().toLocaleString('zh-CN')}*`;

/**
 * Mock OpenAI Service
 * Returns fixed response for demo purposes
 */
const mockOpenAIService = {
    /**
     * Generate memoir content based on user answers
     * @param {Object} options - Generation options
     * @param {Object} options.answers - User's answers
     * @param {String} options.version - Version type (basic/standard/premium)
     * @returns {Promise<Object>} - Generated content response
     */
    async generateMemoir({ answers, version = 'basic' }) {
        console.log('[MockOpenAI] Generating memoir content...');
        console.log('[MockOpenAI] Answers:', JSON.stringify(answers));
        console.log('[MockOpenAI] Version:', version);

        // Simulate API latency
        await new Promise(resolve => setTimeout(resolve, 1500));

        const versionInfo = {
            basic: { pages: 20, quality: 'standard', price: 299 },
            standard: { pages: 40, quality: 'high', price: 599 },
            premium: { pages: 60, quality: 'premium', price: 999 }
        };

        const config = versionInfo[version] || versionInfo.basic;

        return {
            id: `gen_${Date.now()}`,
           object: 'text_completion',
            created: Date.now(),
            model: 'mock-memoir-generator-v1',
            choices: [
                {
                    index: 0,
                    text: DEMO_MEMOIR_CONTENT,
                    finish_reason: 'stop'
                }
            ],
            usage: {
                prompt_tokens: 100,
                completion_tokens: config.pages * 200,
                total_tokens: 100 + config.pages * 200
            },
            memoirConfig: config
        };
    },

    /**
     * AlternativeGenerate with different content based on version
     */
    async generateMemoirWithVersion({ answers, version = 'basic' }) {
        const premiumContent = `${DEMO_MEMOIR_CONTENT}\n\n## 彩色相册
在这里插入您提供的家庭照片...
[图片: 家庭合影]
[图片: 童年留念]
[图片: 重要时刻]

## 附录
- 年表大事记
- 亲朋祝福
- 照片索引`;

        if (version === 'premium') {
            return {
                id: `gen_${Date.now()}`,
                choices: [{ text: premiumContent }],
                memoirConfig: { pages: 60, quality: 'premium', price: 999 }
            };
        }

        return this.generateMemoir({ answers, version });
    }
};

/**
 * Mock Payment Service
 * Always succeeds for demo purposes
 */
const mockPaymentService = {
    /**
     * Simulate payment processing
     * @param {Object} options - Payment options
     * @param {String} options.orderNo - Order number
     * @param {String} options.amount - Payment amount
     * @param {String} options.userEmail - User email
     * @param {String} options.userName - User name
     * @returns {Promise<Object>} - Payment result
     */
    async processPayment({ orderNo, amount, userEmail, userName }) {
        console.log('[MockPayment] Processing payment...');
        console.log('[MockPayment] Order:', orderNo);
        console.log('[MockPayment] Amount:', amount);
        console.log('[MockPayment] User:', userName, '<' + userEmail + '>');

        // Simulate payment gateway latency
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Always succeed in demo mode
        return {
            success: true,
            payjs_order_id: `MOCK_${orderNo}`,
            order_no: orderNo,
            amount: parseInt(amount) || 0,
            payjs_amount: parseInt(amount) || 0,
            user_fee: 0,
            refund_fee: 0,
            status: 'paid',
            openid: 'mock_openid_demo',
            transaction_id: `TXN_${Date.now()}`,
            paid_at: new Date().toISOString(),
            rate: 100,
            sign: 'mock_signature_demo',
            sign_type: 'MD5',
            attach: JSON.stringify({ orderNo, userEmail })
        };
    },

    /**
     * Check payment status
     * Always returns paid for demo
     */
    async checkPayment(orderNo) {
        console.log('[MockPayment] Checking payment status:', orderNo);

        await new Promise(resolve => setTimeout(resolve, 500));

        return {
            success: true,
            status: 'paid',
            paid_at: new Date().toISOString(),
            order_no: orderNo
        };
    },

    /**
     * Handle PayJS callback (mocked)
     */
    async handleCallback(payload) {
        console.log('[MockPayment] Handling callback:', JSON.stringify(payload));

        return {
            success: true,
            message: 'Callback processed successfully'
        };
    }
};

/**
 * Initialize demo database with seed data
 */
async function initDemoDatabase() {
    const { initDemoDatabase: seedFunc } = require('./seed');
    return seedFunc();
}

/**
 * Start the demo mock server (alternative to main backend)
 */
async function startMockServer() {
    const express = require('express');
    const cors = require('cors');

    const app = express();
    const PORT = process.env.PORT || 3001;

    app.use(cors());
    app.use(express.json());

    // Health check
    app.get('/api/health', (_req, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString(), mode: 'DEMO' });
    });

    // Generate memoir endpoint
    app.post('/api/generate', async (req, res) => {
        try {
            const { answers, version } = req.body;
            if (!answers) {
                return res.status(400).json({ success: false, error: 'Missing answers' });
            }

            const result = await mockOpenAIService.generateMemoir({ answers, version });
            res.json({ success: true, ...result });
        } catch (err) {
            console.error('[MockServer] Generate error:', err);
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Payment endpoint (always succeeds)
    app.post('/api/pay', async (req, res) => {
        try {
            const { orderNo, amount, email, name } = req.body;

            // In demo mode, auto-success payment without validation
            const result = await mockPaymentService.processPayment({
                orderNo,
                amount: amount || 299,
                userEmail: email || 'demo@example.com',
                userName: name || 'Demo User'
            });

            res.json({ success: true, ...result });
        } catch (err) {
            console.error('[MockServer] Payment error:', err);
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Order status endpoint
    app.get('/api/orders/:orderNo/status', async (req, res) => {
        const { orderNo } = req.params;

        // In demo mode, simulate order progression
        const orderStatus = {
            pending: 'pending',
            paid: 'generating',
            generating: 'completed',
            completed: 'completed'
        };

        res.json({
            success: true,
            order: {
                order_no: orderNo,
                status: 'completed',
                version: 'basic',
                version_label: '基础版',
                amount: 299,
                user_name: 'Demo User',
                paid_at: new Date().toISOString(),
                completed_at: new Date().toISOString(),
                pdf_url: `/api/download/${orderNo}`
            }
        });
    });

    app.listen(PORT, () => {
        console.log(`[MockServer] Demo mode server running on http://localhost:${PORT}`);
        console.log('[MockServer] All services are mocked (OpenAI, Payment)');
    });

    return app;
}

module.exports = {
    mockOpenAIService,
    mockPaymentService,
    initDemoDatabase,
    startMockServer,
    DEMO_MEMOIR_CONTENT
};

// Run mock server if executed directly
if (require.main === module && process.env.DEMO_MODE === 'true') {
    startMockServer();
}
