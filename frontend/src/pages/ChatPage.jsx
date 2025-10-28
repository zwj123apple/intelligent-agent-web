import { useState, useRef, useEffect } from "react";
import { useAgent } from "../contexts/AgentContext";
import "../styles/ChatPage.css";

function ChatPage() {
  const { mode, setMode, chatHistory, loading, sendMessage, clearHistory } =
    useAgent();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const message = input.trim();
    setInput("");

    try {
      await sendMessage(message);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="chat-page">
      {/* 顶部栏 */}
      <div className="chat-header">
        <div className="header-left">
          <h1>💬 智能对话</h1>
          <span className="subtitle">
            当前模式：{mode === "single" ? "单Agent" : "多Agent协作"}
          </span>
        </div>

        <div className="header-right">
          {/* 模式切换 */}
          <div className="mode-switch">
            <button
              className={`mode-btn ${mode === "single" ? "active" : ""}`}
              onClick={() => setMode("single")}
            >
              🤖 单Agent
            </button>
            <button
              className={`mode-btn ${mode === "multi" ? "active" : ""}`}
              onClick={() => setMode("multi")}
            >
              👥 多Agent
            </button>
          </div>

          <button className="clear-btn" onClick={clearHistory}>
            🗑️ 清空历史
          </button>
        </div>
      </div>

      {/* 消息区域 */}
      <div className="chat-messages">
        {chatHistory.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💭</div>
            <h3>开始对话</h3>
            <p>
              {mode === "single"
                ? "单Agent模式适合日常对话和简单任务"
                : "多Agent模式适合复杂任务和深度分析"}
            </p>

            <div className="example-prompts">
              <p>试试这些:</p>
              {mode === "single" ? (
                <>
                  <button onClick={() => setInput("现在几点了？")}>
                    ⏰ 现在几点了？
                  </button>
                  <button onClick={() => setInput("北京今天天气怎么样？")}>
                    🌤️ 查询天气
                  </button>
                  <button onClick={() => setInput("帮我计算 123 * 456")}>
                    🔢 数学计算
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setInput("研究AI大模型并撰写报告")}>
                    📊 研究报告
                  </button>
                  <button onClick={() => setInput("分析用户增长趋势")}>
                    📈 数据分析
                  </button>
                  <button onClick={() => setInput("构建Python学习知识库")}>
                    📚 知识管理
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {chatHistory.map((msg, index) => (
              <div key={index} className={`message ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === "user"
                    ? "👤"
                    : msg.mode === "multi"
                    ? "👥"
                    : "🤖"}
                </div>

                <div className="message-content">
                  <div className="message-header">
                    <span className="message-role">
                      {msg.role === "user"
                        ? "你"
                        : msg.mode === "multi"
                        ? "多Agent团队"
                        : "Agent助手"}
                    </span>
                    <span className="message-time">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>

                  <div className="message-text">{msg.content}</div>

                  {msg.mode && (
                    <div className="message-footer">
                      <span className="badge">
                        {msg.mode === "single" ? "单Agent" : "多Agent"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="message assistant">
                <div className="message-avatar">
                  {mode === "multi" ? "👥" : "🤖"}
                </div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* 输入区域 */}
      <div className="chat-input-area">
        <form onSubmit={handleSubmit} className="chat-input-form">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={loading ? "正在处理中..." : "输入消息..."}
            disabled={loading}
            className="chat-input"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="send-btn"
          >
            {loading ? "⏳" : "发送 ➤"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ChatPage;
