\# ✅ 智能Agent系统 - 完整文件清单



\## 📦 项目文件结构



```

intelligent-agent-web

├── backend                          # 后端目录

│   ├── main.py                       # ✅ FastAPI主程序（新建）

│   ├── agent.py                      # ✅ 单Agent核心（已有）

│   ├── multi\_agent.py                # ✅ 多Agent系统（已有）

│   ├── knowledge\_base.py             # ✅ 知识库系统（已有）

│   ├── kb\_tools.py                   # ✅ 知识库工具（已有）

│   ├── memory.py                     # ✅ 记忆管理（已有）

│   ├── tools.py                      # ✅ 工具集成（已有）

│   ├── config.py                     # ✅ 配置文件（已有）

│   ├── kb\_viewer.py                  # ✅ 知识库查看工具（已有）

│   ├── test\_kb\_task.py               # ✅ 测试脚本（已有）

│   ├── requirements.txt              # ⚠️ 需要更新

│   └── data                         # 数据目录（自动创建）

│

├── frontend                         # 前端目录

│   ├── src

│   │   ├── App.jsx                   # ✅ 主应用（新建）

│   │   ├── App.css                   # ✅ 主样式（新建）

│   │   ├── main.jsx                  # ⚠️ Vite自动生成

│   │   ├── index.css                 # ⚠️ Vite自动生成

│   │   ├── contexts

│   │   │   └── AgentContext.jsx      # ✅ Context管理（新建）

│   │   ├── pages

│   │   │   ├── DashboardPage.jsx     # ✅ 仪表板（新建）

│   │   │   ├── ChatPage.jsx          # ✅ 对话页面（新建）

│   │   │   ├── KnowledgePage.jsx     # ✅ 知识库（新建）

│   │   │   ├── MemoryPage.jsx        # ✅ 记忆管理（新建）

│   │   │   └── MultiAgentPage.jsx    # ✅ 多Agent（新建）

│   │   └── styles                   # ⚠️ 需要创建样式文件

│   │       ├── ChatPage.css

│   │       ├── KnowledgePage.css

│   │       ├── MemoryPage.css

│   │       ├── MultiAgentPage.css

│   │       └── DashboardPage.css

│   ├── package.json                  # ✅ 依赖配置（新建）

│   ├── vite.config.js                # ⚠️ 需要创建

│   └── index.html                    # ⚠️ Vite自动生成

│

├── start.sh                          # ✅ LinuxMac启动脚本（新建）

├── start.bat                         # ✅ Windows启动脚本（新建）

├── WEB\_README.md                     # ✅ Web版说明（新建）

├── DEPLOYMENT.md                     # ✅ 部署指南（新建）

└── CHECKLIST.md                      # ✅ 本文件（新建）

```



\## 🔧 部署检查清单



\### 第一步：准备后端文件



\- \[x] 1. 创建 `backend` 目录

\- \[ ] 2. 复制所有Python文件到backend目录

&nbsp; - agent.py

&nbsp; - multi\_agent.py

&nbsp; - knowledge\_base.py

&nbsp; - kb\_tools.py

&nbsp; - memory.py

&nbsp; - tools.py

&nbsp; - config.py

&nbsp; - main.py (新)

&nbsp; 

\- \[ ] 3. 创建 `backendrequirements.txt`

```txt

fastapi==0.109.0

uvicorn\[standard]==0.27.0

pydantic==2.5.3

python-multipart==0.0.6

openai=1.0.0

requests=2.31.0

```



\- \[ ] 4. 配置API密钥 (编辑 config.py)



\### 第二步：准备前端文件



\- \[ ] 1. 创建 `frontend` 目录

\- \[ ] 2. 初始化Vite项目

```bash

cd frontend

npm create vite@latest . -- --template react

```



\- \[ ] 3. 创建目录结构

```bash

mkdir -p srccontexts srcpages srcstyles

```



\- \[ ] 4. 复制React组件

&nbsp; - srcApp.jsx

&nbsp; - srcApp.css

&nbsp; - srccontextsAgentContext.jsx

&nbsp; - srcpagesDashboardPage.jsx

&nbsp; - srcpagesChatPage.jsx

&nbsp; - srcpagesKnowledgePage.jsx

&nbsp; - srcpagesMemoryPage.jsx

&nbsp; - srcpagesMultiAgentPage.jsx



\- \[ ] 5. 创建 `vite.config.js`

```javascript

import { defineConfig } from 'vite'

import react from '@vitejsplugin-react'



export default defineConfig({

&nbsp; plugins \[react()],

&nbsp; server {

&nbsp;   port 5173,

&nbsp;   proxy {

&nbsp;     'api' {

&nbsp;       target 'httplocalhost8000',

&nbsp;       changeOrigin true,

&nbsp;     }

&nbsp;   }

&nbsp; }

})

```



\- \[ ] 6. 安装依赖

```bash

npm install react-router-dom

```



\- \[ ] 7. 更新 `srcmain.jsx`

```javascript

import React from 'react'

import ReactDOM from 'react-domclient'

import App from '.App.jsx'

import '.index.css'



ReactDOM.createRoot(document.getElementById('root')).render(

&nbsp; React.StrictMode

&nbsp;   App 

&nbsp; React.StrictMode,

)

```



\### 第三步：创建样式文件



在 `frontendsrcstyles` 目录下创建以下空文件（或使用基础样式）



\- \[ ] ChatPage.css

\- \[ ] KnowledgePage.css

\- \[ ] MemoryPage.css

\- \[ ] MultiAgentPage.css

\- \[ ] DashboardPage.css



