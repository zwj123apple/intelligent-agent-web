import { useState, useEffect } from "react";
import { useAgent } from "../contexts/AgentContext";
import "../styles/MultiAgentPage.css";

function MultiAgentPage() {
  const { multiAgentAPI, sendMessage, loading } = useAgent();
  const [agents, setAgents] = useState([]);
  const [status, setStatus] = useState(null);
  const [taskInput, setTaskInput] = useState("");
  const [executionHistory, setExecutionHistory] = useState([]);

  useEffect(() => {
    loadData();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!taskInput.trim() || loading) return;

    const task = taskInput.trim();
    setTaskInput("");

    try {
      await sendMessage(task);
      await loadData(); // 刷新状态
    } catch (error) {
      console.error("Error:", error);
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
          <h1>👥 多Agent协作系统</h1>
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
            disabled={loading}
            className="task-input"
          />

          <button
            type="submit"
            disabled={loading || !taskInput.trim()}
            className="submit-btn"
          >
            {loading ? "⏳ 执行中..." : "🚀 开始协作"}
          </button>
        </form>

        <div className="task-tip">
          <span className="tip-icon">💡</span>
          <span>
            提示: 多Agent模式适合复杂任务，如研究报告、数据分析、代码开发等
          </span>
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
                  <div className="history-request">{item.request}</div>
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
