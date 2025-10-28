import { useState, useEffect } from "react";
import { useAgent } from "../contexts/AgentContext";
import "../styles/KnowledgePage.css";

function KnowledgePage() {
  const { knowledgeAPI } = useAgent();
  const [stats, setStats] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  // 新增知识表单
  const [newKnowledge, setNewKnowledge] = useState({
    title: "",
    content: "",
    category: "未分类",
    tags: "",
  });

  useEffect(() => {
    loadStats();
    loadCategories();
  }, []);

  const loadStats = async () => {
    try {
      const data = await knowledgeAPI.getStats();
      setStats(data);
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await knowledgeAPI.getCategories();
      setCategories(data.categories);
    } catch (error) {
      console.error("Error loading categories:", error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      const data = await knowledgeAPI.search(searchQuery, selectedCategory, 20);
      setSearchResults(data.results);
    } catch (error) {
      console.error("Error searching:", error);
    }
  };

  const handleViewDocument = async (docId) => {
    try {
      const data = await knowledgeAPI.getDocument(docId);
      setSelectedDoc(data);
    } catch (error) {
      console.error("Error loading document:", error);
    }
  };

  const handleAddKnowledge = async (e) => {
    e.preventDefault();

    try {
      const tags = newKnowledge.tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t);

      await knowledgeAPI.add({
        title: newKnowledge.title,
        content: newKnowledge.content,
        category: newKnowledge.category,
        tags,
      });

      // 重置表单
      setNewKnowledge({
        title: "",
        content: "",
        category: "未分类",
        tags: "",
      });

      setShowAddModal(false);
      loadStats();
      loadCategories();

      alert("知识添加成功！");
    } catch (error) {
      console.error("Error adding knowledge:", error);
      alert("添加失败：" + error.message);
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!confirm("确定要删除这篇文档吗？")) return;

    try {
      await knowledgeAPI.deleteDocument(docId);
      setSelectedDoc(null);
      setSearchResults((prev) => prev.filter((doc) => doc.id !== docId));
      loadStats();
      alert("删除成功！");
    } catch (error) {
      console.error("Error deleting document:", error);
      alert("删除失败：" + error.message);
    }
  };

  return (
    <div className="knowledge-page">
      {/* 头部 */}
      <div className="page-header">
        <div className="header-left">
          <h1>📚 知识库</h1>
          <p className="subtitle">管理你的个人知识库</p>
        </div>

        <button className="add-btn" onClick={() => setShowAddModal(true)}>
          ➕ 添加知识
        </button>
      </div>

      {/* 统计卡片 */}
      {stats && (
        <div className="stats-cards">
          <div className="stat-card">
            <div className="stat-icon">📄</div>
            <div className="stat-info">
              <div className="stat-value">{stats.stats.total_documents}</div>
              <div className="stat-label">文档总数</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📁</div>
            <div className="stat-info">
              <div className="stat-value">{stats.stats.total_categories}</div>
              <div className="stat-label">分类数量</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🧠</div>
            <div className="stat-info">
              <div className="stat-value">{stats.stats.total_entities}</div>
              <div className="stat-label">知识实体</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🔗</div>
            <div className="stat-info">
              <div className="stat-value">
                {stats.stats.total_relationships}
              </div>
              <div className="stat-label">关系数量</div>
            </div>
          </div>
        </div>
      )}

      <div className="knowledge-content">
        {/* 左侧：搜索和列表 */}
        <div className="knowledge-sidebar">
          {/* 搜索框 */}
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索知识..."
              className="search-input"
            />
            <button type="submit" className="search-btn">
              🔍
            </button>
          </form>

          {/* 分类过滤 */}
          <div className="category-filter">
            <div className="filter-title">分类筛选</div>
            <button
              className={`category-item ${!selectedCategory ? "active" : ""}`}
              onClick={() => setSelectedCategory(null)}
            >
              全部
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                className={`category-item ${
                  selectedCategory === cat.name ? "active" : ""
                }`}
                onClick={() => setSelectedCategory(cat.name)}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>

          {/* 搜索结果 */}
          <div className="results-list">
            {searchResults.length > 0 ? (
              searchResults.map((doc) => (
                <div
                  key={doc.id}
                  className={`result-item ${
                    selectedDoc?.id === doc.id ? "active" : ""
                  }`}
                  onClick={() => handleViewDocument(doc.id)}
                >
                  <div className="result-title">{doc.title}</div>
                  <div className="result-meta">
                    <span className="category-badge">{doc.category}</span>
                    {doc.tags.length > 0 && (
                      <span className="tags">
                        {doc.tags.slice(0, 2).join(", ")}
                      </span>
                    )}
                  </div>
                  <div className="result-preview">{doc.content}</div>
                </div>
              ))
            ) : stats?.recent_documents ? (
              <>
                <div className="results-header">最近添加</div>
                {stats.recent_documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="result-item"
                    onClick={() => handleViewDocument(doc.id)}
                  >
                    <div className="result-title">{doc.title}</div>
                    <div className="result-meta">
                      <span className="category-badge">{doc.category}</span>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="empty-results">
                <p>暂无文档</p>
                <p className="hint">点击"添加知识"开始构建知识库</p>
              </div>
            )}
          </div>
        </div>

        {/* 右侧：文档详情 */}
        <div className="knowledge-main">
          {selectedDoc ? (
            <div className="document-detail">
              <div className="document-header">
                <h2>{selectedDoc.title}</h2>
                <button
                  className="delete-btn"
                  onClick={() => handleDeleteDocument(selectedDoc.id)}
                >
                  🗑️ 删除
                </button>
              </div>

              <div className="document-meta">
                <span className="meta-item">📁 {selectedDoc.category}</span>
                <span className="meta-item">
                  🕐 {new Date(selectedDoc.created_at).toLocaleString("zh-CN")}
                </span>
                <span className="meta-item">🆔 {selectedDoc.id}</span>
              </div>

              {selectedDoc.tags.length > 0 && (
                <div className="document-tags">
                  {selectedDoc.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="document-content">{selectedDoc.content}</div>
            </div>
          ) : (
            <div className="no-selection">
              <div className="placeholder-icon">📄</div>
              <p>选择一个文档查看详情</p>
              <p className="hint">或使用搜索功能查找知识</p>
            </div>
          )}
        </div>
      </div>

      {/* 添加知识模态框 */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>➕ 添加知识</h3>
              <button
                className="close-btn"
                onClick={() => setShowAddModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddKnowledge} className="knowledge-form">
              <div className="form-group">
                <label>标题</label>
                <input
                  type="text"
                  value={newKnowledge.title}
                  onChange={(e) =>
                    setNewKnowledge({ ...newKnowledge, title: e.target.value })
                  }
                  placeholder="知识标题"
                  required
                />
              </div>

              <div className="form-group">
                <label>分类</label>
                <input
                  type="text"
                  value={newKnowledge.category}
                  onChange={(e) =>
                    setNewKnowledge({
                      ...newKnowledge,
                      category: e.target.value,
                    })
                  }
                  placeholder="例如：学习笔记、工作文档"
                />
              </div>

              <div className="form-group">
                <label>标签</label>
                <input
                  type="text"
                  value={newKnowledge.tags}
                  onChange={(e) =>
                    setNewKnowledge({ ...newKnowledge, tags: e.target.value })
                  }
                  placeholder="用逗号分隔，例如：Python, 编程, 教程"
                />
              </div>

              <div className="form-group">
                <label>内容</label>
                <textarea
                  value={newKnowledge.content}
                  onChange={(e) =>
                    setNewKnowledge({
                      ...newKnowledge,
                      content: e.target.value,
                    })
                  }
                  placeholder="知识内容..."
                  rows="10"
                  required
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowAddModal(false)}
                >
                  取消
                </button>
                <button type="submit" className="submit-btn">
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default KnowledgePage;
