import React, { useEffect, useState, useMemo, useCallback } from "react";
import { fetchRoots } from "../api";

// Хук для избранного
const useFavorites = () => {
  const [favorites, setFavorites] = useState(new Set());

  useEffect(() => {
    const saved = localStorage.getItem('stock-favorites');
    if (saved) {
      setFavorites(new Set(JSON.parse(saved)));
    }
  }, []);

  const toggleFavorite = useCallback((article) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(article)) {
      newFavorites.delete(article);
    } else {
      newFavorites.add(article);
    }
    setFavorites(newFavorites);
    localStorage.setItem('stock-favorites', JSON.stringify([...newFavorites]));
  }, [favorites]);

  const isFavorite = useCallback((article) => favorites.has(article), [favorites]);

  return { favorites: [...favorites], toggleFavorite, isFavorite };
};

// Упрощенный компонент кнопки избранного
const FavoriteButton = React.memo(({ isFavorite, onClick }) => {
  return (
    <button
      className={`favorite-btn ${isFavorite ? 'active' : ''}`}
      onClick={onClick}
    >
      {isFavorite ? '★' : '☆'}
    </button>
  );
});

// Компонент изображения товара - УПРОЩЕННАЯ ВЕРСИЯ
const ProductImage = React.memo(({ article, className }) => {
  const [imageUrl, setImageUrl] = useState(null);

  useEffect(() => {
    // Пробуем загрузить изображение напрямую
    const formats = ['jpeg', 'jpg', 'png', 'webp'];
    
    const tryLoadImage = () => {
      for (const format of formats) {
        const testUrl = `/images/${article}.${format}`;
        const img = new Image();
        img.onload = () => {
          console.log(`✅ Изображение найдено: ${testUrl}`);
          setImageUrl(testUrl);
        };
        img.onerror = () => {
          console.log(`❌ Изображение не найдено: ${testUrl}`);
        };
        img.src = testUrl;
      }
    };

    tryLoadImage();
  }, [article]);

  // Если изображение найдено, показываем его
  if (imageUrl) {
    return (
      <div className={`product-image loaded ${className}`}>
        <img 
          src={imageUrl}
          alt={article}
          loading="lazy"
          onError={(e) => {
            console.log(`❌ Ошибка загрузки изображения: ${imageUrl}`);
            e.target.style.display = 'none';
          }}
        />
      </div>
    );
  }

  // Если изображение не найдено, показываем заглушку
  return (
    <div className={`product-image placeholder ${className}`}>
      <div className="image-placeholder">📦</div>
    </div>
  );
});

// Упрощенный компонент визуализации данных
const StockVisualization = React.memo(({ stock, sales }) => {
  const stockPercentage = Math.min((stock / 100) * 100, 100);
  const salesPercentage = Math.min((sales / 50) * 100, 100);
  
  const stockColor = stock < 10 ? '#ff4444' : stock < 30 ? '#ffaa00' : '#44ff44';
  const salesColor = sales > 30 ? '#ff2288' : sales > 15 ? '#387ef0' : '#888888';

  return (
    <div className="visualization">
      <div className="bar-container">
        <span>📦</span>
        <div className="bar-background">
          <div 
            className="bar-fill"
            style={{ 
              width: `${stockPercentage}%`,
              backgroundColor: stockColor
            }}
          ></div>
        </div>
        <span className="bar-value">{stock}</span>
      </div>
      
      <div className="bar-container">
        <span>💰</span>
        <div className="bar-background">
          <div 
            className="bar-fill"
            style={{ 
              width: `${salesPercentage}%`,
              backgroundColor: salesColor
            }}
          ></div>
        </div>
        <span className="bar-value">{sales}</span>
      </div>
    </div>
  );
});

// Упрощенный компонент карточки статистики
const StatCard = React.memo(({ icon, value, label, color }) => {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-header">
        <span className="stat-icon">{icon}</span>
      </div>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
});

