import React, { useState, useEffect } from "react";

export default function UpdatesPage() {
  const [updates, setUpdates] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newUpdate, setNewUpdate] = useState({
    version: "",
    date: "",
    title: "",
    description: "",
    type: "feature" // feature, fix, improvement, security
  });

  // Загружаем обновления из localStorage при загрузке
  useEffect(() => {
    const savedUpdates = localStorage.getItem('app-updates');
    if (savedUpdates) {
      try {
        setUpdates(JSON.parse(savedUpdates));
      } catch (e) {
        console.error('Ошибка загрузки обновлений:', e);
      }
    } else {
      // Начальные данные
      const initialUpdates = [
        {
          id: 1,
          version: "1.0.0",
          date: "2024-12-19",
          title: "Запуск платформы",
          description: "Первоначальный запуск системы управления остатками и поставками",
          type: "feature",
          timestamp: new Date("2024-12-19").getTime()
        }
      ];
      setUpdates(initialUpdates);
      localStorage.setItem('app-updates', JSON.stringify(initialUpdates));
    }
  }, []);

  // Сохраняем обновления в localStorage
  useEffect(() => {
    if (updates.length > 0) {
      localStorage.setItem('app-updates', JSON.stringify(updates));
    }
  }, [updates]);

  const handleAddUpdate = () => {
    if (!newUpdate.version || !newUpdate.date || !newUpdate.title) {
      alert("Заполните обязательные поля: версия, дата и заголовок");
      return;
    }

    const update = {
      id: Date.now(),
      version: newUpdate.version,
      date: newUpdate.date,
      title: newUpdate.title,
      description: newUpdate.description,
      type: newUpdate.type,
      timestamp: new Date(newUpdate.date).getTime()
    };

    const updatedList = [update, ...updates].sort((a, b) => b.timestamp - a.timestamp);
    setUpdates(updatedList);
    setNewUpdate({ version: "", date: "", title: "", description: "", type: "feature" });
    setIsAdding(false);
  };

  const deleteUpdate = (id) => {
    if (window.confirm("Удалить это обновление?")) {
      setUpdates(updates.filter(update => update.id !== id));
    }
  };

  const getTypeColor = (type) => {
    const colors = {
      feature: "#00f2fe",
      fix: "#ff6b6b", 
      improvement: "#4facfe",
      security: "#a855f7"
    };
    return colors[type] || "#00f2fe";
  };

  const getTypeIcon = (type) => {
    const icons = {
      feature: "🆕",
      fix: "🐛",
      improvement: "⚡",
      security: "🛡️"
    };
    return icons[type] || "📝";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <div
      style={{
        color: "#fff",
        background: "linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)",
        minHeight: "100vh",
        padding: "20px",
        fontFamily: "'Segoe UI', Tahoma, sans-serif",
      }}
    >
      {/* Заголовок */}
      <div style={{ marginBottom: 30 }}>
        <h1 style={{ 
          background: "linear-gradient(45deg, #00f2fe, #4facfe)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          fontWeight: "bold",
          fontSize: "32px",
          marginBottom: "8px"
        }}>
          История обновлений
        </h1>
        <p style={{ color: "#888", fontSize: "16px", margin: 0 }}>
          Следите за последними изменениями и улучшениями платформы
        </p>
      </div>

      {/* Кнопка добавления */}
      <div style={{ marginBottom: 30 }}>
        <button
          onClick={() => setIsAdding(!isAdding)}
          style={{
            padding: "12px 24px",
            borderRadius: "8px",
            border: "none",
            cursor: "pointer",
            background: "rgba(42, 42, 61, 0.6)",
            color: "#00f2fe",
            fontWeight: "bold",
            fontSize: "14px",
            border: "1px solid rgba(0, 242, 254, 0.3)",
            transition: "all 0.2s ease",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(0, 242, 254, 0.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
          }}
        >
          {isAdding ? "✕ Отмена" : "➕ Добавить обновление"}
        </button>
      </div>

      {/* Форма добавления */}
      {isAdding && (
        <div style={{
          background: "rgba(42, 42, 61, 0.4)",
          borderRadius: "12px",
          padding: "20px",
          marginBottom: "30px",
          border: "1px solid rgba(0, 242, 254, 0.2)",
          backdropFilter: "blur(10px)"
        }}>
          <h3 style={{ color: "#00f2fe", marginBottom: "20px" }}>Новое обновление</h3>
          
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "15px" }}>
            <div>
              <label style={{ display: "block", color: "#ccc", marginBottom: "5px", fontSize: "14px" }}>
                Версия *
              </label>
              <input
                type="text"
                placeholder="например: 1.2.3"
                value={newUpdate.version}
                onChange={(e) => setNewUpdate({...newUpdate, version: e.target.value})}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  background: "rgba(26, 26, 46, 0.8)",
                  border: "1px solid rgba(0, 242, 254, 0.3)",
                  borderRadius: "6px",
                  color: "white",
                  fontSize: "14px"
                }}
              />
            </div>
            
            <div>
              <label style={{ display: "block", color: "#ccc", marginBottom: "5px", fontSize: "14px" }}>
                Дата *
              </label>
              <input
                type="date"
                value={newUpdate.date}
                onChange={(e) => setNewUpdate({...newUpdate, date: e.target.value})}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  background: "rgba(26, 26, 46, 0.8)",
                  border: "1px solid rgba(0, 242, 254, 0.3)",
                  borderRadius: "6px",
                  color: "white",
                  fontSize: "14px"
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: "15px" }}>
            <label style={{ display: "block", color: "#ccc", marginBottom: "5px", fontSize: "14px" }}>
              Тип обновления
            </label>
            <select
              value={newUpdate.type}
              onChange={(e) => setNewUpdate({...newUpdate, type: e.target.value})}
              style={{
                width: "100%",
                padding: "10px 12px",
                background: "rgba(26, 26, 46, 0.8)",
                border: "1px solid rgba(0, 242, 254, 0.3)",
                borderRadius: "6px",
                color: "white",
                fontSize: "14px"
              }}
            >
              <option value="feature">🆕 Новая функция</option>
              <option value="improvement">⚡ Улучшение</option>
              <option value="fix">🐛 Исправление</option>
              <option value="security">🛡️ Безопасность</option>
            </select>
          </div>

          <div style={{ marginBottom: "15px" }}>
            <label style={{ display: "block", color: "#ccc", marginBottom: "5px", fontSize: "14px" }}>
              Заголовок *
            </label>
            <input
              type="text"
              placeholder="Краткое описание обновления"
              value={newUpdate.title}
              onChange={(e) => setNewUpdate({...newUpdate, title: e.target.value})}
              style={{
                width: "100%",
                padding: "10px 12px",
                background: "rgba(26, 26, 46, 0.8)",
                border: "1px solid rgba(0, 242, 254, 0.3)",
                borderRadius: "6px",
                color: "white",
                fontSize: "14px"
              }}
            />
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", color: "#ccc", marginBottom: "5px", fontSize: "14px" }}>
              Подробное описание
            </label>
            <textarea
              placeholder="Опишите детали обновления..."
              value={newUpdate.description}
              onChange={(e) => setNewUpdate({...newUpdate, description: e.target.value})}
              rows="4"
              style={{
                width: "100%",
                padding: "10px 12px",
                background: "rgba(26, 26, 46, 0.8)",
                border: "1px solid rgba(0, 242, 254, 0.3)",
                borderRadius: "6px",
                color: "white",
                fontSize: "14px",
                resize: "vertical",
                fontFamily: "'Segoe UI', Tahoma, sans-serif"
              }}
            />
          </div>

          <button
            onClick={handleAddUpdate}
            style={{
              padding: "12px 30px",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              background: "rgba(0, 242, 254, 0.2)",
              color: "#00f2fe",
              fontWeight: "bold",
              fontSize: "14px",
              border: "1px solid rgba(0, 242, 254, 0.5)",
              transition: "all 0.2s ease"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(0, 242, 254, 0.3)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(0, 242, 254, 0.2)";
            }}
          >
            💾 Сохранить обновление
          </button>
        </div>
      )}

      {/* Список обновлений */}
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {updates.map((update, index) => (
          <div
            key={update.id}
            style={{
              background: "rgba(42, 42, 61, 0.4)",
              borderRadius: "12px",
              padding: "20px",
              border: `1px solid ${getTypeColor(update.type)}30`,
              backdropFilter: "blur(10px)",
              position: "relative",
              transition: "all 0.3s ease"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = `0 8px 25px ${getTypeColor(update.type)}20`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "none";
            }}
          >
            {/* Индикатор версии */}
            <div style={{
              position: "absolute",
              top: "15px",
              right: "15px",
              background: getTypeColor(update.type),
              color: "#0f0f23",
              padding: "4px 12px",
              borderRadius: "20px",
              fontSize: "12px",
              fontWeight: "bold",
              boxShadow: `0 0 10px ${getTypeColor(update.type)}`
            }}>
              v{update.version}
            </div>

            {/* Заголовок */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
              <span style={{ fontSize: "20px" }}>{getTypeIcon(update.type)}</span>
              <h3 style={{ 
                color: getTypeColor(update.type), 
                margin: 0,
                fontSize: "18px",
                fontWeight: "bold"
              }}>
                {update.title}
              </h3>
            </div>

            {/* Дата */}
            <div style={{ 
              color: "#888", 
              fontSize: "14px", 
              marginBottom: "15px",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}>
              <span>📅</span>
              <span>{formatDate(update.date)}</span>
            </div>

            {/* Описание */}
            {update.description && (
              <div style={{ 
                color: "#ccc", 
                fontSize: "14px", 
                lineHeight: "1.5",
                background: "rgba(26, 26, 46, 0.3)",
                padding: "12px 15px",
                borderRadius: "8px",
                borderLeft: `3px solid ${getTypeColor(update.type)}`
              }}>
                {update.description}
              </div>
            )}

            {/* Кнопка удаления */}
            <button
              onClick={() => deleteUpdate(update.id)}
              style={{
                position: "absolute",
                bottom: "15px",
                right: "15px",
                background: "rgba(255, 59, 48, 0.1)",
                border: "1px solid rgba(255, 59, 48, 0.3)",
                borderRadius: "6px",
                color: "#ff3b30",
                cursor: "pointer",
                padding: "6px 12px",
                fontSize: "12px",
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255, 59, 48, 0.2)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255, 59, 48, 0.1)";
              }}
            >
              🗑️ Удалить
            </button>
          </div>
        ))}
      </div>

      {/* Сообщение если нет обновлений */}
      {updates.length === 0 && !isAdding && (
        <div style={{ 
          textAlign: "center", 
          padding: "60px 20px",
          color: "#888"
        }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>📋</div>
          <h3 style={{ color: "#ccc", marginBottom: "8px" }}>Нет записей об обновлениях</h3>
          <p style={{ color: "#666" }}>Добавьте первое обновление чтобы начать историю изменений</p>
        </div>
      )}
    </div>
  );
}