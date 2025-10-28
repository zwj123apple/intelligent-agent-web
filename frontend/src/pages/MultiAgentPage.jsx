import { useState, useEffect, useRef } from "react";
import { useAgent } from "../contexts/AgentContext";
import "../styles/MultiAgentPage.css";

function MultiAgentPage() {
  const { multiAgentAPI } = useAgent();
  const [agents, setAgents] = useState([]);
  const [status, setStatus] = useState(null);
  const [taskInput, setTaskInput] = useState("");
  const [executionHistory, setExecutionHistory] = useState([]);
  // 【新增状态】: 用于管理异步任务
  const [isPolling, setIsPolling] = useState(false);
  const [currentTaskId, setCurrentTaskId] = useState(null);
  const [currentTaskStatus, setCurrentTaskStatus] = useState(null); // PENDING, RUNNING, COMPLETED, FAILED
  // 用于存储 setInterval ID，方便清除
  const pollingIntervalRef = useRef(null);

  useEffect(() => {
    loadData();
    // 【新增】: 组件卸载时清除定时器，防止内存泄漏
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  const loadData = async () => {
    try {
      const [agentsData, statusData] = await Promise.all([
        multiAgentAPI.getAgents(),
        multiAgentAPI.getStatus(),
      ]);

      setAgents(agentsData.agents || []);
      setStatus(statusData.status || {});
      setExecutionHistory(statusData.execution_history || []);
    } catch (error) {
      console.error("Error loading multi-agent data:", error);
    }
  };

  const checkTaskStatus = async (taskId) => {
    try {
      const statusData = await multiAgentAPI.getTaskStatus(taskId);
      setCurrentTaskStatus(statusData.status);

      if (statusData.status === "COMPLETED" || statusData.status === "FAILED") {
        // 任务结束，停止轮询
        clearInterval(pollingIntervalRef.current);
        setIsPolling(false);
        setCurrentTaskId(null);

        // 刷新页面的数据 (例如执行历史)
        await loadData();

        if (statusData.status === "FAILED") {
          console.error("Task failed:", statusData.result);
          alert(`任务失败: ${statusData.result.substring(0, 100)}...`); // 给出提示
        }
        // 如果成功，用户可以在执行历史中看到结果
      } else if (statusData.status === "RUNNING") {
        // 【新增逻辑】
        // 任务正在运行，刷新 Agent 团队状态，但不更新历史记录，避免闪烁
        // 我们可以创建一个轻量级的刷新函数
        await refreshAgentStats();
      }
    } catch (error) {
      console.error("Error polling task status:", error);
      clearInterval(pollingIntervalRef.current); // 出错时也停止轮询
      setIsPolling(false);
    }
  };

  // 【新增函数】：仅刷新 Agent 列表和系统状态
  const refreshAgentStats = async () => {
    try {
      const [agentsData, statusData] = await Promise.all([
        multiAgentAPI.getAgents(), // 获取 Agent 列表和统计
        multiAgentAPI.getStatus(), // 获取系统状态
      ]);
      setAgents(agentsData.agents || []);
      setStatus(statusData.status || {}); // 注意：这里不设置 executionHistory，因为它可能在任务完成前是未完成的状态
    } catch (error) {
      console.error("Error refreshing agent stats:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // 【修改】: 检查 isPolling
    if (!taskInput.trim() || isPolling) return;

    const task = taskInput.trim();
    setTaskInput("");

    // 启动 Loading 状态
    setIsPolling(true);
    setCurrentTaskStatus("PENDING");

    try {
      // 1. 调用启动任务 API (原 sendMessage 的功能)
      const { task_id } = await multiAgentAPI.startTask(task);

      if (!task_id) throw new Error("API did not return a task_id");

      setCurrentTaskId(task_id);

      // 2. 启动定时轮询
      // 立即检查一次状态
      await checkTaskStatus(task_id);

      // 设置定时器，每 3 秒检查一次
      pollingIntervalRef.current = setInterval(() => {
        checkTaskStatus(task_id);
      }, 3000);
    } catch (error) {
      console.error("Error starting multi-agent task:", error);
      // 任务启动失败，停止 loading
      setIsPolling(false);
      setCurrentTaskStatus(null);
      alert(`任务启动失败: ${error.message}`);
    }
  };

  // 【新增函数】: 根据状态显示按钮文本
  const getButtonText = () => {
    if (!isPolling) return "🚀 开始协作";
    switch (currentTaskStatus) {
      case "PENDING":
        return "⏳ 任务排队中...";
      case "RUNNING":
        return "🧠 正在执行...";
      case "COMPLETED": // 理论上不会出现，但为了保险
        return "✅ 已完成";
      case "FAILED":
        return "❌ 任务失败";
      default:
        return "⏳ 等待响应...";
    }
  };

  const handleClearAll = async () => {
    try {
      // 确认是否停止了轮询，如果还在轮询，先停止
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        setIsPolling(false);
        setCurrentTaskId(null);
      }

      await multiAgentAPI.clearAllTasks(); // 调用后端清空 API

      // 成功清空后，重新加载数据，看到清空后的状态 (0 历史, 0 统计)
      await loadData();
      alert("🚀 多Agent 系统已重置，所有任务和历史记录已清空!");
    } catch (error) {
      console.error("清空失败:", error);
      console.error(`清空失败: ${error.message}`);
    }
  };

  const agentRoleInfo = {
    coordinator: {
      icon: "🎯",
      name: "协调者",
      description: "任务规划和结果整合",
      color: "#3b82f6",
    },
    researcher: {
      icon: "🔍",
      name: "研究员",
      description: "信息搜集和调研",
      color: "#10b981",
    },
    analyst: {
      icon: "📊",
      name: "分析师",
      description: "数据分析和洞察",
      color: "#f59e0b",
    },
    writer: {
      icon: "✍️",
      name: "写作者",
      description: "内容创作和总结",
      color: "#8b5cf6",
    },
    coder: {
      icon: "💻",
      name: "程序员",
      description: "代码编写和实现",
      color: "#ef4444",
    },
    critic: {
      icon: "🔍",
      name: "评审者",
      description: "质量检查和改进",
      color: "#6366f1",
    },
  };

  const exampleTasks = [
    "研究AI大模型发展趋势并撰写报告",
    "分析用户增长数据，提出优化建议",
    "设计一个Python数据处理脚本",
    "构建机器学习学习路径知识库",
  ];

  return (
    <div className="multi-agent-page">
      {/* 头部 */}
      <div className="page-header">
        <div className="header-left">
          <h1>
            👥 多Agent协作系统
            <button onClick={handleClearAll} className="clear-all-btn">
              清空所有任务及历史
            </button>
          </h1>
          <p className="subtitle">6个专业Agent分工协作</p>
        </div>

        <button className="refresh-btn" onClick={loadData}>
          🔄 刷新状态
        </button>
      </div>

      {/* 系统状态 */}
      {status && (
        <div className="system-status">
          <div className="status-card">
            <div className="status-label">已完成任务</div>
            <div className="status-value">{status.total_tasks || 0}</div>
          </div>
          <div className="status-card">
            <div className="status-label">消息队列</div>
            <div className="status-value">{status.message_queue_size || 0}</div>
          </div>
          <div className="status-card">
            <div className="status-label">活跃Agent</div>
            <div className="status-value">{agents.length}</div>
          </div>
        </div>
      )}

      {/* Agent网格 */}
      <div className="agents-section">
        <h2>🤖 Agent团队</h2>

        <div className="agents-grid">
          {agents.map((agent) => {
            const info = agentRoleInfo[agent.role] || {};
            return (
              <div
                key={agent.name}
                className="agent-card"
                style={{ borderLeftColor: info.color }}
              >
                <div className="agent-header">
                  <div className="agent-icon">{info.icon}</div>
                  <div className="agent-info">
                    <div className="agent-name">{info.name || agent.name}</div>
                    <div className="agent-role">{agent.role}</div>
                  </div>
                </div>

                <div className="agent-description">{info.description}</div>

                <div className="agent-stats">
                  <div className="stat-item">
                    <span className="stat-label">已处理</span>
                    <span className="stat-value">
                      {agent.messages_processed}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">已完成</span>
                    <span className="stat-value">{agent.tasks_completed}</span>
                  </div>
                </div>

                {agent.available_tools && agent.available_tools.length > 0 && (
                  <div className="agent-tools">
                    <div className="tools-label">可用工具:</div>
                    <div className="tools-list">
                      {agent.available_tools.slice(0, 3).map((tool) => (
                        <span key={tool} className="tool-badge">
                          {tool}
                        </span>
                      ))}
                      {agent.available_tools.length > 3 && (
                        <span className="tool-badge">
                          +{agent.available_tools.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 任务输入 */}
      <div className="task-section">
        <h2>🎯 执行复杂任务</h2>

        <div className="task-examples">
          <span className="examples-label">示例任务:</span>
          {exampleTasks.map((task, index) => (
            <button
              key={index}
              className="example-btn"
              onClick={() => setTaskInput(task)}
            >
              {task}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="task-form">
          <textarea
            value={taskInput}
            onChange={(e) => setTaskInput(e.target.value)}
            placeholder="描述你的复杂任务，多个Agent会协作完成..."
            rows="4"
            // 【修改】: 轮询时禁用输入
            disabled={isPolling}
            className="task-input"
          />

          <button
            type="submit"
            // 【修改】: 轮询时禁用按钮
            disabled={isPolling || !taskInput.trim()}
            className="submit-btn"
          >
            {/* 【修改】: 调用新的按钮文本函数 */}
            {getButtonText()}
          </button>
        </form>

        <div className="task-tip">
          <span className="tip-icon">💡</span>
          <span>
            提示: 多Agent模式适合复杂任务，如研究报告、数据分析、代码开发等
          </span>
          {/* 【新增】: 任务状态提示 */}
          {isPolling && currentTaskStatus && (
            <span style={{ marginLeft: "20px", fontWeight: "bold" }}>
              当前状态: {getButtonText().replace(/^[^\s]+/, "")}
              {currentTaskId && ` (ID: ${currentTaskId.substring(0, 4)}...)`}
            </span>
          )}
        </div>
      </div>

      {/* 执行历史 */}
      {executionHistory.length > 0 && (
        <div className="history-section">
          <h2>📜 执行历史</h2>

          <div className="history-list">
            {executionHistory.map((item, index) => (
              <div key={index} className="history-item">
                <div className="history-icon">📋</div>
                <div className="history-content">
                  <div className="history-request">
                    {item.request}
                    {item.final_result && (
                      <div
                        style={{
                          marginTop: "5px",
                          fontSize: "0.85em",
                          color: "#666",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        **最终报告：** {item.final_result}
                      </div>
                    )}
                  </div>
                  <div className="history-time">
                    {new Date(item.timestamp).toLocaleString("zh-CN")}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 协作流程说明 */}
      <div className="workflow-section">
        <h2>🔄 协作流程</h2>

        <div className="workflow-diagram">
          <div className="workflow-step">
            <div className="step-number">1</div>
            <div className="step-content">
              <div className="step-title">任务接收</div>
              <div className="step-desc">协调者接收并分析任务</div>
            </div>
          </div>

          <div className="workflow-arrow">→</div>

          <div className="workflow-step">
            <div className="step-number">2</div>
            <div className="step-content">
              <div className="step-title">任务分配</div>
              <div className="step-desc">分解为子任务并分配Agent</div>
            </div>
          </div>

          <div className="workflow-arrow">→</div>

          <div className="workflow-step">
            <div className="step-number">3</div>
            <div className="step-content">
              <div className="step-title">并行执行</div>
              <div className="step-desc">各Agent执行各自任务</div>
            </div>
          </div>

          <div className="workflow-arrow">→</div>

          <div className="workflow-step">
            <div className="step-number">4</div>
            <div className="step-content">
              <div className="step-title">质量检查</div>
              <div className="step-desc">评审者检查结果质量</div>
            </div>
          </div>

          <div className="workflow-arrow">→</div>

          <div className="workflow-step">
            <div className="step-number">5</div>
            <div className="step-content">
              <div className="step-title">结果整合</div>
              <div className="step-desc">协调者整合最终结果</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MultiAgentPage;
