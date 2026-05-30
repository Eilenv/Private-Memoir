# 多阶段构建 Dockerfile

# 第一阶段：构建前端
FROM node:18-alpine AS frontend-build

WORKDIR /app/frontend

# 复制前端依赖文件
COPY frontend/package*.json ./
COPY frontend/ ./

# 安装前端依赖
RUN npm ci

# 构建前端应用
RUN npm run build

# 第二阶段：后端构建
FROM node:18-alpine AS backend-build

WORKDIR /app/backend

# 复制后端依赖文件
COPY backend/package*.json ./
COPY backend/ ./

# 安装后端依赖
RUN npm ci

# 第三阶段：生产环境
FROM node:18-alpine AS production

# 设置工作目录
WORKDIR /app

# 复制构建好的前端文件
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

# 复制构建好的后端文件
COPY --from=backend-build /app/backend ./

# 复制数据库文件
COPY database/schema.sql ./

# 创建必要的目录
RUN mkdir -p storage/voice storage/downloads

# 安装生产依赖
RUN npm ci --production

# 暴露端口
EXPOSE 3001

# 启动命令
CMD ["node", "server.js"]