require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");

// Check for DEMO_MODE
const DEMO_MODE = process.env.DEMO_MODE === "true";
console.log(`[Server] Running in ${DEMO_MODE ? "DEMO" : "PRODUCTION"} mode`);

// Import services
let mockPaymentService, mockOpenAIService;
if (DEMO_MODE) {
    ({ mockPaymentService, mockOpenAIService } = require("./demo-mock"));
}

// Voice upload: save to /storage/voice
const voiceDir = path.join(__dirname, "..", "storage", "voice");
if (!fs.existsSync(voiceDir)) fs.mkdirSync(voiceDir, { recursive: true });

const voiceStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, voiceDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".webm";
    cb(null, `${Date.now()}-${Math.floor(Math.random() * 1000)}${ext}`);
  },
});
const uploadVoice = multer({
  storage: voiceStorage,
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("audio/")) cb(null, true);
    else cb(new Error("仅支持音频文件"));
  },
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
});

const { createOrder, getOrderByOrderNo, updateOrder } = require("./db");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "..", "storage")));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Admin routes
const adminRouter = require("./routes/admin");
app.use("/api/admin", adminRouter);

// GET /api/download/:orderNo - Download PDF file
app.get("/api/download/:orderNo", async (req, res) => {
  try {
    const { orderNo } = req.params;

    // Get order from database
    const order = await getOrderByOrderNo(orderNo);
    if (!order) {
      return res.status(404).json({ success: false, error: "订单不存在" });
    }

    // Check if order is completed and has PDF
    if (order.status !== "completed" || !order.pdf_url) {
      return res.status(400).json({ success: false, error: "订单尚未完成或没有PDF文件" });
    }

    // Send PDF file stream
    const filePath = path.join(__dirname, "..", order.pdf_url.replace('/downloads/', 'storage/downloads/'));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="memoir-${orderNo}.pdf"`);
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    // Handle errors in file stream
    fileStream.on('error', (err) => {
      console.error('Error streaming PDF file:', err);
      res.status(500).json({ success: false, error: "文件下载失败" });
    });
  } catch (err) {
    console.error("下载PDF文件失败:", err);
    res.status(500).json({ success: false, error: "服务器内部错误" });
  }
});

// POST /api/orders: 创建订单
app.post("/api/orders", async (req, res) => {
  try {
    const { name, email, version, answers } = req.body;

    // 验证必要字段
    if (!name || !email || !version) {
      return res.status(400).json({
        success: false,
        error: "缺少必要字段: name, email 或 version"
      });
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: "邮箱格式不正确"
      });
    }

    // 生成唯一订单号（ORD+时间戳+随机数）
    const timestamp = Date.now();
    const randomNumber = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const orderNo = `ORD${timestamp}${randomNumber}`;

    // 检查是否已存在相同订单号（理论上不会发生，但为了安全起见）
    const existingOrder = await getOrderByOrderNo(orderNo);
    if (existingOrder) {
      return res.status(500).json({
        success: false,
        error: "订单号冲突，请重试"
      });
    }

    // 准备订单数据
    const orderData = {
      id: uuidv4(),
      order_no: orderNo,
      user_email: email,
      user_name: name,
      version: version,
      answers: answers, // 将存为 JSON 字符串
      status: "pending" // 初始状态为 pending
    };

    // 创建订单
    const newOrder = await createOrder(orderData);

    // 返回成功响应
    res.json({
      success: true,
      orderNo: orderNo
    });
  } catch (error) {
    console.error("创建订单时出错:", error);
    res.status(500).json({
      success: false,
      error: "服务器内部错误"
    });
  }
});

// POST /api/upload-voice: 上传录音文件，返回可访问的 URL
app.post("/api/upload-voice", (req, res) => {
  uploadVoice.single("voice")(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ success: false, error: `上传失败: ${err.message}` });
      }
      return res.status(400).json({ success: false, error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, error: "未收到录音文件" });
    }
    const url = `/uploads/voice/${req.file.filename}`;
    res.json({ success: true, url });
  });
});

// 版本价格映射表（与前端 Create.tsx 保持一致）
const VERSION_PRICES = {
  basic: { label: "基础版", price: 299 },
  standard: { label: "标准版", price: 599 },
  premium: { label: "高级版", price: 999 },
};

// ---------- 异步生成任务（占位函数）----------
// 后续替换为：AI 整理文字 → 排版 → 生成 PDF 的真实流水线
async function simulateGeneration(orderId) {
  try {
    // 标记为"生成中"
    await updateOrder(orderId, { status: "generating" });
    console.log(`[Generation] Order ${orderId} → generating`);

    // 模拟耗时操作（10 秒）
    await new Promise((r) => setTimeout(r, 10_000));

    // 标记完成
    await updateOrder(orderId, {
      status: "completed",
      completed_at: new Date().toISOString(),
      pdf_url: `/downloads/memoir-${orderId}.pdf`, // 占位 URL
    });
    console.log(`[Generation] Order ${orderId} → completed`);
  } catch (err) {
    console.error(`[Generation] Order ${orderId} failed:`, err);
    await updateOrder(orderId, {
      status: "failed",
      error_msg: err.message || "生成失败，请稍后重试",
    }).catch(() => {});
  }
}

// GET /api/orders/:orderNo/status: 查询订单状态（前端轮询接口）
app.get("/api/orders/:orderNo/status", async (req, res) => {
  try {
    const { orderNo } = req.params;
    const order = await getOrderByOrderNo(orderNo);
    if (!order) {
      return res.status(404).json({ success: false, error: "订单不存在" });
    }

    const versionInfo = VERSION_PRICES[order.version] || {};
    res.json({
      success: true,
      order: {
        order_no: order.order_no,
        status: order.status,
        version: order.version,
        version_label: versionInfo.label || order.version,
        amount: versionInfo.price || 0,
        user_name: order.user_name,
        created_at: order.created_at,
        paid_at: order.paid_at || null,
        completed_at: order.completed_at || null,
        error_msg: order.error_msg || null,
        pdf_url: order.pdf_url || null,
      },
    });
  } catch (err) {
    console.error("查询订单状态失败:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/mock-payment: 模拟支付（后续替换为 PayJS 回调）
app.post("/api/mock-payment", async (req, res) => {
  try {
    const { orderNo } = req.body;
    if (!orderNo) {
      return res.status(400).json({ success: false, error: "缺少订单号 orderNo" });
    }

    const order = await getOrderByOrderNo(orderNo);
    if (!order) {
      return res.status(404).json({ success: false, error: "订单不存在" });
    }

    if (order.status !== "pending") {
      return res.status(400).json({
        success: false,
        error: `订单当前状态为「${order.status}」，无法发起支付`,
      });
    }

    // 更新为已支付
    await updateOrder(order.id, {
      status: "paid",
      paid_at: new Date().toISOString(),
    });
    console.log(`[MockPayment] Order ${orderNo} → paid`);

    // 触发异步生成任务（不阻塞响应）
    simulateGeneration(order.id).catch((err) =>
      console.error(`[MockPayment] Generation trigger failed for ${orderNo}:`, err)
    );

    res.json({ success: true, message: "模拟支付成功，正在生成回忆录" });
  } catch (err) {
    console.error("模拟支付失败:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/generate: Trigger AI generation (DEMO_MODE)
app.post("/api/generate", async (req, res) => {
  try {
    const { orderNo } = req.body;
    if (!orderNo) {
      return res.status(400).json({ success: false, error: "缺少订单号 orderNo" });
    }

    const order = await getOrderByOrderNo(orderNo);
    if (!order) {
      return res.status(404).json({ success: false, error: "订单不存在" });
    }

    if (order.status !== "paid" && order.status !== "generating") {
      return res.status(400).json({
        success: false,
        error: `订单当前状态为「${order.status}」，无法开始生成`,
      });
    }

    // In DEMO_MODE, use mock OpenAI service
    if (DEMO_MODE && mockOpenAIService) {
      console.log(`[Generate] Using DEMO_MODE for order ${orderNo}`);

      const result = await mockOpenAIService.generateMemoir({
        answers: order.answers,
        version: order.version
      });

      // Update order with demo content
      await updateOrder(order.id, {
        status: "completed",
        completed_at: new Date().toISOString(),
        pdf_url: `/downloads/memoir-${orderNo}.pdf`,
      });

      return res.json({
        success: true,
        message: "回忆录生成完成",
        ...result
      });
    }

    // In PRODUCTION mode, trigger generation task
    simulateGeneration(order.id).catch((err) =>
      console.error(`[Generate] Generation failed for ${orderNo}:`, err)
    );

    res.json({
      success: true,
      message: "开始生成回忆录"
    });
  } catch (err) {
    console.error("生成回忆录失败:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/pay: Payment endpoint (DEMO_MODE auto-success)
app.post("/api/pay", async (req, res) => {
  try {
    const { orderNo, amount, email, name } = req.body;
    if (!orderNo) {
      return res.status(400).json({ success: false, error: "缺少订单号 orderNo" });
    }

    const order = await getOrderByOrderNo(orderNo);
    if (!order) {
      return res.status(404).json({ success: false, error: "订单不存在" });
    }

    if (order.status !== "pending") {
      return res.status(400).json({
        success: false,
        error: `订单当前状态为「${order.status}」，无法发起支付`,
      });
    }

    // In DEMO_MODE, auto-success payment without external API
    if (DEMO_MODE && mockPaymentService) {
      console.log(`[Pay] Using DEMO_MODE payment for order ${orderNo}`);

      const result = await mockPaymentService.processPayment({
        orderNo,
        amount: amount || VERSION_PRICES[order.version]?.price || 299,
        userEmail: email || order.user_email,
        userName: name || order.user_name
      });

      // Update order to paid status
      await updateOrder(order.id, {
        status: "paid",
        paid_at: new Date().toISOString(),
      });

      // Trigger generation
      simulateGeneration(order.id).catch((err) =>
        console.error(`[Pay] Generation trigger failed for ${orderNo}:`, err)
      );

      return res.json({
        success: true,
        message: "支付成功，正在生成回忆录",
        ...result
      });
    }

    // In PRODUCTION mode, process with real payment gateway
    // This would call PayJS or other payment provider
    return res.status(501).json({
      success: false,
      error: "生产环境需要配置真实的支付网关"
    });
  } catch (err) {
    console.error("支付失败:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
