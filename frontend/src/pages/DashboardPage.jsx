import { useState, useEffect } from "react";
import { useAgent } from "../contexts/AgentContext";
import { useNavigate } from "react-router-dom";
import "../styles/DashboardPage.css";

function DashboardPage() {
  const { systemStats, fetchSystemStats } = useAgent();
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    await fetchSystemStats();
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>加载中...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>📊 系统仪表板</h1>
        <button className="refresh-btn" onClick={loadData}>
          🔄 刷新
        </button>
      </div>

      {/* 快速操作 */}
      <div className="quick-actions">
        <button className="action-card" onClick={() => navigate("/chat")}>
          <div className="action-icon">💬</div>
          <div className="action-title">开始对话</div>
          <div className="action-desc">与AI助手交流</div>
        </button>

        <button
          className="action-card"
          onClick={() => navigate("/multi-agent")}
        >
          <div className="action-icon">👥</div>
          <div className="action-title">多Agent协作</div>
          <div className="action-desc">处理复杂任务</div>
        </button>

        <button className="action-card" onClick={() => navigate("/knowledge")}>
          <div className="action-icon">📚</div>
          <div className="action-title">知识库</div>
          <div className="action-desc">管理知识文档</div>
        </button>

        <button className="action-card" onClick={() => navigate("/memory")}>
          <div className="action-icon">🧠</div>
          <div className="action-title">记忆</div>
          <div className="action-desc">查看对话历史</div>
        </button>
      </div>

      {/* 系统概览 */}
      <div className="overview-section">
        <h2>系统概览</h2>

        <div className="overview-grid">
          {/* 记忆统计 */}
          <div className="overview-card">
            <h3>🧠 记忆系统</h3>
            {systemStats?.memory && (
              <div className="stats-list">
                <div className="stat-row">
                  <span>短期记忆</span>
                  <strong>
                    {systemStats.memory.stats.short_term_count} 条
                  </strong>
                </div>
                <div className="stat-row">
                  <span>长期记忆</span>
                  <strong>{systemStats.memory.stats.long_term_count} 条</strong>
                </div>
                <div className="stat-row">
                  <span>对话轮次</span>
                  <strong>
                    {systemStats.memory.stats.total_conversations} 轮
                  </strong>
                </div>
                <div className="stat-row">
                  <span>用户画像</span>
                  <strong>
                    {systemStats.memory.stats.user_profile_count} 项
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* 知识库统计 */}
          <div className="overview-card">
            <h3>📚 知识库</h3>
            {systemStats?.knowledge && (
              <div className="stats-list">
                <div className="stat-row">
                  <span>文档总数</span>
                  <strong>
                    {systemStats.knowledge.stats.total_documents} 篇
                  </strong>
                </div>
                <div className="stat-row">
                  <span>分类数量</span>
                  <strong>
                    {systemStats.knowledge.stats.total_categories} 个
                  </strong>
                </div>
                <div className="stat-row">
                  <span>知识实体</span>
                  <strong>
                    {systemStats.knowledge.stats.total_entities} 个
                  </strong>
                </div>
                <div className="stat-row">
                  <span>关系网络</span>
                  <strong>
                    {systemStats.knowledge.stats.total_relationships} 条
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* 多Agent统计 */}
          <div className="overview-card">
            <h3>👥 多Agent系统</h3>
            {systemStats?.multiAgent && (
              <div className="stats-list">
                <div className="stat-row">
                  <span>已完成任务</span>
                  <strong>
                    {systemStats.multiAgent.status.total_tasks} 个
                  </strong>
                </div>
                <div className="stat-row">
                  <span>消息队列</span>
                  <strong>
                    {systemStats.multiAgent.status.message_queue_size} 条
                  </strong>
                </div>
                <div className="stat-row">
                  <span>活跃Agent</span>
                  <strong>
                    {Object.keys(systemStats.multiAgent.status.agents).length}{" "}
                    个
                  </strong>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 最近活动 */}
      <div className="activity-section">
        <h2>最近活动</h2>

        <div className="activity-grid">
          {/* 最近文档 */}
          {systemStats?.knowledge?.recent_documents && (
            <div className="activity-card">
              <h3>📝 最近添加的知识</h3>
              <div className="activity-list">
                {systemStats.knowledge.recent_documents.map((doc) => (
                  <div key={doc.id} className="activity-item">
                    <div className="activity-icon">📄</div>
                    <div className="activity-content">
                      <div className="activity-title">{doc.title}</div>
                      <div className="activity-meta">
                        {doc.category} ·{" "}
                        {new Date(doc.created_at).toLocaleDateString("zh-CN")}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 热门标签 */}
          {systemStats?.knowledge?.popular_tags && (
            <div className="activity-card">
              <h3>🏷️ 热门标签</h3>
              <div className="tags-cloud">
                {systemStats.knowledge.popular_tags.map(([tag, count]) => (
                  <span key={tag} className="tag-item">
                    {tag} ({count})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 重要记忆 */}
          {systemStats?.memory?.long_term_memory &&
            systemStats.memory.long_term_memory.length > 0 && (
              <div className="activity-card">
                <h3>💡 重要记忆</h3>
                <div className="activity-list">
                  {systemStats.memory.long_term_memory
                    .slice(0, 5)
                    .map((mem, index) => (
                      <div key={index} className="activity-item">
                        <div className="activity-icon">⭐</div>
                        <div className="activity-content">
                          <div className="activity-title">{mem.summary}</div>
                          <div className="activity-meta">
                            重要性: {mem.importance}/10
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
        </div>
      </div>

      {/* 系统提示 */}
      <div className="tips-section">
        <h3>💡 使用提示</h3>
        <div className="tips-grid">
          <div className="tip-card">
            <div className="tip-icon">🤖</div>
            <div className="tip-content">
              <strong>单Agent模式</strong>
              <p>适合日常对话和简单任务，响应快速</p>
            </div>
          </div>

          <div className="tip-card">
            <div className="tip-icon">👥</div>
            <div className="tip-content">
              <strong>多Agent协作</strong>
              <p>处理复杂任务，多个专业Agent分工合作</p>
            </div>
          </div>

          <div className="tip-card">
            <div className="tip-icon">📚</div>
            <div className="tip-content">
              <strong>知识库管理</strong>
              <p>构建个人知识库，支持全文检索和知识图谱</p>
            </div>
          </div>

          <div className="tip-card">
            <div className="tip-icon">🧠</div>
            <div className="tip-content">
              <strong>智能记忆</strong>
              <p>系统自动记住重要信息，提供个性化服务</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
