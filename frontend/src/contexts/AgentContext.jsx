import { createContext, useContext, useState, useEffect } from "react";

const AgentContext = createContext();

const API_BASE_URL = "http://localhost:8000";

export const useAgent = () => {
  const context = useContext(AgentContext);
  if (!context) {
    throw new Error("useAgent must be used within AgentProvider");
  }
  return context;
};

export const AgentProvider = ({ children }) => {
  const [mode, setMode] = useState("single"); // 'single' or 'multi'
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [systemStats, setSystemStats] = useState(null);

  // 发送消息
  const sendMessage = async (message) => {
    setLoading(true);

    // 添加用户消息到历史
    const userMessage = {
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    };
    setChatHistory((prev) => [...prev, userMessage]);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          mode,
        }),
      });

      if (!response.ok) {
        throw new Error("API request failed");
      }

      const data = await response.json();

      // 添加助手回复到历史
      const assistantMessage = {
        role: "assistant",
        content: data.response,
        timestamp: data.timestamp,
        mode: data.mode,
      };
      setChatHistory((prev) => [...prev, assistantMessage]);

      return data;
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage = {
        role: "assistant",
        content: "抱歉，发生了错误：" + error.message,
        timestamp: new Date().toISOString(),
        error: true,
      };
      setChatHistory((prev) => [...prev, errorMessage]);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // 清空对话历史
  const clearHistory = () => {
    setChatHistory([]);
  };

  // 获取系统统计
  const fetchSystemStats = async () => {
    try {
      const [memoryRes, kbRes, multiAgentRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/memory/stats`),
        fetch(`${API_BASE_URL}/api/knowledge/stats`),
        fetch(`${API_BASE_URL}/api/multi-agent/status`),
      ]);

      const [memoryData, kbData, multiAgentData] = await Promise.all([
        memoryRes.json(),
        kbRes.json(),
        multiAgentRes.json(),
      ]);

      setSystemStats({
        memory: memoryData,
        knowledge: kbData,
        multiAgent: multiAgentData,
      });

      return { memoryData, kbData, multiAgentData };
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  // 记忆管理
  const memoryAPI = {
    getStats: async () => {
      const response = await fetch(`${API_BASE_URL}/api/memory/stats`);
      return response.json();
    },

    getHistory: async () => {
      const response = await fetch(`${API_BASE_URL}/api/memory/history`);
      return response.json();
    },

    clear: async (type = "short") => {
      const response = await fetch(
        `${API_BASE_URL}/api/memory/clear?memory_type=${type}`,
        {
          method: "POST",
        }
      );
      return response.json();
    },

    search: async (keyword) => {
      const response = await fetch(
        `${API_BASE_URL}/api/memory/search?keyword=${encodeURIComponent(
          keyword
        )}`
      );
      return response.json();
    },
  };

  // 知识库管理
  const knowledgeAPI = {
    getStats: async () => {
      const response = await fetch(`${API_BASE_URL}/api/knowledge/stats`);
      return response.json();
    },

    add: async (data) => {
      const response = await fetch(`${API_BASE_URL}/api/knowledge/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      return response.json();
    },

    search: async (query, category = null, limit = 10) => {
      const response = await fetch(`${API_BASE_URL}/api/knowledge/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query, category, limit }),
      });
      return response.json();
    },

    getDocument: async (docId) => {
      const response = await fetch(
        `${API_BASE_URL}/api/knowledge/document/${docId}`
      );
      return response.json();
    },

    getCategories: async () => {
      const response = await fetch(`${API_BASE_URL}/api/knowledge/categories`);
      return response.json();
    },

    deleteDocument: async (docId) => {
      const response = await fetch(
        `${API_BASE_URL}/api/knowledge/document/${docId}`,
        {
          method: "DELETE",
        }
      );
      return response.json();
    },
  };

  // 多Agent管理
  const multiAgentAPI = {
    getStatus: async () => {
      const response = await fetch(`${API_BASE_URL}/api/multi-agent/status`);
      return response.json();
    },

    getAgents: async () => {
      const response = await fetch(`${API_BASE_URL}/api/multi-agent/agents`);
      return response.json();
    },
  };

  // 初始化时获取统计数据
  useEffect(() => {
    fetchSystemStats();
  }, []);

  const value = {
    mode,
    setMode,
    chatHistory,
    setChatHistory,
    loading,
    systemStats,
    sendMessage,
    clearHistory,
    fetchSystemStats,
    memoryAPI,
    knowledgeAPI,
    multiAgentAPI,
    API_BASE_URL,
  };

  return (
    <AgentContext.Provider value={value}>{children}</AgentContext.Provider>
  );
};
