#!/bin/bash

# 启动脚本

# 设置默认环境变量
export NODE_ENV=production
export DEMO_MODE=${DEMO_MODE:-false}

# 如果是演示模式，设置特定值
if [ "$DEMO_MODE" = "true" ]; then
    echo "Running in demo mode"
    export ADMIN_PASSWORD_HASH='$2b$10$example-hash-for-demo-login'
    export OPENAI_API_KEY='demo-key'
    export PAYJS_MCH_ID='demo-mch-id'
    export PAYJS_KEY='demo-key'
fi

# 启动 nginx
nginx -g "daemon off;" &
NGINX_PID=$!

# 启动后端服务
cd /app/backend
node server.js &
BACKEND_PID=$!

# 等待进程结束
wait $NGINX_PID $BACKEND_PID