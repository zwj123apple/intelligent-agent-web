import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import { AgentProvider } from "./contexts/AgentContext";
import ChatPage from "./pages/ChatPage";
import KnowledgePage from "./pages/KnowledgePage";
import MemoryPage from "./pages/MemoryPage";
import MultiAgentPage from "./pages/MultiAgentPage";
import DashboardPage from "./pages/DashboardPage";
import "./App.css";

function App() {
  return (
    <AgentProvider>
      <Router>
        <div className="app">
          {/* 侧边栏导航 */}
          <aside className="sidebar">
            <div className="logo">
              <h2>🤖 Agent系统</h2>
              <p className="version">v2.0</p>
            </div>

            <nav className="nav-menu">
              <Link to="/" className="nav-item">
                <span className="icon">📊</span>
                <span>仪表板</span>
              </Link>

              <Link to="/chat" className="nav-item">
                <span className="icon">💬</span>
                <span>对话</span>
              </Link>

              <Link to="/multi-agent" className="nav-item">
                <span className="icon">👥</span>
                <span>多Agent</span>
              </Link>

              <Link to="/knowledge" className="nav-item">
                <span className="icon">📚</span>
                <span>知识库</span>
              </Link>

              <Link to="/memory" className="nav-item">
                <span className="icon">🧠</span>
                <span>记忆</span>
              </Link>
            </nav>

            <div className="sidebar-footer">
              <div className="status-indicator">
                <span className="status-dot"></span>
                <span>系统运行中</span>
              </div>
            </div>
          </aside>

          {/* 主内容区 */}
          <main className="main-content">
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/multi-agent" element={<MultiAgentPage />} />
              <Route path="/knowledge" element={<KnowledgePage />} />
              <Route path="/memory" element={<MemoryPage />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AgentProvider>
  );
}

export default App;
