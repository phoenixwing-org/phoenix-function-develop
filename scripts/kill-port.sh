#!/bin/bash

# 自动检查并杀掉占用指定端口的进程
# 使用方法: ./scripts/kill-port.sh [端口号1] [端口号2] ...
# 例如: ./scripts/kill-port.sh 9201 9202
# 如果不提供参数，默认杀掉 9201 和 9202

# 如果没有提供参数，使用默认端口
if [ $# -eq 0 ]; then
  PORTS=(9201 9202)
else
  PORTS=("$@")
fi

# 处理每个端口
for PORT in "${PORTS[@]}"; do
  echo ""
  echo "检查端口 $PORT..."
  
  # 查找占用端口的进程
  PIDS=$(lsof -ti:$PORT 2>/dev/null)
  
  if [ -z "$PIDS" ]; then
    echo "✅ 端口 $PORT 未被占用"
    continue
  fi
  
  echo "⚠️  发现进程占用端口 $PORT:"
  lsof -i:$PORT 2>/dev/null
  
  echo ""
  echo "正在杀掉端口 $PORT 的进程..."
  
  # 杀掉所有占用该端口的进程
  for PID in $PIDS; do
    echo "  杀掉进程 $PID"
    kill -9 $PID 2>/dev/null
  done
  
  # 等待一下
  sleep 1
  
  # 再次检查
  if lsof -ti:$PORT > /dev/null 2>&1; then
    echo "❌ 端口 $PORT 仍被占用，尝试强制杀掉..."
    lsof -ti:$PORT 2>/dev/null | xargs kill -9 2>/dev/null
    sleep 1
    if lsof -ti:$PORT > /dev/null 2>&1; then
      echo "❌ 无法释放端口 $PORT"
    else
      echo "✅ 端口 $PORT 已释放"
    fi
  else
    echo "✅ 端口 $PORT 已释放"
  fi
done

echo ""
echo "✅ 所有端口处理完成"

