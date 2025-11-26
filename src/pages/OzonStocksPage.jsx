// OzonStocksPage.jsx - упрощенная версия
import React, { useEffect, useState } from "react";
import axios from "axios";

const API_BASE = `http://${window.location.hostname}:8000`;

export default function OzonStocksPage({ onSelectArticle }) {
  const [roots, setRoots] = useState([]);
  const [filteredRoots, setFilteredRoots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showFavorites, setShowFavorites] = useState(false);
  const [favorites, setFavorites] = useState(() => {
    // Загружаем избранное из localStorage при инициализации
    try {
      const saved = localStorage.getItem('ozonFavorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Сохраняем избранное в localStorage при изменении
  useEffect(() => {
    localStorage.setItem('ozonFavorites', JSON.stringify(favorites));
  }, [favorites]);

  const loadRoots = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log("📡 Загрузка Ozon артикулов...");
      const res = await axios.get(`${API_BASE}/api/ozon/roots`);
      
      console.log("✅ Получены данные Ozon:", res.data);
      setRoots(res.data);
      
    } catch (err) {
      console.error("❌ Ошибка загрузки Ozon артикулов:", err);
      setError("Не удалось загрузить данные Ozon");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoots();
  }, []);

  // Фильтрация данных при изменении поиска или фильтра избранного
  useEffect(() => {
    let filtered = roots;
    
    // Фильтр по избранному
    if (showFavorites) {
      filtered = filtered.filter(item => favorites.includes(item.root_article));
    }
    
    // Фильтр по поиску
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(item => 
        item.root_article.toLowerCase().includes(term) ||
        (item.stock_sum?.toString().includes(term)) ||
        (item.weekly_sales_sum?.toString().includes(term))
      );
    }
    
    setFilteredRoots(filtered);
  }, [roots, searchTerm, showFavorites, favorites]);

  const getNeonColor = (index) => {
    const neonColors = ["#ff6b6b", "#ffa726", "#4facfe", "#a855f7", "#00f2fe"];
    return neonColors[index % neonColors.length];
  };

  const toggleFavorite = (article, e) => {
    e.stopPropagation(); // Предотвращаем всплытие события
    setFavorites(prev => {
      if (prev.includes(article)) {
        return prev.filter(item => item !== article);
      } else {
        return [...prev, article];
      }
    });
  };

  const isFavorite = (article) => favorites.includes(article);

  if (loading) {
    return (
      <div style={{
        color: "#fff",
        background: "linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)",
        padding: 20,
        minHeight: "100vh",
        fontFamily: "'Segoe UI', Tahoma, sans-serif",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center"
      }}>
        <div style={{
          fontSize: 24,
          color: "#4facfe",
          textAlign: "center",
          marginBottom: 20
        }}>
          ⏳ Загрузка данных Ozon...
        </div>
      </div>
    );
  }

  return (
    <div style={{
      color: "#fff",
      background: "linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)",
      padding: 20,
      minHeight: "100vh",
      fontFamily: "'Segoe UI', Tahoma, sans-serif",
    }}>
      {/* Заголовок и управление */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center", 
        marginBottom: 20,
        flexWrap: "wrap",
        gap: 15
      }}>
        <h2 style={{ 
          background: "linear-gradient(45deg, #ff6b6b, #ffa726)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          fontWeight: "bold",
          textShadow: "0 0 10px rgba(255, 107, 107, 0.3)",
          margin: 0
        }}>
          📦 Ozon Остатки
        </h2>

        <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
          {/* Переключатель избранного */}
          <button
            onClick={() => setShowFavorites(!showFavorites)}
            style={{
              background: showFavorites 
                ? "linear-gradient(45deg, #ff6b6b, #ffa726)" 
                : "rgba(42, 42, 61, 0.6)",
              border: `1px solid ${showFavorites ? "#ff6b6b" : "#4facfe"}30`,
              color: "#fff",
              padding: "8px 16px",
              borderRadius: 20,
              cursor: "pointer",
              transition: "all 0.3s ease",
              fontSize: 14,
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
            onMouseEnter={(e) => {
              if (!showFavorites) {
                e.currentTarget.style.background = "rgba(42, 42, 61, 0.8)";
                e.currentTarget.style.boxShadow = "0 5px 15px rgba(79, 172, 254, 0.3)";
              }
            }}
            onMouseLeave={(e) => {
              if (!showFavorites) {
                e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
                e.currentTarget.style.boxShadow = "none";
              }
            }}
          >
            ⭐ {showFavorites ? "Все товары" : "Только избранные"}
            {showFavorites && ` (${favorites.length})`}
          </button>
        </div>
      </div>

      {/* Строка поиска */}
      <div style={{
        position: "relative",
        marginBottom: 25,
        maxWidth: 400
      }}>
        <input
          type="text"
          placeholder="Поиск по артикулу или остаткам..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: "100%",
            padding: "12px 45px 12px 16px",
            background: "rgba(42, 42, 61, 0.6)",
            border: `1px solid ${searchTerm ? "#4facfe50" : "#ffffff20"}`,
            borderRadius: 25,
            color: "#fff",
            fontSize: 14,
            transition: "all 0.3s ease",
            outline: "none",
            backdropFilter: "blur(10px)"
          }}
          onFocus={(e) => {
            e.target.style.background = "rgba(42, 42, 61, 0.8)";
            e.target.style.boxShadow = "0 0 20px rgba(79, 172, 254, 0.3)";
            e.target.style.border = "1px solid #4facfe50";
          }}
          onBlur={(e) => {
            e.target.style.background = "rgba(42, 42, 61, 0.6)";
            e.target.style.boxShadow = "none";
            e.target.style.border = `1px solid ${searchTerm ? "#4facfe50" : "#ffffff20"}`;
          }}
        />
        <div style={{
          position: "absolute",
          right: 15,
          top: "50%",
          transform: "translateY(-50%)",
          color: searchTerm ? "#4facfe" : "#ffffff60",
          transition: "all 0.3s ease"
        }}>
          {searchTerm ? "🔍" : "📝"}
        </div>
        
        {/* Анимированная подсказка */}
        {!searchTerm && (
          <div style={{
            position: "absolute",
            left: 16,
            top: "50%",
            transform: "translateY(-50%)",
            color: "#ffffff60",
            fontSize: 14,
            pointerEvents: "none",
            transition: "all 0.3s ease"
          }}>
            Поиск по артикулу или остаткам...
          </div>
        )}
      </div>

      {/* Ошибка */}
      {error && (
        <div style={{ 
          marginBottom: 20,
          padding: "12px 16px",
          borderRadius: 8,
          background: "rgba(255, 107, 107, 0.1)",
          border: "1px solid rgba(255, 107, 107, 0.3)",
          color: "#ff6b6b",
          fontSize: 14
        }}>
          ❌ {error}
        </div>
      )}

      {/* Информация о фильтрации */}
      {(searchTerm || showFavorites) && (
        <div style={{ 
          marginBottom: 20,
          padding: "10px 15px",
          borderRadius: 8,
          background: "rgba(79, 172, 254, 0.1)",
          border: "1px solid rgba(79, 172, 254, 0.3)",
          color: "#4facfe",
          fontSize: 14,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <span>
            {showFavorites && "⭐ Показываю избранные товары"}
            {showFavorites && searchTerm && " • "}
            {searchTerm && `🔍 Поиск: "${searchTerm}"`}
          </span>
          <span>
            Найдено: {filteredRoots.length} из {roots.length}
          </span>
          <button
            onClick={() => {
              setSearchTerm("");
              setShowFavorites(false);
            }}
            style={{
              background: "none",
              border: "1px solid rgba(79, 172, 254, 0.5)",
              color: "#4facfe",
              padding: "4px 12px",
              borderRadius: 15,
              cursor: "pointer",
              fontSize: 12,
              transition: "all 0.3s ease"
            }}
            onMouseEnter={(e) => {
              e.target.style.background = "rgba(79, 172, 254, 0.2)";
            }}
            onMouseLeave={(e) => {
              e.target.style.background = "none";
            }}
          >
            Сбросить
          </button>
        </div>
      )}

      {/* Сетка артикулов */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 15 }}>
        {filteredRoots.map((r, index) => (
          <div
            key={r.root_article}
            onClick={() => onSelectArticle(r.root_article)}
            style={{
              width: 160,
              height: 220,
              background: "rgba(42, 42, 61, 0.6)",
              borderRadius: 12,
              padding: 15,
              cursor: "pointer",
              transition: "all 0.3s ease",
              border: `1px solid ${getNeonColor(index)}30`,
              backdropFilter: "blur(10px)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              textAlign: "center",
              position: "relative",
              overflow: "hidden",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-5px)";
              e.currentTarget.style.boxShadow = `0 10px 25px ${getNeonColor(index)}30`;
              e.currentTarget.style.background = "rgba(42, 42, 61, 0.8)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "none";
              e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
            }}
          >
            {/* Кнопка избранного */}
            <button
              onClick={(e) => toggleFavorite(r.root_article, e)}
              style={{
                position: "absolute",
                top: 8,
                left: 8,
                background: "none",
                border: "none",
                fontSize: 18,
                cursor: "pointer",
                color: isFavorite(r.root_article) ? "#ffa726" : "#ffffff60",
                transition: "all 0.3s ease",
                transform: isFavorite(r.root_article) ? "scale(1.2)" : "scale(1)",
                textShadow: isFavorite(r.root_article) ? "0 0 10px #ffa726" : "none"
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = "scale(1.3)";
                e.target.style.color = "#ffa726";
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = isFavorite(r.root_article) ? "scale(1.2)" : "scale(1)";
                e.target.style.color = isFavorite(r.root_article) ? "#ffa726" : "#ffffff60";
              }}
            >
              {isFavorite(r.root_article) ? "⭐" : "☆"}
            </button>

            {/* Артикул */}
            <div style={{ 
              fontSize: 18, 
              fontWeight: "bold", 
              color: getNeonColor(index),
              marginBottom: 10,
              textShadow: `0 0 10px ${getNeonColor(index)}50`
            }}>
              {r.root_article}
            </div>
            
            {/* Остатки */}
            <div style={{ fontSize: 14, color: "#ffa726", marginBottom: 5 }}>
              📦 Остаток: {r.stock_sum}
            </div>
            
            {/* Продажи */}
            <div style={{ fontSize: 12, color: "#4facfe" }}>
              📈 Продажи: {r.weekly_sales_sum}/нед
            </div>
            
            {/* Бейдж Ozon */}
            <div style={{
              position: "absolute",
              top: 8,
              right: 8,
              background: "linear-gradient(45deg, #005BFF, #00C4FF)",
              color: "white",
              fontSize: 10,
              padding: "2px 6px",
              borderRadius: 4,
              fontWeight: "bold"
            }}>
              OZON
            </div>
          </div>
        ))}
      </div>

      {/* Пустое состояние */}
      {!loading && filteredRoots.length === 0 && (
        <div style={{ 
          textAlign: "center", 
          padding: 40,
          color: "#ff6b6b",
          background: "rgba(255, 107, 107, 0.1)",
          borderRadius: 12,
          border: "1px solid rgba(255, 107, 107, 0.3)",
          marginTop: 20
        }}>
          {searchTerm || showFavorites 
            ? "🔍 Ничего не найдено по вашему запросу" 
            : "📭 Нет данных Ozon для отображения"}
        </div>
      )}
    </div>
  );
}