import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import axios from "axios";

type OrderStatus = "pending" | "paid" | "generating" | "completed" | "failed";

interface OrderInfo {
  order_no: string;
  status: OrderStatus;
  version_label: string;
  amount: number;
  user_name: string;
  paid_at: string | null;
  completed_at: string | null;
  error_msg: string | null;
  pdf_url: string | null;
}

// 各状态对应的基础进度值
const STATUS_PROGRESS: Record<OrderStatus, number> = {
  pending: 0,
  paid: 10,
  generating: 20, // 在此基础上随时间递增到 90
  completed: 100,
  failed: 0,
};

// 各状态对应的主文案
const STATUS_MSG: Record<OrderStatus, string> = {
  pending: "等待支付确认...",
  paid: "支付成功，正在启动生成引擎...",
  generating: "正在为您生成回忆录...",
  completed: "🎉 回忆录生成完成！",
  failed: "生成失败",
};

// 生成中的阶段子文案（按 subProgress 区间切换）
function generatingSubMsg(sub: number): string {
  if (sub < 30) return "正在整理您的回忆素材...";
  if (sub < 55) return "AI 正在撰写文字内容...";
  if (sub < 80) return "设计排版与配图...";
  return "最后检查，即将完成...";
}

export default function WaitingPage() {
  const { orderNo } = useParams<{ orderNo: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [subProgress, setSubProgress] = useState(0); // 生成阶段内的模拟子进度
  const [showDownloadButton, setShowDownloadButton] = useState(false);
  const [showEmailSent, setShowEmailSent] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const subTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── 拉取订单状态 ──────────────────────────────────────────────────
  const fetchStatus = async () => {
    try {
      const res = await axios.get(`/api/orders/${orderNo}/status`);
      if (res.data.success) {
        setOrder(res.data.order);
        return res.data.order.status as OrderStatus;
      }
    } catch (err: any) {
      // 静默处理网络抖动
    }
    return null;
  };

  // ── 初始加载 + 启动轮询 ────────────────────────────────────────────
  useEffect(() => {
    if (!orderNo) return;

    let cancelled = false;

    const init = async () => {
      const status = await fetchStatus();
      if (cancelled) return;
      if (!status) {
        setFetchError("无法获取订单信息，请刷新重试");
        return;
      }
      // 非终态：启动轮询
      if (status !== "completed" && status !== "failed") {
        startPolling();
      } else if (status === "completed") {
        // 如果已经是完成状态，则显示下载按钮和邮件已发送
        setShowDownloadButton(true);
        setShowEmailSent(true);
      } else if (status === "failed") {
        // 如果是失败状态，则显示错误信息
        setShowDownloadButton(false);
        setShowEmailSent(false);
      }
    };

    const startPolling = () => {
      if (pollRef.current) return;
      pollRef.current = setInterval(async () => {
        const s = await fetchStatus();
        if (s === "completed") {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          setShowDownloadButton(true);
          setShowEmailSent(true);
        } else if (s === "failed") {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          setShowDownloadButton(false);
          setShowEmailSent(false);
        }
      }, 3000); // 每3秒调用一次API
    };

    init();

    return () => {
      cancelled = true;
      if (pollRef.current) clearInterval(pollRef.current);
      if (subTimerRef.current) clearInterval(subTimerRef.current);
    };
  }, [orderNo]);

  // ── 生成中：子进度模拟（仅视觉反馈，真实状态来自轮询）────────────
  useEffect(() => {
    if (!order) return;

    if (order.status === "generating") {
      // 启动子进度计时器（每 500ms 递增一点，最高到 90）
      subTimerRef.current = setInterval(() => {
        setSubProgress((prev) => Math.min(prev + 1, 90));
      }, 500);
    } else if (order.status === "completed") {
      setSubProgress(100);
      if (subTimerRef.current) clearInterval(subTimerRef.current);
    } else if (order.status === "paid") {
      setSubProgress(10);
    }

    return () => {
      if (subTimerRef.current) {
        clearInterval(subTimerRef.current);
        subTimerRef.current = null;
      }
    };
  }, [order?.status]);

  // ── 计算当前显示进度 ──────────────────────────────────────────────
  const displayProgress = (() => {
    if (!order) return 0;
    if (order.status === "completed") return 100;
    if (order.status === "generating") return Math.max(STATUS_PROGRESS.generating, subProgress);
    return STATUS_PROGRESS[order.status] ?? 0;
  })();

  const currentStatus: OrderStatus = order?.status ?? "pending";

  // ── 错误/加载态 ────────────────────────────────────────────────────
  if (fetchError && !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-700 font-medium mb-2">出错了</p>
          <p className="text-red-500 text-sm">{fetchError}</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 text-indigo-600 hover:text-indigo-800"
        >
          刷新页面
        </button>
      </div>
    );
  }

  // ── 主界面 ────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto px-4 py-12 text-center">
      <h2 className="text-2xl font-semibold mb-2">
        {currentStatus === "completed" ? "回忆录已就绪" : "正在生成您的回忆录"}
      </h2>
      <p className="text-gray-500 text-sm mb-8">
        订单号：<span className="font-mono">{orderNo}</span>
        {order?.version_label && (
          <span className="ml-3 text-indigo-500">{order.version_label}</span>
        )}
      </p>

      <div className="bg-white rounded-lg shadow-md p-8">
        {/* ── 进度圆环 ─────────────────────────────────────────── */}
        <div className="flex justify-center mb-6">
          <div className="relative w-28 h-28">
            <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50" cy="50" r="40"
                stroke="#e5e7eb" strokeWidth="8" fill="transparent"
              />
              <circle
                cx="50" cy="50" r="40"
                stroke={currentStatus === "failed" ? "#ef4444" : "#4f46e5"}
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - displayProgress / 100)}`}
                strokeLinecap="round"
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              {currentStatus === "completed" ? (
                <span className="text-3xl">✅</span>
              ) : currentStatus === "failed" ? (
                <span className="text-3xl">❌</span>
              ) : (
                <span className="text-lg font-semibold text-indigo-700">
                  {displayProgress}%
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── 状态文案 ─────────────────────────────────────────── */}
        <p className={`text-base font-medium mb-3 ${
          currentStatus === "failed" ? "text-red-600" : "text-gray-800"
        }`}>
          {STATUS_MSG[currentStatus]}
        </p>

        {currentStatus === "generating" && (
          <p className="text-gray-500 text-sm animate-pulse">
            {generatingSubMsg(subProgress)}
          </p>
        )}

        {currentStatus === "failed" && order?.error_msg && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700 text-left">
            <strong>错误详情：</strong>{order.error_msg}
            <div className="mt-2">
              <p>请联系客服获得帮助：</p>
              <p className="font-mono">service@example.com</p>
            </div>
          </div>
        )}

        {/* ── 完成态：下载按钮和邮件已发送 ──────────────────────────────── */}
        {showDownloadButton && showEmailSent && (
          <div className="mt-6 space-y-3">
            <div className="bg-green-50 border border-green-200 rounded p-3 text-green-700">
              <p className="font-medium">邮件已发送</p>
              <p className="text-sm">我们已向您的邮箱发送了回忆录PDF文件</p>
            </div>
            {order?.pdf_url && (
              <a
                href={`/api/download/${orderNo}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition"
              >
                📥 下载 PDF 回忆录
              </a>
            )}
            <div>
              <button
                onClick={() => navigate("/")}
                className="text-indigo-600 hover:text-indigo-800 text-sm"
              >
                返回首页
              </button>
            </div>
          </div>
        )}

        {/* ── 失败态：错误信息和客服联系方式 ─────────────────────────────── */}
        {currentStatus === "failed" && (
          <div className="mt-6">
            <button
              onClick={() => navigate(`/payment/${orderNo}`)}
              className="inline-flex items-center px-5 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 font-medium transition"
            >
              重新支付 / 重试
            </button>
          </div>
        )}

        {/* ── 进行中：等待提示 ──────────────────────────────────── */}
        {["pending", "paid", "generating"].includes(currentStatus) && (
          <p className="mt-6 text-gray-400 text-xs">
            请耐心等待，此页面会自动更新，无需手动刷新。
          </p>
        )}
      </div>
    </div>
  );
}