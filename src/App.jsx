// App.jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";
import StocksPage from "./pages/StocksPage";
import PlanPage from "./pages/PlanPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ArticleDetails from "./pages/ArticleDetails";
import Sidebar from "./components/Sidebar";
import YandexMarketPage from "./pages/YandexMarketPage";
import SupplyPackingPage from "./pages/SupplyPackingPage";
import OzonStocksPage from "./pages/OzonStocksPage";
import OzonArticleDetails from "./pages/OzonArticleDetails";
import OzonFBSPage from "./pages/OzonFBSPage";
import AiAssistantWidget from "./components/AiAssistantWidget";
import UpdatesPage from "./pages/UpdatesPage";
import DashboardPage from "./pages/DashboardPage";

export default function App() {
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [selectedOzonArticle, setSelectedOzonArticle] = useState(null);
  const [supplyList, setSupplyList] = useState([]);
  const [page, setPage] = useState("dashboard");
  const [apiKey, setApiKey] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [miniListCollapsed, setMiniListCollapsed] = useState(false);

  const sidebarWidth = sidebarCollapsed ? 60 : 200;

  // Очистка выбранных артикулов при смене страницы
  useEffect(() => {
    setSelectedArticle(null);
    setSelectedOzonArticle(null);
  }, [page]);

  // Восстановление состояния при загрузке
  useEffect(() => {
    const savedSupplyList = localStorage.getItem('supplyList');
    if (savedSupplyList) {
      try {
        setSupplyList(JSON.parse(savedSupplyList));
      } catch (e) {
        console.error('Ошибка восстановления supplyList:', e);
      }
    }
  }, []);

  // Сохранение supplyList в localStorage
  useEffect(() => {
    if (supplyList.length > 0) {
      localStorage.setItem('supplyList', JSON.stringify(supplyList));
    } else {
      localStorage.removeItem('supplyList');
    }
  }, [supplyList]);

  // Очистка supplyList
  const clearSupplyList = () => {
    setSupplyList([]);
    localStorage.removeItem('supplyList');
  };

  // Удаление элемента из supplyList
  const removeFromSupplyList = (index) => {
    setSupplyList(prev => prev.filter((_, i) => i !== index));
  };

  // Добавление в supplyList (новые элементы добавляются в начало)
  const addToSupplyList = (item) => {
    setSupplyList(prev => [item, ...prev]);
  };

  return (
    <BrowserRouter>
      <div style={{ display: "flex", minHeight: "100vh", background: "#14141e", color: "#fff" }}>
        {/* Сайдбар */}
        <Sidebar
          page={page}
          setPage={setPage}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          supplyListCount={supplyList.length}
          onClearSupplyList={clearSupplyList}
        />

        {/* Основной контент */}
        <main
          style={{
            flex: 1,
            padding: 20,
            marginLeft: sidebarWidth,
            transition: "margin-left 0.3s ease",
            position: "relative",
            overflowX: "auto"
          }}
        >
          {/* Мини-список допоставки */}
          {supplyList.length > 0 && (
            <div style={{
              position: "fixed",
              top: 20,
              right: 20,
              background: "rgba(42, 42, 61, 0.85)",
              backdropFilter: "blur(20px)",
              borderRadius: 16,
              padding: miniListCollapsed ? "12px 16px" : "16px",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              boxShadow: `
                0 8px 32px rgba(0, 0, 0, 0.3),
                inset 0 1px 0 rgba(255, 255, 255, 0.1),
                inset 0 -1px 0 rgba(0, 0, 0, 0.2)
              `,
              zIndex: 1000,
              maxWidth: miniListCollapsed ? "auto" : 320,
              maxHeight: miniListCollapsed ? "auto" : 500,
              overflow: "hidden",
              fontFamily: "'Segoe UI', Tahoma, sans-serif",
              transition: "all 0.3s ease"
            }}>
              {/* Заголовок */}
              <div style={{ 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "center",
                marginBottom: miniListCollapsed ? 0 : 12,
                paddingBottom: miniListCollapsed ? 0 : 8,
                borderBottom: miniListCollapsed ? "none" : "1px solid rgba(255,255,255,0.1)"
              }}>
                <div style={{ 
                  display: "flex", 
                  alignItems: "center", 
                  gap: 8 
                }}>
                  <h4 style={{ 
                    color: "#ff6b6b", 
                    margin: 0, 
                    fontSize: 14,
                    display: "flex",
                    alignItems: "center",
                    gap: 8
                  }}>
                    🟢 Допоставка
                    {!miniListCollapsed && (
                      <span style={{
                        background: "rgba(255, 107, 107, 0.3)",
                        borderRadius: 12,
                        padding: "2px 8px",
                        fontSize: 12
                      }}>
                        {supplyList.length}
                      </span>
                    )}
                  </h4>
                </div>
                
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {!miniListCollapsed && (
                    <button
                      onClick={clearSupplyList}
                      style={{
                        background: "rgba(255, 107, 107, 0.2)",
                        border: "1px solid rgba(255, 107, 107, 0.5)",
                        borderRadius: 8,
                        color: "#ff6b6b",
                        cursor: "pointer",
                        padding: "6px 12px",
                        fontSize: 11,
                        fontWeight: "bold",
                        transition: "all 0.2s ease",
                        backdropFilter: "blur(10px)"
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = "rgba(255, 107, 107, 0.3)";
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = "rgba(255, 107, 107, 0.2)";
                      }}
                    >
                      Очистить
                    </button>
                  )}
                  
                  <button
                    onClick={() => setMiniListCollapsed(!miniListCollapsed)}
                    style={{
                      background: "rgba(255, 255, 255, 0.1)",
                      border: "1px solid rgba(255, 255, 255, 0.2)",
                      borderRadius: 8,
                      color: "#fff",
                      cursor: "pointer",
                      width: 28,
                      height: 28,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      transition: "all 0.2s ease",
                      backdropFilter: "blur(10px)"
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = "rgba(255, 255, 255, 0.2)";
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = "rgba(255, 255, 255, 0.1)";
                    }}
                  >
                    {miniListCollapsed ? "▶" : "▼"}
                  </button>
                </div>
              </div>

              {/* Содержимое списка */}
              {!miniListCollapsed && (
                <>
                  <div style={{ 
                    maxHeight: 300, 
                    overflowY: "auto",
                    marginBottom: 12
                  }}>
                    {supplyList.slice(0, 10).map((item, index) => (
                      <div 
                        key={index} 
                        style={{
                          fontSize: 12,
                          padding: "8px 10px",
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                          color: "#fff",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          background: index % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent",
                          borderRadius: 8,
                          transition: "all 0.2s ease",
                          marginBottom: 4
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "rgba(255, 107, 107, 0.1)";
                          e.currentTarget.style.transform = "translateX(-2px)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = index % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent";
                          e.currentTarget.style.transform = "translateX(0)";
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ 
                            fontWeight: "bold", 
                            color: item.source === 'ozon' ? "#4facfe" : "#00f2fe",
                            fontSize: 11,
                            marginBottom: 2
                          }}>
                            {item.source === 'ozon' ? '🟦 OZON' : '🟪 WB'} {item.rootArticle}
                          </div>
                          <div style={{ color: "#ccc", fontSize: 10 }}>
                            {item.color} / {item.size}
                          </div>
                        </div>
                        <div style={{ 
                          display: "flex", 
                          alignItems: "center", 
                          gap: 8 
                        }}>
                          <span style={{ 
                            color: "#ffa726", 
                            fontWeight: "bold",
                            fontSize: 11
                          }}>
                            {item.amount} шт
                          </span>
                          <button
                            onClick={() => removeFromSupplyList(index)}
                            style={{
                              background: "rgba(255, 59, 48, 0.2)",
                              border: "1px solid rgba(255, 59, 48, 0.4)",
                              borderRadius: 6,
                              color: "#ff3b30",
                              cursor: "pointer",
                              width: 22,
                              height: 22,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 10,
                              fontWeight: "bold",
                              transition: "all 0.2s ease"
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = "rgba(255, 59, 48, 0.3)";
                              e.target.style.transform = "scale(1.1)";
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = "rgba(255, 59, 48, 0.2)";
                              e.target.style.transform = "scale(1)";
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {supplyList.length > 10 && (
                    <div style={{ 
                      fontSize: 11, 
                      color: "#888", 
                      marginBottom: 8, 
                      textAlign: "center",
                      paddingTop: 8,
                      borderTop: "1px solid rgba(255,255,255,0.1)"
                    }}>
                      ... и еще {supplyList.length - 10} позиций
                    </div>
                  )}

                  {/* Общая сумма */}
                  <div style={{
                    paddingTop: 8,
                    borderTop: "1px solid rgba(255,255,255,0.1)",
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    fontWeight: "bold"
                  }}>
                    <span style={{ color: "#ffa726" }}>Всего единиц:</span>
                    <span style={{ color: "#ffa726" }}>
                      {supplyList.reduce((sum, item) => sum + (item.amount || 0), 0)} шт
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Основной контент страниц */}
          {!selectedArticle && !selectedOzonArticle ? (
            <>
              {page === "dashboard" && <DashboardPage setPage={setPage} />}
              {page === "stocks" && (
                <StocksPage 
                  onSelectArticle={setSelectedArticle} 
                  apiKey={apiKey} 
                  supplyList={supplyList}
                  onAddToSupplyList={addToSupplyList}
                />
              )}
              {page === "ozon-stocks" && (
                <OzonStocksPage 
                  onSelectArticle={setSelectedOzonArticle} 
                  supplyList={supplyList}
                  onAddToSupplyList={addToSupplyList}
                />
              )}
              {page === "ozon-fbs" && (
                <OzonFBSPage />
              )}
              {page === "plan" && <PlanPage apiKey={apiKey} />}
              {page === "analytics" && <AnalyticsPage apiKey={apiKey} />}
              {page === "yandex-market" && <YandexMarketPage />}
              {page === "supply-packing" && <SupplyPackingPage />}
              {page === "updates" && <UpdatesPage />}
            </>
          ) : selectedArticle ? (
            <ArticleDetails
              rootArticle={selectedArticle}
              onBack={() => setSelectedArticle(null)}
              supplyList={supplyList}
              setSupplyList={setSupplyList}
              onAddToSupplyList={addToSupplyList}
            />
          ) : (
            <OzonArticleDetails
              rootArticle={selectedOzonArticle}
              onBack={() => setSelectedOzonArticle(null)}
              supplyList={supplyList}
              setSupplyList={setSupplyList}
              onAddToSupplyList={addToSupplyList}
            />
          )}
        </main>
      </div>

      {/* AI Assistant Widget */}
      <AiAssistantWidget />
    </BrowserRouter>
  );
}