""" FastAPI后端 - 智能Agent系统API """
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect,status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from contextlib import asynccontextmanager
import asyncio
import json
import uuid       # 1. 新增导入
import threading  # 2. 新增导入

# 导入核心模块（请确保这些模块存在并导出预期类）
from agent import QwenAgent
from multi_agent import MultiAgentSystem
from knowledge_base import KnowledgeBase
# from memory import Memory  # 未使用时建议注释掉，避免 Unused import 提示


# ============== 生命周期管理 ==============
@asynccontextmanager
async def lifespan(_app: FastAPI):
    """启动与关闭生命周期事件"""
    global single_agent, multi_agent_system, kb
    try:
        single_agent = QwenAgent()
        multi_agent_system = MultiAgentSystem()
        kb = KnowledgeBase()
        print("✅ 系统初始化完成")
    except Exception as e:
        print(f"❌ 初始化失败: {e}")
        single_agent = None
        multi_agent_system = None
        kb = None

    yield  # 应用运行阶段

    print("🧹 系统资源清理完成")


app = FastAPI(
    title="智能Agent系统API",
    description="支持单Agent、多Agent协作和知识库管理",
    version="2.1",
    lifespan=lifespan,
)


# ============== 中间件配置 ==============
app.add_middleware(  # type: ignore
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============== 全局实例（由 lifespan 初始化） ==============
single_agent: Optional[QwenAgent] = None
multi_agent_system: Optional[MultiAgentSystem] = None
kb: Optional[KnowledgeBase] = None

tasks_db: Dict[str, Dict[str, Any]] = {}


# ============== 数据模型 ==============
class ChatRequest(BaseModel):
    message: str
    mode: str = "single"  # "single" 或 "multi"


class ChatResponse(BaseModel):
    response: str
    mode: str
    timestamp: str
    tool_calls: Optional[List[Dict[str, Any]]] = None


class KnowledgeAddRequest(BaseModel):
    content: str
    title: Optional[str] = None
    category: str = "未分类"
    tags: Optional[List[str]] = None


class KnowledgeSearchRequest(BaseModel):
    query: str
    category: Optional[str] = None
    limit: int = 10


class MessageHistory(BaseModel):
    messages: List[Dict[str, Any]]

# 4. 新增: 多Agent任务请求模型
class MultiAgentTaskRequest(BaseModel):
    request: str

# 5. 新增: 多Agent任务ID响应模型
class MultiAgentTaskID(BaseModel):
    task_id: str

# 6. 新增: 多Agent任务状态响应模型
class MultiAgentTaskStatus(BaseModel):
    status: str  # PENDING, RUNNING, COMPLETED, FAILED
    result: Optional[Any] = None

    # ============== 后台工作者 ==============

# 7. 新增: 后台执行函数
def _run_task_wrapper(task_id: str, user_request: str):
    """
    这是在单独线程中运行的函数，用于执行耗时的多Agent任务
    """
    global multi_agent_system, tasks_db

    if multi_agent_system is None:
        print(f"❌ 任务 {task_id} 失败: MultiAgentSystem 未初始化")
        tasks_db[task_id] = {"status": "FAILED", "result": "MultiAgentSystem 未初始化"}
        return

    print(f"🚀 任务 {task_id} 开始: {user_request}")

    # 立即更新状态为 "RUNNING"
    if task_id in tasks_db:
        tasks_db[task_id]["status"] = "RUNNING"

    try:
        # 执行你现有的、耗时的同步函数
        final_result = multi_agent_system.execute_task(user_request, verbose=True)

        # 任务成功
        if task_id in tasks_db:
            tasks_db[task_id]["status"] = "COMPLETED"
            tasks_db[task_id]["result"] = final_result
            print(f"✅ 任务 {task_id} 完成")

    except Exception as e:
        # 任务失败
        error_msg = str(e)
        print(f"❌ 任务 {task_id} 失败: {error_msg}")
        if task_id in tasks_db:
            tasks_db[task_id]["status"] = "FAILED"
            tasks_db[task_id]["result"] = error_msg

# ============== 基础接口 ==============
@app.get("/")
async def root():
    """根路径"""
    return {
        "name": "智能Agent系统API",
        "version": "2.1",
        "status": "running",
        "endpoints": {
            "docs": "/docs",
            "chat": "/api/chat",
            "multi_agent_start": "/api/multi-agent/start-task",
            "multi_agent_status": "/api/multi-agent/task-status/{task_id}",
            "knowledge": "/api/knowledge",
            "memory": "/api/memory"
        }
    }


@app.get("/api/health")
async def health_check():
    """健康检查"""
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "agents": {
            "single_agent": single_agent is not None,
            "multi_agent": multi_agent_system is not None,
            "knowledge_base": kb is not None
        }
    }


