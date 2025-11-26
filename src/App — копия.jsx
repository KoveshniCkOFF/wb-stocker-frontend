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
import AiAssistantWidget from "./components/AiAssistantWidget";

export default function App() {
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [selectedOzonArticle, setSelectedOzonArticle] = useState(null);
  const [supplyList, setSupplyList] = useState([]);
  const [page, setPage] = useState("stocks");
  const [apiKey, setApiKey] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [miniListCollapsed, setMiniListCollapsed] = useState(false);

  const sidebarWidth = sidebarCollapsed ? 60 : 200;

  return (
    <BrowserRouter>
      <div style={{ display: "flex", minHeight: "100vh", background: "#14141e", color: "#fff" }}>
        {/* Сайдбар */}
        <Sidebar
          page={page}
          setPage={setPage}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
        />

        {/* Основной контент */}
        <main
          style={{
            flex: 1,
            padding: 20,
            marginLeft: sidebarWidth,
            transition: "margin-left 0.3s ease",
            position: "relative",
          }}
        >
          {!selectedArticle && !selectedOzonArticle ? (
            <>
              {page === "stocks" && <StocksPage onSelectArticle={setSelectedArticle} apiKey={apiKey} />}
              {page === "ozon-stocks" && <OzonStocksPage onSelectArticle={setSelectedOzonArticle} />}
              {page === "plan" && <PlanPage apiKey={apiKey} />}
              {page === "analytics" && <AnalyticsPage apiKey={apiKey} />}
              {page === "yandex-market" && <YandexMarketPage />}
              {page === "supply-packing" && <SupplyPackingPage />}
            </>
          ) : selectedArticle ? (
            <ArticleDetails
              rootArticle={selectedArticle}
              onBack={() => setSelectedArticle(null)}
              supplyList={supplyList}
              setSupplyList={setSupplyList}
            />
          ) : (
            <OzonArticleDetails
              rootArticle={selectedOzonArticle}
              onBack={() => setSelectedOzonArticle(null)}
              supplyList={supplyList}
              setSupplyList={setSupplyList}
            />
          )}
        </main>
      </div>

      {/* AI Assistant Widget */}
      <AiAssistantWidget />
    </BrowserRouter>
  );
}