// Компонент дашборда
const Dashboard = React.memo(({ filteredRoots }) => {
  const stats = useMemo(() => {
    const totalStock = filteredRoots.reduce((sum, r) => sum + r.stock_sum, 0);
    const totalSales = filteredRoots.reduce((sum, r) => sum + r.weekly_sales_sum, 0);
    
    return {
      totalItems: filteredRoots.length,
      totalStock,
      totalSales,
      lowStock: filteredRoots.filter(r => r.stock_sum < 10).length,
      highSales: filteredRoots.filter(r => r.weekly_sales_sum > 20).length,
      zeroStock: filteredRoots.filter(r => r.stock_sum === 0).length,
    };
  }, [filteredRoots]);

  return (
    <div className="dashboard">
      <StatCard 
        icon="📦" 
        value={stats.totalItems} 
        label="Всего артикулов"
        color="blue"
      />
      <StatCard 
        icon="🔄" 
        value={stats.totalStock} 
        label="Общий остаток"
        color="green"
      />
      <StatCard 
        icon="⚠️" 
        value={stats.lowStock} 
        label="Мало остатков"
        color="orange"
      />
      <StatCard 
        icon="🔥" 
        value={stats.highSales} 
        label="Хиты продаж"
        color="red"
      />
      <StatCard 
        icon="❌" 
        value={stats.zeroStock} 
        label="Нет в наличии"
        color="gray"
      />
    </div>
  );
});

// Компонент поиска
const SearchBar = React.memo(({ value, onChange }) => {
  return (
    <div className="search-container">
      <div className="search-input-wrapper">
        <input
          type="text"
          placeholder="Поиск по артикулу..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="search-input"
        />
        {value && (
          <button className="clear-button" onClick={() => onChange('')}>
            ×
          </button>
        )}
        <div className="search-icon">🔍</div>
      </div>
    </div>
  );
});

// Карточка товара
const ProductCard = React.memo(({ root, onSelectArticle, toggleFavorite, isFavorite }) => {
  const handleClick = useCallback(() => {
    onSelectArticle(root.root_article);
  }, [onSelectArticle, root.root_article]);

  const handleFavoriteClick = useCallback((e) => {
    e.stopPropagation();
    toggleFavorite(root.root_article);
  }, [toggleFavorite, root.root_article]);

  return (
    <div 
      className="card"
      onClick={handleClick}
    >
      <FavoriteButton
        isFavorite={isFavorite(root.root_article)}
        onClick={handleFavoriteClick}
      />
      
      <ProductImage 
        article={root.root_article}
        className="card-image"
      />
      
      <div className="card-content">
        <strong className="article">{root.root_article}</strong>
        <StockVisualization 
          stock={root.stock_sum} 
          sales={root.weekly_sales_sum} 
        />
      </div>
    </div>
  );
});