# ============== 对话接口 ==============
@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    对话接口（单次请求 — 非流式）
    8. 修改: 移除 "multi" 模式支持，强制走异步API
    """
    try:
        if request.mode == "single":
            if single_agent is None:
                raise HTTPException(status_code=500, detail="single_agent 未初始化")

            loop = asyncio.get_running_loop()
            response = await loop.run_in_executor(None, single_agent.chat, request.message)

            return ChatResponse(
                response=response,
                mode="single",
                timestamp=datetime.now(timezone.utc).isoformat()
            )
        else:
            # 强制 multi 模式使用新的异步端点
            raise HTTPException(
                status_code=400,
                detail="Invalid mode. 'multi' mode must use the '/api/multi-agent/start-task' endpoint."
            )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket):
    """
    WebSocket 流式对话
    9. 修改: 同样移除 "multi" 模式支持
    """
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            payload = json.loads(data) if data.startswith("{") else {"message": data, "mode": "single"}
            message, mode = payload.get("message", ""), payload.get("mode", "single")

            await websocket.send_json({"type": "start", "timestamp": datetime.now(timezone.utc).isoformat()})

            if mode == "single" and single_agent:
                loop = asyncio.get_running_loop()
                response = await loop.run_in_executor(None, single_agent.chat, message)

                # 模拟流式分片发送
                for i in range(0, len(response), 100):
                    await websocket.send_json({"type": "chunk", "content": response[i:i + 100]})
                    await asyncio.sleep(0.02)
            else:
                await websocket.send_json({"type": "error", "message": "Mode not supported or Agent not initialized"})

            await websocket.send_json({"type": "end", "timestamp": datetime.now(timezone.utc).isoformat()})
    except WebSocketDisconnect:
        print("WebSocket 连接断开")


# ... (记忆管理接口 Memory Management ... 不变) ...
# ... (知识库接口 Knowledge Base ... 不变) ...


# ============== 多Agent系统接口 ==============

# ... (get_multi_agent_status 和 get_agents_info 接口不变) ...


# 10. 新增: 启动多Agent任务的API
@app.post("/api/multi-agent/start-task",
          response_model=MultiAgentTaskID,
          status_code=status.HTTP_202_ACCEPTED)
async def start_multi_agent_task(request: MultiAgentTaskRequest):
    """
    API 1: 启动一个耗时的多Agent任务 (立即返回)
    """
    global tasks_db

    # 1. 生成 Task ID
    task_id = str(uuid.uuid4())

    # 2. 初始化任务状态
    tasks_db[task_id] = {
        "status": "PENDING",  # PENDING, RUNNING, COMPLETED, FAILED
        "result": None,
        "start_time": datetime.now(timezone.utc).isoformat()
    }

    # 3. 启动后台线程执行
    thread = threading.Thread(
        target=_run_task_wrapper,
        args=(task_id, request.request)
    )
    thread.start()

    # 4. 立即返回 Task ID
    return MultiAgentTaskID(task_id=task_id)


# 11. 新增: 轮询任务状态的API
@app.get("/api/multi-agent/task-status/{task_id}",
         response_model=MultiAgentTaskStatus)
async def get_multi_agent_task_status(task_id: str):
    """
    API 2: 轮询任务状态
    """
    global tasks_db

    task = tasks_db.get(task_id)

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return MultiAgentTaskStatus(status=task["status"], result=task["result"])


# ============== 记忆管理接口 ==============

@app.get("/api/memory/stats")
async def get_memory_stats():
    """获取记忆统计"""
    try:
        stats = single_agent.memory.get_stats()

        return {
            "stats": stats,
            "user_profile": single_agent.memory.user_profile,
            "long_term_memory": single_agent.memory.long_term_memory[:5]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/memory/history")
async def get_chat_history():
    """获取对话历史"""
    try:
        return {
            "messages": single_agent.memory.short_term_memory
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/memory/clear")
async def clear_memory(memory_type: str = "short"):
    """清空记忆"""
    try:
        if memory_type == "short":
            single_agent.memory.clear_short_term()
        elif memory_type == "all":
            single_agent.memory.clear_all()

        return {"message": f"已清空{memory_type}记忆"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/memory/search")
async def search_memory(keyword: str):
    """搜索记忆"""
    try:
        results = single_agent.memory.search_memory(keyword)
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============== 知识库接口 ==============

@app.get("/api/knowledge/stats")
async def get_kb_stats():
    """获取知识库统计"""
    try:
        stats = kb.get_statistics()
        popular_tags = kb.get_popular_tags(10)
        recent_docs = kb.get_recent_documents(5)

        return {
            "stats": stats,
            "popular_tags": popular_tags,
            "recent_documents": [
                {
                    "id": doc.doc_id,
                    "title": doc.metadata.get('title', '无标题'),
                    "category": doc.metadata.get('category', '未分类'),
                    "created_at": doc.created_at,
                    "tags": doc.tags
                }
                for doc in recent_docs
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/knowledge/add")
async def add_knowledge(request: KnowledgeAddRequest):
    """添加知识"""
    try:
        doc_id = kb.add_document(
            content=request.content,
            title=request.title,
            category=request.category,
            tags=request.tags or []
        )

        return {
            "message": "知识添加成功",
            "doc_id": doc_id
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/knowledge/search")
async def search_knowledge(request: KnowledgeSearchRequest):
    """搜索知识"""
    try:
        results = kb.search(
            query=request.query,
            category=request.category,
            limit=request.limit
        )

        return {
            "results": [
                {
                    "id": doc.doc_id,
                    "title": doc.metadata.get('title', '无标题'),
                    "category": doc.metadata.get('category', '未分类'),
                    "content": doc.content[:200] + "..." if len(doc.content) > 200 else doc.content,
                    "tags": doc.tags,
                    "created_at": doc.created_at
                }
                for doc in results
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/knowledge/document/{doc_id}")
async def get_document(doc_id: str):
    """获取文档详情"""
    try:
        doc = kb.get_document(doc_id)

        if not doc:
            raise HTTPException(status_code=404, detail="文档不存在")

        return {
            "id": doc.doc_id,
            "title": doc.metadata.get('title', '无标题'),
            "category": doc.metadata.get('category', '未分类'),
            "content": doc.content,
            "tags": doc.tags,
            "created_at": doc.created_at,
            "updated_at": doc.updated_at,
            "metadata": doc.metadata
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/knowledge/categories")
async def get_categories():
    """获取所有分类"""
    try:
        stats = kb.get_statistics()

        return {
            "categories": [
                {
                    "name": category,
                    "count": count
                }
                for category, count in stats['categories'].items()
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/knowledge/document/{doc_id}")
async def delete_document(doc_id: str):
    """删除文档"""
    try:
        success = kb.delete_document(doc_id)

        if success:
            return {"message": "文档删除成功"}
        else:
            raise HTTPException(status_code=404, detail="文档不存在")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============== 多Agent系统接口 ==============

@app.get("/api/multi-agent/status")
async def get_multi_agent_status():
    """获取多Agent系统状态"""
    try:
        status = multi_agent_system.get_system_status()

        return {
            "status": status,
            # 💡 关键修改：增加 final_result 字段
            "execution_history": [
                {
                    "request": h["request"][:100],
                    "final_result": h.get("final_result", "任务进行中或结果缺失")[:500], # 返回最终结果摘要
                    "timestamp": h["timestamp"]
                }
                # 倒序显示，最新结果在最上面
                for h in multi_agent_system.execution_history[::-1]
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/multi-agent/agents")
async def get_agents_info():
    """获取所有Agent信息"""
    try:
        agents_info = []

        for name, agent in multi_agent_system.agents.items():
            agents_info.append({
                "name": agent.name,
                "role": agent.role.value,
                "available_tools": agent.available_tools,
                "messages_processed": len(agent.message_history),
                "tasks_completed": len(agent.task_history)
            })

        return {"agents": agents_info}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/multi-agent/clear-all")
async def clear_all_multi_agent_tasks():
    """清空所有任务记录和Agent历史，恢复系统到初始状态"""
    global tasks_db, multi_agent_system

    if multi_agent_system is None:
        raise HTTPException(status_code=500, detail="MultiAgentSystem 未初始化")

    try:
        # 1. 清空当前任务队列/状态
        tasks_db = {}

        # 2. 调用 MultiAgentSystem 的重置方法
        multi_agent_system.reset_system()

        return {"message": "多Agent系统已重置，所有任务和历史记录已清空"}

    except Exception as e:
        print(f"❌ 系统重置失败: {e}")
        raise HTTPException(status_code=500, detail=f"系统重置失败: {str(e)}")

# ============== 工具接口 ==============

@app.get("/api/tools/list")
async def list_tools():
    """列出所有可用工具"""
    from tools import TOOLS_CONFIG

    tools_list = []
    for tool in TOOLS_CONFIG:
        tools_list.append({
            "name": tool["function"]["name"],
            "description": tool["function"]["description"]
        })

    return {"tools": tools_list}

# 在文件底部运行入口
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