基础样式模板 (每个文件都可以先用这个)

```css

&nbsp;页面容器 

.页面名-page {

&nbsp; padding 20px;

&nbsp; height 100%;

&nbsp; overflow-y auto;

}



&nbsp;根据需要添加更多样式 

```



\### 第四步：测试启动



\#### 方式1 手动启动



终端1 - 后端

```bash

cd backend

python main.py

```



终端2 - 前端

```bash

cd frontend

npm run dev

```



\#### 方式2 使用启动脚本



LinuxMac

```bash

chmod +x start.sh

.start.sh

```



Windows

```bash

start.bat

```



\### 第五步：验证功能



\- \[ ] 1. 访问前端 httplocalhost5173

\- \[ ] 2. 访问后端API文档 httplocalhost8000docs

\- \[ ] 3. 测试健康检查

```bash

curl httplocalhost8000apihealth

```



\- \[ ] 4. 测试对话功能

&nbsp; - 进入对话页面

&nbsp; - 输入你好

&nbsp; - 查看是否有回复



\- \[ ] 5. 测试知识库

&nbsp; - 进入知识库页面

&nbsp; - 点击添加知识

&nbsp; - 添加测试数据



\- \[ ] 6. 测试多Agent

&nbsp; - 进入多Agent页面

&nbsp; - 查看Agent列表

&nbsp; - 提交测试任务



\## 🐛 常见问题解决



\### 问题1 后端端口被占用

```bash

\# 查找占用进程

lsof -i 8000  # MacLinux

netstat -ano  findstr 8000  # Windows



\# 杀死进程或修改端口

```



\### 问题2 前端无法访问后端

检查项

\- \[ ] 后端是否运行

\- \[ ] CORS配置是否正确

\- \[ ] 代理配置是否正确

\- \[ ] 防火墙设置



解决方案

```javascript

&nbsp;检查 vite.config.js 的代理配置

proxy {

&nbsp; 'api' {

&nbsp;   target 'httplocalhost8000',

&nbsp;   changeOrigin true,

&nbsp; }

}

```



\### 问题3 样式不显示

检查

\- \[ ] CSS文件是否导入

\- \[ ] 文件路径是否正确

\- \[ ] 浏览器控制台是否有错误



\### 问题4 知识库为空

解决

```bash

cd backend

python test\_kb\_task.py

\# 选择 2 手动添加测试数据

```



\### 问题5 依赖安装失败

Python依赖

```bash

\# 使用国内镜像

pip install -i httpspypi.tuna.tsinghua.edu.cnsimple -r requirements.txt

```



Node依赖

```bash

\# 使用淘宝镜像

npm install --registry=httpsregistry.npmmirror.com

```



\## 📋 部署前自检



在正式部署前，请确认



\- \[ ] ✅ 所有文件都已创建

\- \[ ] ✅ API密钥已配置

\- \[ ] ✅ 依赖已安装

\- \[ ] ✅ 本地测试通过

\- \[ ] ✅ 知识库功能正常

\- \[ ] ✅ 对话功能正常

\- \[ ] ✅ 多Agent功能正常

\- \[ ] ✅ 样式显示正常

\- \[ ] ✅ 没有控制台错误



\## 🚀 快速命令参考



\### 后端命令

```bash

\# 安装依赖

pip install -r requirements.txt



\# 启动服务

python main.py



\# 或使用uvicorn

uvicorn mainapp --reload --host 0.0.0.0 --port 8000



\# 测试API

curl httplocalhost8000apihealth

```



\### 前端命令

```bash

\# 安装依赖

npm install



\# 开发模式

npm run dev



\# 构建生产版本

npm run build



\# 预览生产版本

npm run preview

```



\### 数据管理

```bash

\# 查看知识库

cd backend

python kb\_viewer.py



\# 添加测试数据

python test\_kb\_task.py



\# 备份数据

tar -czf backup.tar.gz data

```



\## 📊 性能检查



部署后检查以下指标



\- \[ ] 页面加载时间  2秒

\- \[ ] API响应时间  500ms

\- \[ ] 内存占用合理 ( 500MB)

\- \[ ] CPU使用率正常 ( 50%)

\- \[ ] 没有内存泄漏



\## 🔒 安全检查



\- \[ ] API密钥不在Git中

\- \[ ] CORS配置正确

\- \[ ] 生产环境使用HTTPS

\- \[ ] 敏感数据已加密

\- \[ ] 定期备份数据



\## 📱 设备兼容性测试



\- \[ ] Chrome浏览器

\- \[ ] Firefox浏览器

\- \[ ] Safari浏览器

\- \[ ] Edge浏览器

\- \[ ] 移动端浏览器



\## 🎯 下一步



部署完成后，你可以



1\. 优化性能

&nbsp;  - 添加Redis缓存

&nbsp;  - 启用Gzip压缩

&nbsp;  - 使用CDN



2\. 增强功能

&nbsp;  - 添加用户认证

&nbsp;  - 实现多用户支持

&nbsp;  - 添加更多工具



3\. 监控运维

&nbsp;  - 配置日志系统

&nbsp;  - 设置告警通知

&nbsp;  - 定期备份数据



4\. 扩展部署

&nbsp;  - Docker容器化

&nbsp;  - Kubernetes编排

&nbsp;  - 云平台部署



---



完成以上清单，你就拥有了一个完整的Web版智能Agent系统！ 🎉



需要帮助？查看

\- \[WEB\_README.md](WEB\_README.md) - 快速开始

\- \[DEPLOYMENT.md](DEPLOYMENT.md) - 详细部署

\- \[在线文档](httplocalhost8000docs) - API参考

