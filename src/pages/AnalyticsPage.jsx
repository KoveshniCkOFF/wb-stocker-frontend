import React, { useEffect, useState } from "react";
import { fetchRoots, fetchArticleDetails } from "../api";
import Plot from "react-plotly.js";

export default function AnalyticsPage() {
  const [rootsData, setRootsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

  const API_KEY = "eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjUwOTA0djEiLCJ0eXAiOiJKV1QifQ.eyJlbnQiOjEsImV4cCI6MTc3NTc2MzkyNiwiaWQiOiIwMTk5YzdlZS05NjQ5LTc3MDAtOTBmZS0zMjFkNzA4MjIzYWUiLCJpaWQiOjQwMzI5MjQsIm9pZCI6NTM2ODgsInMiOjgyMzYsInNpZCI6IjJjMGIwOTQ3LTdmOTAtNTQ4ZC05MjAwLWI2ZTQ2NWY4Njg2YSIsInQiOmZhbHNlLCJ1aWQiOjQwMzI5MjR9.d9MSbU6xiG4LxKt3mYil7voWt8LPFCUxSgDnIL6MuTQOs0Meo2TuUJaqBMRWs9Gyk8FkMxOAvLum0b7Yj2TOKQ";

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const roots = await fetchRoots(API_KEY);
      setRootsData(roots || []);

    } catch (error) {
      console.error("Общая ошибка загрузки:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Расчет аналитики
  const analytics = React.useMemo(() => {
    if (!rootsData || !rootsData.length) return null;

    const totalStock = rootsData.reduce((sum, item) => sum + (item.stock_sum || 0), 0);
    const totalWeeklySales = rootsData.reduce((sum, item) => sum + (item.weekly_sales_sum || 0), 0);
    
    // Топ артикулов по продажам
    const topBySales = [...rootsData]
      .sort((a, b) => (b.weekly_sales_sum || 0) - (a.weekly_sales_sum || 0))
      .slice(0, 5);

    // Топ артикулов по остаткам
    const topByStock = [...rootsData]
      .sort((a, b) => (b.stock_sum || 0) - (a.stock_sum || 0))
      .slice(0, 5);

    // Эффективность продаж
    const efficiency = rootsData.map(item => ({
      ...item,
      efficiency: (item.weekly_sales_sum || 0) / (item.stock_sum || 1)
    })).filter(item => item.stock_sum > 0)
      .sort((a, b) => b.efficiency - a.efficiency)
      .slice(0, 5);

    // Артикулы с низким запасом
    const lowStock = rootsData.filter(item => 
      (item.stock_sum || 0) < (item.weekly_sales_sum || 0)
    ).slice(0, 5);

    // Статистика по продажам
    const salesDistribution = {
      high: rootsData.filter(item => (item.weekly_sales_sum || 0) >= 10).length,
      medium: rootsData.filter(item => (item.weekly_sales_sum || 0) >= 5 && (item.weekly_sales_sum || 0) < 10).length,
      low: rootsData.filter(item => (item.weekly_sales_sum || 0) > 0 && (item.weekly_sales_sum || 0) < 5).length,
      zero: rootsData.filter(item => !item.weekly_sales_sum || item.weekly_sales_sum === 0).length
    };

    // Статистика по остаткам
    const stockStats = {
      overstock: rootsData.filter(item => (item.stock_sum || 0) > 50).length,
      optimal: rootsData.filter(item => (item.stock_sum || 0) >= 10 && (item.stock_sum || 0) <= 50).length,
      low: rootsData.filter(item => (item.stock_sum || 0) > 0 && (item.stock_sum || 0) < 10).length,
      out: rootsData.filter(item => (item.stock_sum || 0) === 0).length
    };

    return {
      totalStock,
      totalWeeklySales,
      topBySales,
      topByStock,
      efficiency,
      lowStock,
      salesDistribution,
      stockStats,
      totalProducts: rootsData.length
    };

  }, [rootsData]);

  if (loading) {
    return (
      <div className="neon-background" style={{ 
        padding: 20, 
        color: "#fff", 
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        gap: 20,
        position: "relative",
        overflow: "hidden"
      }}>
        <ParticleBackground />
        <div style={{ 
          background: "rgba(42, 42, 61, 0.9)", 
          padding: 40, 
          borderRadius: 20,
          backdropFilter: "blur(10px)",
          border: "1px solid #00f2fe",
          boxShadow: "0 0 30px #00f2fe",
          textAlign: "center",
          position: "relative",
          zIndex: 2
        }}>
          <div style={{ 
            fontSize: 24, 
            marginBottom: 20,
            background: "linear-gradient(45deg, #00f2fe, #4facfe)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            fontWeight: "bold"
          }}>
            Загрузка аналитики...
          </div>
          <div style={{ 
            width: 50, 
            height: 50, 
            border: "3px solid #00f2fe",
            borderTop: "3px solid transparent",
            borderRadius: "50%",
            margin: "0 auto 20px",
            animation: "spin 1s linear infinite"
          }}></div>
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="neon-background" style={{ padding: 20, color: "#fff", minHeight: "100vh", position: "relative" }}>
        <ParticleBackground />
        <div style={{ position: "relative", zIndex: 2, textAlign: "center", paddingTop: 100 }}>
          <div style={{
            background: "linear-gradient(45deg, #ff0844, #ffb199)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            fontWeight: "bold",
            fontSize: 28,
            marginBottom: 20
          }}>❌ Ошибка загрузки</div>
          <button
            onClick={loadData}
            className="neon-button"
            style={{
              padding: "15px 30px",
              background: "linear-gradient(45deg, #6a11cb, #2575fc)",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: 16,
              boxShadow: "0 0 20px rgba(106, 17, 203, 0.7)"
            }}
          >
            🔄 Попробовать снова
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "📊 ОБЗОР", icon: "📊" },
    { id: "top5", label: "🏆 ТОП-5", icon: "🏆" }
  ];

  return (
    <div className="neon-background" style={{ padding: 20, color: "#fff", minHeight: "100vh", position: "relative" }}>
      <ParticleBackground />
      <div style={{ position: "relative", zIndex: 2, maxWidth: 1400, margin: '0 auto' }}>
        {/* Хедер */}
        <div style={{ 
          textAlign: "center", 
          marginBottom: 40,
          padding: "30px 0",
          background: "rgba(42, 42, 61, 0.6)",
          borderRadius: 20,
          border: "1px solid #00f2fe",
          boxShadow: "0 0 30px rgba(0, 242, 254, 0.3)",
          backdropFilter: "blur(10px)"
        }}>
          <h1 style={{
            background: "linear-gradient(45deg, #00f2fe, #4facfe, #a855f7)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            fontWeight: "bold",
            fontSize: 42,
            marginBottom: 10,
            textShadow: "0 0 30px rgba(0, 242, 254, 0.5)"
          }}>WILDBERRIES ANALYTICS</h1>
          <div style={{ color: "#00f2fe", fontSize: 18 }}>
            📊 {analytics.totalProducts} артикулов • 💰 {analytics.totalWeeklySales} продаж/неделя
          </div>
        </div>

        {/* Навигация */}
        <div style={{ 
          display: "flex", 
          gap: 10, 
          marginBottom: 40,
          justifyContent: "center"
        }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "15px 30px",
                background: activeTab === tab.id 
                  ? "linear-gradient(45deg, #6a11cb, #2575fc)" 
                  : "rgba(42, 42, 61, 0.8)",
                color: "#fff",
                border: activeTab === tab.id ? "1px solid #00f2fe" : "1px solid rgba(120, 119, 198, 0.3)",
                borderRadius: 10,
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: 16,
                transition: "all 0.3s ease",
                backdropFilter: "blur(10px)",
                boxShadow: activeTab === tab.id ? "0 0 20px rgba(0, 242, 254, 0.5)" : "none"
              }}
            >
              <span style={{ marginRight: 8 }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Контент */}
        {activeTab === "overview" && <OverviewTab analytics={analytics} />}
        {activeTab === "top5" && <Top5Detailed analytics={analytics} />}
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        
        .neon-background {
          background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%);
        }
        
        .neon-button:hover {
          transform: translateY(-2px);
          boxShadow: 0 0 30px rgba(106, 17, 203, 0.9) !important;
        }
      `}</style>
    </div>
  );
}

// Компонент частиц
function ParticleBackground() {
  return (
    <div style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: "hidden",
      zIndex: 1,
      opacity: 0.4
    }}>
      {[...Array(15)].map((_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: Math.random() * 6 + 2,
            height: Math.random() * 6 + 2,
            background: i % 3 === 0 ? "#00f2fe" : i % 3 === 1 ? "#4facfe" : "#a855f7",
            borderRadius: "50%",
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            animation: `float ${Math.random() * 10 + 10}s infinite ease-in-out`,
            animationDelay: `${Math.random() * 5}s`,
            boxShadow: `0 0 ${Math.random() * 15 + 5}px currentColor`,
            filter: "blur(1px)"
          }}
        />
      ))}
    </div>
  );
}

// Компонент частиц внутри блока
function BlockParticles() {
  return (
    <div style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: "hidden",
      borderRadius: "inherit",
      pointerEvents: "none"
    }}>
      {[...Array(6)].map((_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: Math.random() * 3 + 1,
            height: Math.random() * 3 + 1,
            background: i % 2 === 0 ? "#00f2fe" : "#a855f7",
            borderRadius: "50%",
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            animation: `float ${Math.random() * 6 + 4}s infinite ease-in-out`,
            opacity: 0.4,
            boxShadow: `0 0 ${Math.random() * 6 + 2}px currentColor`
          }}
        />
      ))}
    </div>
  );
}

// Страница обзора
function OverviewTab({ analytics }) {
  return (
    <div style={{ display: "grid", gap: 25 }}>
      
      {/* Основные метрики */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", 
        gap: 20 
      }}>
        <MetricCard 
          title="Общий остаток" 
          value={analytics.totalStock} 
          icon="📦"
          color="#00f2fe"
        />
        <MetricCard 
          title="Продажи за неделю" 
          value={analytics.totalWeeklySales} 
          icon="💰"
          color="#4facfe"
        />
        <MetricCard 
          title="Артикулов всего" 
          value={analytics.totalProducts} 
          icon="🔢"
          color="#a855f7"
        />
        <MetricCard 
          title="Риск дефицита" 
          value={analytics.lowStock.length} 
          icon="🚨"
          color="#ff6b6b"
        />
      </div>

      {/* Графики */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 25 }}>
        
        {/* Распределение продаж */}
        <NeonCard title="📈 РАСПРЕДЕЛЕНИЕ ПРОДАЖ" color="#00f2fe" style={{ padding: 25 }}>
          <BlockParticles />
          <Plot
            data={[{
              values: [
                analytics.salesDistribution.high,
                analytics.salesDistribution.medium,
                analytics.salesDistribution.low,
                analytics.salesDistribution.zero
              ],
              labels: ['Высокие (10+)', 'Средние (5-9)', 'Низкие (1-4)', 'Нет продаж'],
              type: 'pie',
              marker: {
                colors: ['#00f2fe', '#4facfe', '#ff6b6b', '#a855f7']
              },
              textinfo: 'label+percent',
              insidetextorientation: 'radial',
              hole: 0.4
            }]}
            layout={{
              height: 300,
              paper_bgcolor: 'rgba(0,0,0,0)',
              plot_bgcolor: 'rgba(0,0,0,0)',
              font: { color: '#fff', family: 'Arial' },
              showlegend: false,
              margin: { t: 0, b: 0, l: 0, r: 0 }
            }}
            config={{ displayModeBar: false }}
          />
        </NeonCard>

        {/* Распределение остатков */}
        <NeonCard title="📦 РАСПРЕДЕЛЕНИЕ ОСТАТКОВ" color="#4facfe" style={{ padding: 25 }}>
          <BlockParticles />
          <Plot
            data={[{
              values: [
                analytics.stockStats.overstock,
                analytics.stockStats.optimal,
                analytics.stockStats.low,
                analytics.stockStats.out
              ],
              labels: ['Излишки (50+)', 'Оптимально (10-50)', 'Мало (1-9)', 'Нет остатков'],
              type: 'pie',
              marker: {
                colors: ['#ff6b6b', '#00f2fe', '#4facfe', '#a855f7']
              },
              textinfo: 'label+percent',
              insidetextorientation: 'radial',
              hole: 0.4
            }]}
            layout={{
              height: 300,
              paper_bgcolor: 'rgba(0,0,0,0)',
              plot_bgcolor: 'rgba(0,0,0,0)',
              font: { color: '#fff', family: 'Arial' },
              showlegend: false,
              margin: { t: 0, b: 0, l: 0, r: 0 }
            }}
            config={{ displayModeBar: false }}
          />
        </NeonCard>
      </div>

      {/* Топы */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 25 }}>
        
        {/* Топ по продажам */}
        <NeonCard title="🔥 ТОП-5 ПО ПРОДАЖАМ" color="#ff6b6b">
          <BlockParticles />
          {analytics.topBySales.map((item, index) => (
            <TopItem 
              key={index}
              rank={index + 1}
              article={item.root_article}
              value={item.weekly_sales_sum}
              label="продаж"
              color="#ff6b6b"
            />
          ))}
        </NeonCard>

        {/* Топ по эффективности */}
        <NeonCard title="⚡ ТОП-5 ПО ЭФФЕКТИВНОСТИ" color="#a855f7">
          <BlockParticles />
          {analytics.efficiency.map((item, index) => (
            <TopItem 
              key={index}
              rank={index + 1}
              article={item.root_article}
              value={item.efficiency}
              label="коэф."
              formatValue={(val) => val.toFixed(2)}
              color="#a855f7"
            />
          ))}
        </NeonCard>
      </div>
    </div>
  );
}

// Детализированный ТОП-5
function Top5Detailed({ analytics }) {
  const [detailedData, setDetailedData] = useState({});
  const [loadingDetails, setLoadingDetails] = useState({});

  const loadArticleDetails = async (article) => {
    if (detailedData[article]) return;
    
    setLoadingDetails(prev => ({ ...prev, [article]: true }));
    
    try {
      const API_KEY = "eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjUwOTA0djEiLCJ0eXAiOiJKV1QifQ.eyJlbnQiOjEsImV4cCI6MTc3NTc2MzkyNiwiaWQiOiIwMTk5YzdlZS05NjQ5LTc3MDAtOTBmZS0zMjFkNzA4MjIzYWUiLCJpaWQiOjQwMzI5MjQsIm9pZCI6NTM2ODgsInMiOjgyMzYsInNpZCI6IjJjMGIwOTQ3LTdmOTAtNTQ4ZC05MjAwLWI2ZTQ2NWY4Njg2YSIsInQiOmZhbHNlLCJ1aWQiOjQwMzI5MjR9.d9MSbU6xiG4LxKt3mYil7voWt8LPFCUxSgDnIL6MuTQOs0Meo2TuUJaqBMRWs9Gyk8FkMxOAvLum0b7Yj2TOKQ";
      const details = await fetchArticleDetails(article, API_KEY);
      
      // Анализируем цвета и размеры из реальных данных
      const colorStats = analyzeColorStats(details.data || []);
      const sizeStats = analyzeSizeStats(details.data || []);
      
      setDetailedData(prev => ({
        ...prev,
        [article]: {
          colors: colorStats,
          sizes: sizeStats,
          totalColors: details.colors?.length || 0,
          totalSizes: new Set(details.data?.map(item => item.size) || []).size
        }
      }));
    } catch (error) {
      console.error(`Ошибка загрузки деталей для ${article}:`, error);
    } finally {
      setLoadingDetails(prev => ({ ...prev, [article]: false }));
    }
  };

  // Анализ статистики по цветам
  const analyzeColorStats = (data) => {
    const colorSales = {};
    data.forEach(item => {
      if (!colorSales[item.color]) {
        colorSales[item.color] = 0;
      }
      colorSales[item.color] += item.weekly_sales || 0;
    });

    return Object.entries(colorSales)
      .map(([color, sales]) => ({ color, sales }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 3);
  };

  // Анализ статистики по размерам
  const analyzeSizeStats = (data) => {
    const sizeSales = {};
    data.forEach(item => {
      if (!sizeSales[item.size]) {
        sizeSales[item.size] = 0;
      }
      sizeSales[item.size] += item.weekly_sales || 0;
    });

    return Object.entries(sizeSales)
      .map(([size, sales]) => ({ size, sales }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 3);
  };

  return (
    <div style={{ display: "grid", gap: 25 }}>
      
      {/* ТОП-5 по продажам с деталями */}
      <NeonCard title="🏆 ТОП-5 ПО ПРОДАЖАМ" color="#00f2fe">
        <BlockParticles />
        {analytics.topBySales.map((item, index) => (
          <ArticleCard 
            key={index}
            rank={index + 1}
            article={item}
            type="sales"
            color={["#00f2fe", "#4facfe", "#a855f7", "#ff6b6b", "#ffa726"][index]}
            detailedData={detailedData[item.root_article]}
            loading={loadingDetails[item.root_article]}
            onLoadDetails={() => loadArticleDetails(item.root_article)}
          />
        ))}
      </NeonCard>

      {/* ТОП-5 по остаткам с деталями */}
      <NeonCard title="📦 ТОП-5 ПО ОСТАТКАМ" color="#4facfe">
        <BlockParticles />
        {analytics.topByStock.map((item, index) => (
          <ArticleCard 
            key={index}
            rank={index + 1}
            article={item}
            type="stocks"
            color={["#00f2fe", "#4facfe", "#a855f7", "#ff6b6b", "#ffa726"][index]}
            detailedData={detailedData[item.root_article]}
            loading={loadingDetails[item.root_article]}
            onLoadDetails={() => loadArticleDetails(item.root_article)}
          />
        ))}
      </NeonCard>

      {/* ТОП-5 по эффективности с деталями */}
      <NeonCard title="⚡ ТОП-5 ПО ЭФФЕКТИВНОСТИ" color="#a855f7">
        <BlockParticles />
        {analytics.efficiency.map((item, index) => (
          <ArticleCard 
            key={index}
            rank={index + 1}
            article={item}
            type="efficiency"
            color={["#00f2fe", "#4facfe", "#a855f7", "#ff6b6b", "#ffa726"][index]}
            detailedData={detailedData[item.root_article]}
            loading={loadingDetails[item.root_article]}
            onLoadDetails={() => loadArticleDetails(item.root_article)}
          />
        ))}
      </NeonCard>
    </div>
  );
}

// Основная карточка артикула с детальной аналитикой
function ArticleCard({ rank, article, type, color, detailedData, loading, onLoadDetails }) {
  const getMainValue = () => {
    switch (type) {
      case 'sales': return article.weekly_sales_sum;
      case 'stocks': return article.stock_sum;
      case 'efficiency': return article.efficiency.toFixed(2);
      default: return 0;
    }
  };

  const getMainLabel = () => {
    switch (type) {
      case 'sales': return 'продаж за неделю';
      case 'stocks': return 'остаток на складе';
      case 'efficiency': return 'коэффициент эффективности';
      default: return '';
    }
  };

  // Загружаем детали при первом рендере
  React.useEffect(() => {
    if (!detailedData && !loading) {
      onLoadDetails();
    }
  }, []);

  return (
    <div style={{
      background: "rgba(42, 42, 61, 0.7)",
      borderRadius: 15,
      backdropFilter: "blur(10px)",
      border: `2px solid ${color}`,
      boxShadow: `0 0 30px ${color}33`,
      position: "relative",
      overflow: "hidden",
      marginBottom: 15
    }}>
      <BlockParticles />
      
      {/* Хедер карточки */}
      <div style={{
        background: `linear-gradient(90deg, ${color}22, transparent)`,
        padding: "20px 25px",
        borderBottom: `1px solid ${color}33`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "bold",
            fontSize: 18,
            boxShadow: `0 0 20px ${color}`
          }}>
            {rank}
          </div>
          <div>
            <div style={{ 
              color: "#fff", 
              fontWeight: "bold",
              fontSize: 20
            }}>
              Артикул: {article.root_article}
            </div>
            <div style={{ 
              color: color, 
              fontSize: 16,
              textShadow: `0 0 5px ${color}`
            }}>
              {getMainValue()} {getMainLabel()}
            </div>
          </div>
        </div>

        {/* Кнопка загрузки деталей */}
        <button
          onClick={onLoadDetails}
          disabled={loading}
          style={{
            padding: "8px 16px",
            background: loading ? "rgba(255,255,255,0.1)" : `linear-gradient(45deg, ${color}, ${color}dd)`,
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "bold",
            fontSize: 12,
            opacity: loading ? 0.7 : 1
          }}
        >
          {loading ? "📥 Загрузка..." : "📊 Детали"}
        </button>
      </div>

      {/* Контент карточки */}
      {detailedData && (
        <div style={{ padding: 25 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30 }}>
            
            {/* Популярные цвета */}
            <div>
              <div style={{ 
                color: color, 
                fontWeight: "bold", 
                marginBottom: 15,
                fontSize: 16
              }}>
                🎨 Популярные цвета ({detailedData.totalColors} всего)
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {detailedData.colors?.map((colorItem, index) => (
                  <div key={index} style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    background: "rgba(255,255,255,0.05)",
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.1)"
                  }}>
                    <span style={{ color: "#fff", fontSize: 14 }}>{colorItem.color}</span>
                    <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
                      <span style={{ color: "#00f2fe", fontSize: 14 }}>{colorItem.sales} шт.</span>
                    </div>
                  </div>
                ))}
                {(!detailedData.colors || detailedData.colors.length === 0) && (
                  <div style={{ color: "#ccc", fontSize: 12, textAlign: "center", padding: 10 }}>
                    Нет данных о продажах по цветам
                  </div>
                )}
              </div>
            </div>

            {/* Популярные размеры */}
            <div>
              <div style={{ 
                color: color, 
                fontWeight: "bold", 
                marginBottom: 15,
                fontSize: 16
              }}>
                📏 Популярные размеры ({detailedData.totalSizes} всего)
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {detailedData.sizes?.map((sizeItem, index) => (
                  <div key={index} style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    background: "rgba(255,255,255,0.05)",
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.1)"
                  }}>
                    <span style={{ color: "#fff", fontSize: 14 }}>{sizeItem.size}</span>
                    <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
                      <span style={{ color: "#a855f7", fontSize: 14 }}>{sizeItem.sales} шт.</span>
                    </div>
                  </div>
                ))}
                {(!detailedData.sizes || detailedData.sizes.length === 0) && (
                  <div style={{ color: "#ccc", fontSize: 12, textAlign: "center", padding: 10 }}>
                    Нет данных о продажах по размерам
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Состояние загрузки */}
      {loading && (
        <div style={{ 
          padding: 20, 
          textAlign: "center",
          color: color
        }}>
          📥 Загрузка деталей артикула...
        </div>
      )}
    </div>
  );
}

// Базовые компоненты
function NeonCard({ title, color, children, style }) {
  return (
    <div style={{
      background: "rgba(42, 42, 61, 0.7)",
      padding: 25,
      borderRadius: 15,
      backdropFilter: "blur(10px)",
      border: `1px solid ${color}`,
      boxShadow: `0 0 30px ${color}33`,
      position: "relative",
      overflow: "hidden",
      ...style
    }}>
      <h3 style={{
        color: color,
        marginBottom: 20,
        fontSize: 20,
        fontWeight: "bold",
        textShadow: `0 0 10px ${color}`,
        textAlign: "center"
      }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

function MetricCard({ title, value, icon, color }) {
  return (
    <div style={{
      background: "rgba(42, 42, 61, 0.7)",
      padding: "25px",
      borderRadius: "15px",
      textAlign: "center",
      backdropFilter: "blur(10px)",
      border: `1px solid ${color}`,
      boxShadow: `0 0 20px ${color}33`,
      transition: "all 0.3s ease",
      position: "relative",
      overflow: "hidden"
    }}>
      <div style={{ 
        fontSize: "32px", 
        marginBottom: "15px",
        filter: `drop-shadow(0 0 10px ${color})`
      }}>
        {icon}
      </div>
      <div style={{ 
        fontSize: "14px", 
        color: "#ccc", 
        marginBottom: "12px",
        fontWeight: "500"
      }}>
        {title}
      </div>
      <div style={{ 
        fontSize: "28px", 
        fontWeight: "bold", 
        background: `linear-gradient(45deg, ${color}, ${color}dd)`,
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        filter: `drop-shadow(0 0 8px ${color}88)`
      }}>
        {value}
      </div>
    </div>
  );
}

function TopItem({ rank, article, value, label, formatValue, color }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "12px 0",
      borderBottom: "1px solid rgba(255,255,255,0.1)",
      position: "relative",
      zIndex: 2
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
        <div style={{
          width: 30,
          height: 30,
          borderRadius: "50%",
          background: color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: "bold",
          fontSize: 14,
          boxShadow: `0 0 10px ${color}`
        }}>
          {rank}
        </div>
        <span style={{ 
          color: "#fff", 
          fontWeight: "500",
          fontSize: 14
        }}>
          {article}
        </span>
      </div>
      <div style={{ 
        color: color, 
        fontWeight: "bold",
        fontSize: 16,
        textShadow: `0 0 5px ${color}`
      }}>
        {formatValue ? formatValue(value) : value} <span style={{ fontSize: 12, opacity: 0.8 }}>{label}</span>
      </div>
    </div>
  );
}