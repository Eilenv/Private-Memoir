# 私人记忆回忆录 (项目未完整，处于开发阶段)

# 私人记忆回忆录 - Docker 配置

## Dockerfile (多阶段构建)

此 Dockerfile 实现了以下功能：
1. **前端构建阶段**：使用 Alpine Linux 构建 React 前端应用
2. **后端构建阶段**：使用 Alpine Linux 构建 Node.js 后端服务
3. **生产环境阶段**：整合前端和后端，只包含生产所需依赖

## docker-compose.yml

该文件定义了两个服务：
1. **backend**：运行 Node.js 后端服务
   - 使用多阶段构建的生产镜像
   - 映射端口 3001
   - 挂载存储卷和数据库卷
   - 支持环境变量配置

2. **nginx**：反向代理服务器
   - 提供静态文件服务
   - 反向代理到后端服务
   - 支持 HTTPS

## DEMO_MODE 支持

当设置 `DEMO_MODE=true` 时，系统会：
- 使用模拟 OpenAI API (返回固定样章内容)
- 模拟支付自动成功
- 使用管理员密码 `demo123`
- 自动填充演示订单数据

## 使用方法

### 本地开发环境
```bash
# 构建并运行
docker-compose up --build

# 在演示模式下运行
DEMO_MODE=true docker-compose up --build
```

### 生产环境
```bash
# 设置环境变量
cp .env.example .env
# 编辑 .env 文件填写真实配置

# 运行
docker-compose up -d
```

### 生成演示数据
在演示模式下，系统会自动初始化数据库并填充演示订单数据。