export default function AdminPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h2 className="text-2xl font-semibold mb-6">管理员后台</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">系统概览</h3>
          <ul className="space-y-2 text-gray-600">
            <li>总订单数: 124</li>
            <li>今日新增: 5</li>
            <li>待处理: 3</li>
            <li>总收入: ¥12,400</li>
          </ul>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">最近订单</h3>
          <ul className="space-y-2 text-gray-600">
            <li>#ORD-20230101: 已完成</li>
            <li>#ORD-20230102: 已支付</li>
            <li>#ORD-20230103: 生成中</li>
            <li>#ORD-20230104: 待支付</li>
          </ul>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">系统状态</h3>
          <ul className="space-y-2 text-gray-600">
            <li>后端服务: 正常运行</li>
            <li>数据库: 正常运行</li>
            <li>存储空间: 45% 使用中</li>
            <li>当前版本: v1.0.0</li>
          </ul>
        </div>
      </div>

      <div className="mt-8 bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">操作面板</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700">
            查看订单
          </button>
          <button className="bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700">
            生成报告
          </button>
          <button className="bg-yellow-500 text-white py-2 px-4 rounded-md hover:bg-yellow-600">
            系统设置
          </button>
          <button className="bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700">
            清理缓存
          </button>
        </div>
      </div>
    </div>
  );
}