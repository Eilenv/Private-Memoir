import { useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";

const VERSIONS = [
  { key: "basic", label: "基础版", price: "¥299", desc: "8个问题，文字回答" },
  { key: "standard", label: "标准版", price: "¥599", desc: "8个问题 + 语音补充" },
  { key: "premium", label: "高级版", price: "¥999", desc: "8个问题 + 语音 + 精修" },
];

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

type FormData = {
  version: string;
  name: string;
  email: string;
  answers: string[];
  voiceUrl: string;
};

const initialData: FormData = {
  version: "",
  name: "",
  email: "",
  answers: Array(8).fill(""),
  voiceUrl: "",
};

export default function CreatePage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(initialData);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [orderNo, setOrderNo] = useState("");

  const validate = (): boolean => {
    const errs: string[] = [];
    if (step === 1 && !form.version) errs.push("请选择版本");
    if (step === 2) {
      if (!form.name.trim()) errs.push("请填写姓名");
      if (!form.email.trim()) errs.push("请填写邮箱");
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
        errs.push("邮箱格式不正确");
    }
    setErrors(errs);
    return errs.length === 0;
  };

  const next = () => { if (validate()) setStep((s) => s + 1); };
  const prev = () => { setErrors([]); setStep((s) => s - 1); };

  const setAnswer = (i: number, val: string) => {
    setForm((f) => {
      const answers = [...f.answers];
      answers[i] = val;
      return { ...f, answers };
    });
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          version: form.version,
          answers: form.answers,
          voiceUrl: form.voiceUrl,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setOrderNo(data.orderNo);
      } else {
        setErrors([data.error || "提交失败"]);
      }
    } catch {
      setErrors(["网络错误，请重试"]);
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabel = ["选择版本", "个人信息", "回答问题", "预览提交"];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h2 className="text-2xl font-semibold mb-6">定制回忆录</h2>

      {/* Progress */}
      <div className="flex items-center mb-8">
        {stepLabel.map((label, i) => (
          <div key={i} className="flex items-center flex-1 last:flex-initial">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  step > i + 1
                    ? "bg-green-500 text-white"
                    : step === i + 1
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-200 text-gray-500"
                }`}
              >
                {step > i + 1 ? "✓" : i + 1}
              </div>
              <span className="text-xs mt-1 text-gray-500">{label}</span>
            </div>
            {i < 3 && (
              <div
                className={`flex-1 h-0.5 mx-2 ${
                  step > i + 1 ? "bg-green-500" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg shadow-md p-8">
        {errors.length > 0 && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {errors.map((e, i) => (
              <p key={i}>{e}</p>
            ))}
          </div>
        )}

        {step === 1 && <StepVersion form={form} setForm={setForm} />}
        {step === 2 && <StepInfo form={form} setForm={setForm} />}
        {step === 3 && (
          <StepQuestions
            form={form}
            setAnswer={setAnswer}
            setForm={setForm}
          />
        )}
        {step === 4 && orderNo ? (
          <StepDone orderNo={orderNo} />
        ) : step === 4 ? (
          <StepPreview form={form} />
        ) : null}

        {/* Navigation */}
        {step < 4 && (
          <div className="flex justify-between mt-8">
            <button
              onClick={prev}
              disabled={step === 1}
              className="px-6 py-2 rounded-md border border-gray-300 text-gray-700 disabled:opacity-30 hover:bg-gray-50"
            >
              上一步
            </button>
            <button
              onClick={next}
              className="px-6 py-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
            >
              下一步
            </button>
          </div>
        )}

        {step === 4 && !orderNo && (
          <div className="flex justify-between mt-8">
            <button
              onClick={prev}
              className="px-6 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              上一步
            </button>
            <button
              onClick={submit}
              disabled={submitting}
              className="px-6 py-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "提交中..." : "确认提交"}
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 text-center">
        <Link to="/" className="text-indigo-600 hover:text-indigo-800">
          ← 返回首页
        </Link>
      </div>
    </div>
  );
}

/* ── Step Components ─────────────────────────────────── */

function StepVersion({
  form,
  setForm,
}: {
  form: FormData;
  setForm: React.Dispatch<React.SetStateAction<FormData>>;
}) {
  return (
    <div>
      <h3 className="text-lg font-medium mb-4">选择回忆录版本</h3>
      <div className="grid grid-cols-3 gap-4">
        {VERSIONS.map((v) => (
          <button
            key={v.key}
            onClick={() => setForm((f) => ({ ...f, version: v.key }))}
            className={`p-4 rounded-lg border-2 text-left transition-colors ${
              form.version === v.key
                ? "border-indigo-600 bg-indigo-50"
                : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <div className="font-semibold">{v.label}</div>
            <div className="text-indigo-600 font-bold mt-1">{v.price}</div>
            <div className="text-xs text-gray-500 mt-2">{v.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepInfo({
  form,
  setForm,
}: {
  form: FormData;
  setForm: React.Dispatch<React.SetStateAction<FormData>>;
}) {
  return (
    <div>
      <h3 className="text-lg font-medium mb-4">个人信息</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            姓名
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="请输入姓名"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            邮箱
          </label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="请输入邮箱"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
      </div>
    </div>
  );
}

function StepQuestions({
  form,
  setAnswer,
  setForm,
}: {
  form: FormData;
  setAnswer: (i: number, val: string) => void;
  setForm: React.Dispatch<React.SetStateAction<FormData>>;
}) {
  return (
    <div>
      <h3 className="text-lg font-medium mb-4">
        回答问题 <span className="text-sm text-gray-500">(8/{form.answers.filter(Boolean).length} 已填写)</span>
      </h3>
      <div className="space-y-5">
        {QUESTIONS.map((q, i) => (
          <div key={i}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {i + 1}. {q}
            </label>
            <textarea
              rows={3}
              value={form.answers[i]}
              onChange={(e) => setAnswer(i, e.target.value)}
              placeholder="请输入你的回答..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
            {i === 7 && form.version !== "basic" && (
              <VoiceRecorder
                voiceUrl={form.voiceUrl}
                onUploaded={(url) => setForm((f) => ({ ...f, voiceUrl: url }))}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function VoiceRecorder({
  voiceUrl,
  onUploaded,
}: {
  voiceUrl: string;
  onUploaded: (url: string) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadBlob = useCallback(async (blob: Blob) => {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("voice", blob, "recording.webm");
      const res = await fetch("/api/upload-voice", { method: "POST", body: fd });
      const data = await res.json();
      if (data.success) onUploaded(data.url);
      else setError(data.error || "上传失败");
    } catch {
      setError("上传失败，请重试");
    } finally {
      setUploading(false);
    }
  }, [onUploaded]);

  const startRecording = async () => {
    setError("");
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        uploadBlob(blob);
      };
      mr.start();
      mediaRef.current = mr;
      setRecording(true);
    } catch {
      setError("无法访问麦克风，请检查权限");
    }
  };

  const stopRecording = () => {
    mediaRef.current?.stop();
    setRecording(false);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadBlob(file);
  };

  return (
    <div className="mt-2 p-3 bg-gray-50 rounded-md border border-gray-200">
      <div className="flex items-center gap-3 flex-wrap">
        {!recording ? (
          <button
            onClick={startRecording}
            className="px-3 py-1.5 text-sm bg-red-500 text-white rounded hover:bg-red-600 flex items-center gap-1"
          >
            <span>🎙</span> 开始录音
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="px-3 py-1.5 text-sm bg-gray-700 text-white rounded hover:bg-gray-800 animate-pulse"
          >
            ⏹ 停止录音
          </button>
        )}
        <span className="text-xs text-gray-500">或</span>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-100"
        >
          📁 上传音频文件
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFile}
          className="hidden"
        />
      </div>
      {uploading && <p className="text-xs text-indigo-600 mt-2">上传中...</p>}
      {error && <p className="text-xs text-red-500 mt-2">{error}</p>}
      {voiceUrl && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-green-600">✓ 已上传</span>
          <audio controls src={voiceUrl} className="h-8" />
        </div>
      )}
    </div>
  );
}

function StepPreview({ form }: { form: FormData }) {
  const version = VERSIONS.find((v) => v.key === form.version);
  return (
    <div>
      <h3 className="text-lg font-medium mb-4">预览确认</h3>
      <dl className="space-y-4 text-sm">
        <div>
          <dt className="font-medium text-gray-500">版本</dt>
          <dd className="mt-1">{version?.label} ({version?.price})</dd>
        </div>
        <div>
          <dt className="font-medium text-gray-500">姓名</dt>
          <dd className="mt-1">{form.name}</dd>
        </div>
        <div>
          <dt className="font-medium text-gray-500">邮箱</dt>
          <dd className="mt-1">{form.email}</dd>
        </div>
        <div className="border-t pt-4">
          <dt className="font-medium text-gray-500 mb-2">回答</dt>
          {QUESTIONS.map((q, i) => (
            <div key={i} className="mb-3">
              <dt className="text-gray-700 font-medium">
                {i + 1}. {q}
              </dt>
              <dd className="mt-1 text-gray-600 whitespace-pre-wrap">
                {form.answers[i] || <span className="text-gray-400 italic">未填写</span>}
              </dd>
            </div>
          ))}
        </div>
        {form.voiceUrl && (
          <div>
            <dt className="font-medium text-gray-500">录音</dt>
            <dd className="mt-1">
              <audio controls src={form.voiceUrl} className="h-8" />
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function StepDone({ orderNo }: { orderNo: string }) {
  return (
    <div className="text-center py-8">
      <div className="text-5xl mb-4">✓</div>
      <h3 className="text-lg font-medium text-green-700">提交成功！</h3>
      <p className="text-gray-600 mt-2">
        订单号：<span className="font-mono font-bold">{orderNo}</span>
      </p>
      <Link
        to={`/payment/${orderNo}`}
        className="inline-block mt-6 px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
      >
        前往支付
      </Link>
    </div>
  );
}
