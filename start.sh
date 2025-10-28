#!/bin/bash
# start.sh - Linux/Mac启动脚本

echo "=================================="
echo "🚀 智能Agent系统 - Web版启动脚本"
echo "=================================="
echo ""

# 检查Python
if ! command -v python3 &> /dev/null; then
    echo "❌ 错误: 未找到Python3"
    echo "   请先安装Python 3.9+"
    exit 1
fi

# 检查Node
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到Node.js"
    echo "   请先安装Node.js 18+"
    exit 1
fi

echo "✅ 环境检查通过"
echo ""

# 启动后端
echo "1️⃣ 启动后端服务..."
cd backend

# 检查虚拟环境
if [ ! -d "venv" ]; then
    echo "   创建虚拟环境..."
    python3 -m venv venv
fi

# 激活虚拟环境
source venv/bin/activate

# 安装依赖
if [ ! -f "venv/.installed" ]; then
    echo "   安装Python依赖..."
    pip install -q fastapi uvicorn openai requests python-multipart
    touch venv/.installed
fi

# 后台启动
echo "   启动FastAPI服务器..."
python main.py > ../backend.log 2>&1 &
BACKEND_PID=$!
echo "   ✅ 后端已启动 (PID: $BACKEND_PID)"
echo "   📝 日志: backend.log"
echo ""

# 等待后端启动
sleep 2

# 启动前端
echo "2️⃣ 启动前端服务..."
cd ../frontend

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "   安装Node依赖..."
    npm install -q
fi

echo "   启动Vite开发服务器..."
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   ✅ 前端已启动 (PID: $FRONTEND_PID)"
echo "   📝 日志: frontend.log"
echo ""

echo "=================================="
echo "✨ 启动完成！"
echo "=================================="
echo ""
echo "📍 访问地址:"
echo "   前端: http://localhost:5173"
echo "   后端: http://localhost:8000"
echo "   API文档: http://localhost:8000/docs"
echo ""
echo "📝 日志文件:"
echo "   后端: backend.log"
echo "   前端: frontend.log"
echo ""
echo "🛑 停止服务:"
echo "   按 Ctrl+C 或运行: ./stop.sh"
echo ""

# 保存PID到文件
echo $BACKEND_PID > .backend.pid
echo $FRONTEND_PID > .frontend.pid

# 等待中断
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait

# ==========================================
# start.bat - Windows启动脚本
# ==========================================
# 将以下内容保存为 start.bat

: @echo off
: chcp 65001 >nul
: echo ==================================
: echo 🚀 智能Agent系统 - Web版启动脚本
: echo ==================================
: echo.
: 
: REM 检查Python
: python --version >nul 2>&1
: if errorlevel 1 (
:     echo ❌ 错误: 未找到Python
:     echo    请先安装Python 3.9+
:     pause
:     exit /b 1
: )
: 
: REM 检查Node
: node --version >nul 2>&1
: if errorlevel 1 (
:     echo ❌ 错误: 未找到Node.js
:     echo    请先安装Node.js 18+
:     pause
:     exit /b 1
: )
: 
: echo ✅ 环境检查通过
: echo.
: 
: REM 启动后端
: echo 1️⃣ 启动后端服务...
: cd backend
: 
: REM 检查虚拟环境
: if not exist "venv" (
:     echo    创建虚拟环境...
:     python -m venv venv
: )
: 
: REM 激活虚拟环境并安装依赖
: call venv\Scripts\activate
: 
: if not exist "venv\.installed" (
:     echo    安装Python依赖...
:     pip install -q fastapi uvicorn openai requests python-multipart
:     type nul > venv\.installed
: )
: 
: REM 启动后端
: echo    启动FastAPI服务器...
: start "Agent Backend" /MIN python main.py
: echo    ✅ 后端已启动
: echo.
: 
: REM 等待后端启动
: timeout /t 3 /nobreak >nul
: 
: REM 启动前端
: echo 2️⃣ 启动前端服务...
: cd ..\frontend
: 
: REM 安装依赖
: if not exist "node_modules" (
:     echo    安装Node依赖...
:     call npm install
: )
: 
: echo    启动Vite开发服务器...
: start "Agent Frontend" npm run dev
: echo    ✅ 前端已启动
: echo.
: 
: echo ==================================
: echo ✨ 启动完成！
: echo ==================================
: echo.
: echo 📍 访问地址:
: echo    前端: http://localhost:5173
: echo    后端: http://localhost:8000
: echo    API文档: http://localhost:8000/docs
: echo.
: echo 🛑 关闭窗口即可停止服务
: echo.
: pause