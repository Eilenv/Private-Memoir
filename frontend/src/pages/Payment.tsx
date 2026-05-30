import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import axios from "axios";

// ------------------------------------------------------------------
// 支付模式切换：将 MOCK_MODE 改为 false 并配置后端 PAYJS 密钥即可
// 切换到真实 PayJS 扫码支付。接口签名保持不变，只需替换调用目标。
// ------------------------------------------------------------------
const MOCK_MODE = true;

type OrderStatus = "pending" | "paid" | "generating" | "completed" | "failed";

interface OrderInfo {
  order_no: string;
  status: OrderStatus;
  version: string;
  version_label: string;
  amount: number;
  user_name: string;
  created_at: string;
  paid_at: string | null;
  error_msg: string | null;
}

export default function PaymentPage() {
  const { orderNo } = useParams<{ orderNo: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<"wechat" | "alipay">("wechat");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  // 防止轮询重复触发
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── 加载订单信息 ──────────────────────────────────────────────────
  useEffect(() => {
    if (!orderNo) return;
    setLoading(true);
    axios
      .get(`/api/orders/${orderNo}/status`)
      .then((res) => {
        if (res.data.success) {
          setOrder(res.data.order);
          // 如果订单已支付（或已在生成中），直接跳走
          if (["paid", "generating", "completed"].includes(res.data.order.status)) {
            navigate(`/waiting/${orderNo}`, { replace: true });
          }
        } else {
          setFetchError(res.data.error || "加载失败");
        }
      })
      .catch((err) => {
        setFetchError(err.response?.data?.error || err.message || "网络错误");
      })
      .finally(() => setLoading(false));
  }, [orderNo, navigate]);

  // ── 支付后轮询状态，确认后端已更新再跳转 ───────────────────────────
  const startPolling = () => {
    if (pollingRef.current) return; // 防止重复
    pollingRef.current = setInterval(async () => {
      try {
        const res = await axios.get(`/api/orders/${orderNo}/status`);
        if (!res.data.success) return;
        const current: OrderStatus = res.data.order.status;
        if (current !== "pending") {
          clearInterval(pollingRef.current!);
          pollingRef.current = null;
          navigate(`/waiting/${orderNo}`, { replace: true });
        }
      } catch {
        // 网络抖动，继续轮询
      }
    }, 1500);
  };

  // 组件卸载时清理轮询
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  // ── 发起支付 ──────────────────────────────────────────────────────
  const handlePayment = async () => {
    if (!orderNo) return;
    setPaying(true);
    setPayError(null);

    try {
      if (MOCK_MODE) {
        // ── 模拟模式：调用后端 mock-payment 接口 ────────────────
        const res = await axios.post("/api/mock-payment", { orderNo });
        if (!res.data.success) {
          throw new Error(res.data.error || "支付失败");
        }
      } else {
        // ── PayJS 真实支付（占位，后续实现）──────────────────────
        // const res = await axios.post("/api/payjs/create", {
        //   orderNo,
        //   type: paymentMethod,  // wechat | alipay
        // });
        // 后端返回 { qrcodeUrl, payUrl } → 展示二维码或跳转
        throw new Error("PayJS 真实支付尚未实现，请在后端配置 PAYJS 密钥后启用");
      }

      // 支付请求已接受，开始轮询等待后端状态更新
      startPolling();
    } catch (err: any) {
      setPayError(err.message || "支付失败，请重试");
      setPaying(false);
    }
  };

  // ── 加载中 ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="animate-pulse text-gray-500">加载订单信息...</div>
      </div>
    );
  }

  // ── 加载失败 ──────────────────────────────────────────────────────
  if (fetchError || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-700 font-medium mb-2">无法加载订单</p>
          <p className="text-red-500 text-sm">{fetchError || "订单不存在"}</p>
        </div>
        <button
          onClick={() => navigate("/create")}
          className="mt-6 text-indigo-600 hover:text-indigo-800"
        >
          ← 返回创建页
        </button>
      </div>
    );
  }

  // ── 主界面 ────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h2 className="text-2xl font-semibold mb-2">支付订单</h2>
      <p className="text-gray-600 mb-6">
        订单号：<span className="font-mono font-medium">{order.order_no}</span>
      </p>

      {/* 订单摘要卡片 */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4 mb-6">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-600">客户姓名</span>
          <span className="font-medium text-gray-800">{order.user_name}</span>
        </div>
        <div className="flex justify-between items-center text-sm mt-2">
          <span className="text-gray-600">版本</span>
          <span className="font-medium text-gray-800">{order.version_label}</span>
        </div>
        <div className="flex justify-between items-center text-sm mt-2">
          <span className="text-gray-600">创建时间</span>
          <span className="font-medium text-gray-800">
            {new Date(order.created_at).toLocaleString("zh-CN")}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        {/* 支付方式选择（保留，供后续 PayJS 真实支付使用）*/}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">选择支付方式</h3>
          <div className="grid grid-cols-2 gap-4">
            <div
              className={`border-2 rounded-lg p-4 cursor-pointer transition ${
                paymentMethod === "wechat"
                  ? "border-green-500 bg-green-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => setPaymentMethod("wechat")}
            >
              <div className="flex items-center">
                <div className="mr-3 w-7 h-7 bg-green-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">W</span>
                </div>
                <span className="font-medium">微信支付</span>
              </div>
            </div>

            <div
              className={`border-2 rounded-lg p-4 cursor-pointer transition ${
                paymentMethod === "alipay"
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => setPaymentMethod("alipay")}
            >
              <div className="flex items-center">
                <div className="mr-3 w-7 h-7 bg-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">A</span>
                </div>
                <span className="font-medium">支付宝</span>
              </div>
            </div>
          </div>
        </div>

        {/* 金额 + 支付按钮 */}
        <div className="border-t pt-6 mt-6">
          <div className="flex justify-between items-center mb-6">
            <span className="text-lg font-medium">应付金额：</span>
            <span className="text-3xl font-bold text-indigo-600">
              ¥{order.amount.toFixed(2)}
            </span>
          </div>

          {/* 错误提示 */}
          {payError && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">
              {payError}
            </div>
          )}

          <button
            onClick={handlePayment}
            disabled={paying}
            className={`w-full py-3 px-4 rounded-md text-white font-medium transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
              paying
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800"
            }`}
          >
            {paying ? (
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
                支付处理中...
              </span>
            ) : MOCK_MODE ? (
              "🧪 模拟支付"
            ) : (
              "立即支付"
            )}
          </button>

          {MOCK_MODE && (
            <p className="mt-3 text-center text-xs text-amber-600">
              ⚠️ 当前为模拟模式，点击即完成支付，不产生真实扣款。
              <br />
              后续接入 PayJS 后将展示扫码支付二维码。
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 text-center">
        <button
          onClick={() => navigate("/create")}
          className="text-indigo-600 hover:text-indigo-800"
        >
          ← 返回上一页
        </button>
      </div>
    </div>
  );
}