// Основной компонент
export default function StocksPage({ onSelectArticle }) {
  const [roots, setRoots] = useState([]);
  const [filteredRoots, setFilteredRoots] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState('grid');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const { favorites, toggleFavorite, isFavorite } = useFavorites();

  const [showFavorites, setShowFavorites] = useState(false);

  useEffect(() => {
    const loadRoots = async () => {
      try {
        setLoading(true);
        setError(null);
        const API_KEY = "eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjUwOTA0djEiLCJ0eXAiOiJKV1QifQ.eyJlbnQiOjEsImV4cCI6MTc3NTc2MzkyNiwiaWQiOiIwMTk5YzdlZS05NjQ5LTc3MDAtOTBmZS0zMjFkNzA4MjIzYWUiLCJpaWQiOjQwMzI5MjQsIm9pZCI6NTM2ODgsInMiOjgyMzYsInNpZCI6IjJjMGIwOTQ3LTdmOTAtNTQ4ZC05MjAwLWI2ZTQ2NWY4Njg2YSIsInQiOmZhbHNlLCJ1aWQiOjQwMzI5MjR9.d9MSbU6xiG4LxKt3mYil7voWt8LPFCUxSgDnIL6MuTQOs0Meo2TuUJaqBMRWs9Gyk8FkMxOAvLum0b7Yj2TOKQ";
        const data = await fetchRoots(API_KEY);
        setRoots(data);
        setFilteredRoots(data);
      } catch (err) {
        console.error(err);
        setError("Не удалось загрузить данные");
      } finally {
        setLoading(false);
      }
    };

    loadRoots();
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredRoots(roots);
    } else {
      const filtered = roots.filter(root =>
        root.root_article.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredRoots(filtered);
    }
  }, [searchTerm, roots]);

  const displayRoots = showFavorites 
    ? filteredRoots.filter(r => isFavorite(r.root_article))
    : filteredRoots;

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Загрузка данных...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Попробовать снова
        </button>
      </div>
    );
  }

  return (
    <div className="stocks-page">
      <header className="page-header">
        <h2>Остатки по рутам</h2>
        <div className="view-controls">
          <button 
            className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            ▦ Сетка
          </button>
          <button 
            className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            ☰ Список
          </button>
          <button 
            className={`favorites-toggle ${showFavorites ? 'active' : ''}`}
            onClick={() => setShowFavorites(!showFavorites)}
          >
            {showFavorites ? '★ Все товары' : `★ Избранные (${favorites.length})`}
          </button>
        </div>
      </header>

      <Dashboard filteredRoots={filteredRoots} />

      <div className="controls-row">
        <SearchBar value={searchTerm} onChange={setSearchTerm} />
      </div>

      {filteredRoots.length === 0 && roots.length > 0 && (
        <div className="no-results">
          <p>Ничего не найдено по запросу "{searchTerm}"</p>
        </div>
      )}

      <div className={`items-grid ${viewMode}`}>
        {displayRoots.map((r) => (
          <ProductCard
            key={r.root_article}
            root={r}
            onSelectArticle={onSelectArticle}
            toggleFavorite={toggleFavorite}
            isFavorite={isFavorite}
          />
        ))}
      </div>

      <style jsx>{`
        .stocks-page {
          padding: 20px;
          max-width: 1200px;
          margin: 0 auto;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          flex-wrap: wrap;
          gap: 10px;
        }

        .page-header h2 {
          font-family: 'Segoe UI', Tahoma, sans-serif;
          margin: 0;
          color: white;
        }

        .view-controls {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .view-btn, .favorites-toggle {
          padding: 6px 12px;
          border: 1px solid #333;
          background: #1a1a1a;
          color: white;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Segoe UI', Tahoma, sans-serif;
          font-size: 14px;
        }

        .view-btn.active, .favorites-toggle.active {
          background: #ff2288;
          border-color: #ff2288;
        }

        .view-btn:hover, .favorites-toggle:hover {
          background: #333;
        }

        .controls-row {
          margin: 20px 0;
        }

        /* Дашборд */
        .dashboard {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 10px;
          margin: 20px 0;
        }

        .stat-card {
          background: #2a2a2a;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #333;
          transition: all 0.2s ease;
        }

        .stat-card:hover {
          border-color: #555;
        }

        .stat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 6px;
        }

        .stat-icon {
          font-size: 16px;
        }

        .stat-value {
          font-size: 20px;
          font-weight: bold;
          display: block;
          color: white;
        }

        .stat-label {
          font-size: 11px;
          color: #888;
          margin-top: 2px;
        }

        /* Сетка товаров */
        .items-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 20px;
        }

        .items-grid.list {
          flex-direction: column;
        }

        .items-grid.list .card {
          width: 100%;
          height: 80px;
          flex-direction: row;
          align-items: center;
        }

        .items-grid.list .card-image {
          width: 60px;
          height: 60px;
          margin: 0 15px;
        }

        .items-grid.list .card-content {
          flex-direction: row;
          align-items: center;
          gap: 15px;
          padding: 10px;
          flex: 1;
        }

        .items-grid.list .visualization {
          flex: 1;
          max-width: 250px;
        }

        /* Карточка товара */
        .card {
          width: 160px;
          height: 200px;
          background: #1a1a1a;
          overflow: hidden;
          border-radius: 8px;
          border: 1px solid #333;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          position: relative;
          transition: all 0.2s ease;
          animation: cardAppear 0.4s ease-out forwards;
        }

        .card:hover {
          border-color: #ff2288;
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(255, 34, 136, 0.2);
        }

        @keyframes cardAppear {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Изображение товара */
        .product-image {
          width: 100%;
          height: 500px;
          background: #2a2a2a;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          position: relative;
        }

        .product-image.loaded img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }

        .card:hover .product-image.loaded img {
          transform: scale(1.05);
        }

        .image-placeholder {
          font-size: 32px;
          color: #666;
        }

        .product-image.placeholder .image-placeholder {
          animation: pulse 1.5s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }

        .card .card-content {
          padding: 10px;
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          color: #fff;
          font-family: 'Segoe UI', Tahoma, sans-serif;
        }

        .article {
          font-size: 12px;
          text-align: center;
          word-break: break-all;
          margin-bottom: 8px;
          line-height: 1.2;
        }

        /* Кнопка избранного */
        .favorite-btn {
          position: absolute;
          top: 6px;
          right: 6px;
          background: rgba(0, 0, 0, 0.8);
          border: none;
          border-radius: 50%;
          width: 28px;
          height: 28px;
          color: #888;
          cursor: pointer;
          font-size: 16px;
          z-index: 10;
          transition: all 0.2s ease;
        }

        .favorite-btn.active {
          color: #ffd700;
        }

        .favorite-btn:hover {
          background: rgba(255, 34, 136, 0.3);
        }

        /* Визуализация */
        .visualization {
          width: 100%;
        }

        .bar-container {
          display: flex;
          align-items: center;
          margin: 3px 0;
          font-size: 11px;
        }

        .bar-background {
          flex: 1;
          height: 4px;
          background: #333;
          border-radius: 2px;
          margin: 0 6px;
          overflow: hidden;
        }

        .bar-fill {
          height: 100%;
          border-radius: 2px;
          transition: width 0.3s ease;
        }

        .bar-value {
          min-width: 18px;
          text-align: right;
          font-weight: bold;
          color: white;
          font-size: 10px;
        }

        /* Поиск */
        .search-container {
          position: relative;
          max-width: 400px;
          margin: 20px 0;
        }

        .search-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .search-input {
          width: 100%;
          padding: 10px 40px 10px 12px;
          font-size: 14px;
          background: #2a2a2a;
          border: 1px solid #333;
          border-radius: 20px;
          color: white;
          font-family: 'Segoe UI', Tahoma, sans-serif;
          outline: none;
          transition: all 0.2s ease;
        }

        .search-input:focus {
          border-color: #ff2288;
          box-shadow: 0 0 0 2px rgba(255, 34, 136, 0.2);
        }

        .search-input::placeholder {
          color: #666;
        }

        .search-icon {
          position: absolute;
          right: 12px;
          color: #666;
          pointer-events: none;
        }

        .clear-button {
          position: absolute;
          right: 35px;
          background: none;
          border: none;
          color: #666;
          cursor: pointer;
          padding: 2px;
          border-radius: 50%;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
          font-size: 16px;
        }

        .clear-button:hover {
          background: rgba(255, 34, 136, 0.2);
          color: #ff2288;
        }

        /* Сообщения */
        .no-results {
          text-align: center;
          padding: 30px 20px;
          color: #888;
          font-family: 'Segoe UI', Tahoma, sans-serif;
        }

        .loading-container, .error-container {
          text-align: center;
          padding: 40px 20px;
          color: white;
          font-family: 'Segoe UI', Tahoma, sans-serif;
        }

        .loading-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #333;
          border-top: 3px solid #ff2288;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 15px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}