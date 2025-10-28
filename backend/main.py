""" FastAPI后端 - 智能Agent系统API """
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from contextlib import asynccontextmanager
import asyncio
import json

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
    """对话接口（单次请求 — 非流式）"""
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

        elif request.mode == "multi":
            if multi_agent_system is None:
                raise HTTPException(status_code=500, detail="multi_agent_system 未初始化")

            loop = asyncio.get_running_loop()
            result = await loop.run_in_executor(None, multi_agent_system.execute_task, request.message, False)
            resp_text = result if isinstance(result, str) else json.dumps(result, ensure_ascii=False)

            return ChatResponse(
                response=resp_text,
                mode="multi",
                timestamp=datetime.now(timezone.utc).isoformat()
            )

        else:
            raise HTTPException(status_code=400, detail="Invalid mode, must be 'single' or 'multi'")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket):
    """WebSocket 流式对话"""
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
                    await websocket.send_json({"type": "chunk", "content": response[i:i+100]})
                    await asyncio.sleep(0.02)
            elif mode == "multi" and multi_agent_system:
                loop = asyncio.get_running_loop()
                result = await loop.run_in_executor(None, multi_agent_system.execute_task, message, False)
                result_text = result if isinstance(result, str) else json.dumps(result, ensure_ascii=False)
                await websocket.send_json({"type": "chunk", "content": result_text})
            else:
                await websocket.send_json({"type": "error", "message": "Agent 未初始化"})

            await websocket.send_json({"type": "end", "timestamp": datetime.now(timezone.utc).isoformat()})
    except WebSocketDisconnect:
        print("WebSocket 连接断开")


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
            "execution_history": [
                {
                    "request": h["request"][:100],
                    "timestamp": h["timestamp"]
                }
                for h in multi_agent_system.execution_history[-5:]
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
