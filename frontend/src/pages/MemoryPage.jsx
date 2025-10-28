import { useState, useEffect } from "react";
import { useAgent } from "../contexts/AgentContext";
import "../styles/MemoryPage.css";

function MemoryPage() {
  const { memoryAPI } = useAgent();
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [activeTab, setActiveTab] = useState("history"); // history, long-term, profile

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, historyData] = await Promise.all([
        memoryAPI.getStats(),
        memoryAPI.getHistory(),
      ]);

      setStats(statsData);
      setHistory(historyData.messages || []);
    } catch (error) {
      console.error("Error loading memory:", error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      const data = await memoryAPI.search(searchQuery);
      setSearchResults(data.results || []);
    } catch (error) {
      console.error("Error searching:", error);
    }
  };

  const handleClear = async (type) => {
    if (!confirm(`确定要清空${type === "short" ? "短期" : "所有"}记忆吗？`))
      return;

    try {
      await memoryAPI.clear(type);
      await loadData();
      alert("记忆已清空");
    } catch (error) {
      console.error("Error clearing memory:", error);
      alert("清空失败");
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleString("zh-CN");
  };

  return (
    <div className="memory-page">
      {/* 头部 */}
      <div className="page-header">
        <div className="header-left">
          <h1>🧠 记忆管理</h1>
          <p className="subtitle">查看和管理对话记忆</p>
        </div>

        <div className="header-actions">
          <button
            className="clear-btn danger"
            onClick={() => handleClear("short")}
          >
            🗑️ 清空短期记忆
          </button>
        </div>
      </div>

      {/* 统计卡片 */}
      {stats && (
        <div className="stats-cards">
          <div className="stat-card">
            <div className="stat-icon">💬</div>
            <div className="stat-info">
              <div className="stat-value">{stats.stats.short_term_count}</div>
              <div className="stat-label">短期记忆</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">⭐</div>
            <div className="stat-info">
              <div className="stat-value">{stats.stats.long_term_count}</div>
              <div className="stat-label">长期记忆</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🔄</div>
            <div className="stat-info">
              <div className="stat-value">
                {stats.stats.total_conversations}
              </div>
              <div className="stat-label">对话轮次</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">👤</div>
            <div className="stat-info">
              <div className="stat-value">{stats.stats.user_profile_count}</div>
              <div className="stat-label">用户画像</div>
            </div>
          </div>
        </div>
      )}

      {/* 搜索框 */}
      <div className="search-section">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索记忆..."
            className="search-input"
          />
          <button type="submit" className="search-btn">
            🔍 搜索
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="search-results">
            <div className="results-header">
              <span>搜索结果 ({searchResults.length})</span>
              <button onClick={() => setSearchResults([])}>✕</button>
            </div>

            {searchResults.map((result, index) => (
              <div key={index} className="search-result-item">
                <div className="result-type">
                  {result.type === "short_term" ? "💬 对话" : "⭐ 重要记忆"}
                </div>
                <div className="result-content">
                  {result.content || result.summary}
                </div>
                <div className="result-time">
                  {formatTime(result.timestamp)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 标签页 */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          💬 对话历史
        </button>
        <button
          className={`tab ${activeTab === "long-term" ? "active" : ""}`}
          onClick={() => setActiveTab("long-term")}
        >
          ⭐ 重要记忆
        </button>
        <button
          className={`tab ${activeTab === "profile" ? "active" : ""}`}
          onClick={() => setActiveTab("profile")}
        >
          👤 用户画像
        </button>
      </div>

      {/* 内容区域 */}
      <div className="memory-content">
        {activeTab === "history" && (
          <div className="history-list">
            {history.length > 0 ? (
              history.map((msg, index) => (
                <div key={index} className={`memory-item ${msg.role}`}>
                  <div className="memory-avatar">
                    {msg.role === "user" ? "👤" : "🤖"}
                  </div>
                  <div className="memory-body">
                    <div className="memory-header">
                      <span className="memory-role">
                        {msg.role === "user" ? "你" : "Agent"}
                      </span>
                      <span className="memory-time">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                    <div className="memory-text">{msg.content}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <div className="empty-icon">💭</div>
                <p>暂无对话历史</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "long-term" && (
          <div className="long-term-list">
            {stats?.long_term_memory && stats.long_term_memory.length > 0 ? (
              stats.long_term_memory.map((mem, index) => (
                <div key={index} className="long-term-item">
                  <div className="importance-badge">⭐ {mem.importance}/10</div>
                  <div className="long-term-content">
                    <div className="long-term-text">{mem.summary}</div>
                    <div className="long-term-time">
                      {formatTime(mem.timestamp)}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <div className="empty-icon">⭐</div>
                <p>暂无重要记忆</p>
                <p className="hint">系统会自动记录重要信息</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "profile" && (
          <div className="profile-view">
            {stats?.user_profile &&
            Object.keys(stats.user_profile).length > 0 ? (
              <div className="profile-grid">
                {Object.entries(stats.user_profile).map(([key, value]) => (
                  <div key={key} className="profile-item">
                    <div className="profile-label">{key}</div>
                    <div className="profile-value">
                      {typeof value === "object" ? value.value : value}
                    </div>
                    {typeof value === "object" && value.updated_at && (
                      <div className="profile-time">
                        更新于 {formatTime(value.updated_at)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">👤</div>
                <p>暂无用户画像</p>
                <p className="hint">系统会根据对话自动构建用户画像</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default MemoryPage;
