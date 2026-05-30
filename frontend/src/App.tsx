import { Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home";
import CreatePage from "./pages/Create";
import PaymentPage from "./pages/Payment";
import WaitingPage from "./pages/Waiting";
import AdminLoginPage from "./pages/AdminLogin";
import AdminOrdersPage from "./pages/AdminOrders";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold tracking-tight">
            私人记忆回忆录
          </Link>
          <nav className="flex gap-4 text-sm text-gray-600">
            <Link to="/" className="hover:text-gray-900">首页</Link>
            <Link to="/create" className="hover:text-gray-900">定制</Link>
            <Link to="/admin/login" className="hover:text-gray-900">后台</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<CreatePage />} />
          <Route path="/payment/:orderNo" element={<PaymentPage />} />
          <Route path="/waiting/:orderNo" element={<WaitingPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
        </Routes>
      </main>
      <footer className="text-center text-xs text-gray-400 py-6">
        &copy; {new Date().getFullYear()} 私人记忆回忆录
      </footer>
    </div>
  );
}
