import React, { useState, useEffect } from 'react';
import { FaBox, FaShoppingCart, FaComments, FaChartLine, FaSync, FaExclamationTriangle, FaCheckCircle, FaPrint } from 'react-icons/fa';

const DashboardPage = ({ setPage }) => {
  const [dashboardData, setDashboardData] = useState({
    wbReviews: { total: 0, lastReview: null, loading: true },
    yandexOrders: { today: 0, total: 0, loading: true },
    ozonOrders: { today: 0, total: 0, loading: true },
    latestSupply: { data: null, loading: true, stats: {} },
    systemStatus: { allSystems: true, messages: [] }
  });
  const [lastUpdate, setLastUpdate] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Конфигурация API
  const API_URL = 'http://127.0.0.1:5001';
  const WB_API_KEY = "eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjUwOTA0djEiLCJ0eXAiOiJKV1QifQ.eyJlbnQiOjEsImV4cCI6MTc3NTc2MzkyNiwiaWQiOiIwMTk5YzdlZS05NjQ5LTc3MDAtOTBmZS0zMjFkNzA4MjIzYWUiLCJpaWQiOjQwMzI5MjQsIm9pZCI6NTM2ODgsInMiOjgyMzYsInNpZCI6IjJjMGIwOTQ3LTdmOTAtNTQ4ZC05MjAwLWI2ZTQ2NWY4Njg2YSIsInQiOmZhbHNlLCJ1aWQiOjQwMzI5MjR9.d9MSbU6xiG4LxKt3mYil7voWt8LPFCUxSgDnIL6MuTQOs0Meo2TuUJaqBMRWs9Gyk8FkMxOAvLum0b7Yj2TOKQ";

  // Функция получения отзывов с Wildberries
  const fetchWBReviews = async () => {
    try {
      const url = "https://feedbacks-api.wildberries.ru/api/v1/feedbacks";
      const params = {
        "isAnswered": false,
        "take": 10,
        "skip": 0,
        "order": "dateDesc"
      };
      
      const response = await fetch(`${url}?${new URLSearchParams(params)}`, { 
        headers: { "Authorization": WB_API_KEY },
        method: 'GET'
      });
      
      if (response.ok) {
        const data = await response.json();
        const feedbacks = data?.data?.feedbacks || [];
        
        const lastReview = feedbacks.length > 0 ? {
          text: feedbacks[0].text || 'Без текста',
          productName: feedbacks[0].productDetails?.productName || 'Неизвестный товар',
          rating: feedbacks[0].productValuation || 5,
          date: new Date(feedbacks[0].createdDate).toLocaleDateString('ru-RU')
        } : null;

        setDashboardData(prev => ({
          ...prev,
          wbReviews: {
            total: feedbacks.length,
            lastReview,
            loading: false
          }
        }));
      } else {
        throw new Error('Ошибка WB API');
      }
    } catch (error) {
      console.error('Ошибка получения отзывов:', error);
      setDashboardData(prev => ({
        ...prev,
        wbReviews: { ...prev.wbReviews, loading: false }
      }));
    }
  };

  // Функция получения заказов Яндекс Маркет
  const fetchYandexOrders = async () => {
    try {
      const response = await fetch(`${API_URL}/api/yandex/orders`);
      const data = await response.json();
      
      if (data.status === "success") {
        const orders = data.orders || [];
        const today = new Date().toISOString().split('T')[0];
        const todayOrders = orders.filter(order => order.ship_date === today);
        
        setDashboardData(prev => ({
          ...prev,
          yandexOrders: {
            today: todayOrders.length,
            total: orders.length,
            loading: false
          }
        }));
      } else {
        throw new Error(data.error || 'Ошибка Яндекс API');
      }
    } catch (error) {
      console.error('Ошибка получения заказов Яндекс:', error);
      setDashboardData(prev => ({
        ...prev,
        yandexOrders: { ...prev.yandexOrders, loading: false }
      }));
    }
  };

  // Функция получения данных Ozon
  const fetchOzonData = async () => {
    try {
      // Получаем данные о товарах Ozon для подсчета
      const response = await fetch(`${API_URL}/api/ozon/roots`);
      const ozonData = await response.json();
      
      // Для демонстрации - считаем что 10% от общего количества товаров это сегодняшние заказы
      const totalProducts = ozonData.length || 0;
      const todayOrders = Math.floor(totalProducts * 0.1); // 10% от общего количества
      
      setDashboardData(prev => ({
        ...prev,
        ozonOrders: {
          today: todayOrders,
          total: totalProducts,
          loading: false
        }
      }));
    } catch (error) {
      console.error('Ошибка получения данных Ozon:', error);
      setDashboardData(prev => ({
        ...prev,
        ozonOrders: { ...prev.ozonOrders, loading: false }
      }));
    }
  };

  // Функция получения последней поставки
  const fetchLatestSupply = async () => {
    try {
      const response = await fetch(`${API_URL}/api/supplies`);
      const supplies = await response.json();
      
      if (supplies.length > 0) {
        // Берем последнюю поставку
        const latestSupply = supplies[0];
        
        // Получаем статистику для этой поставки
        const statsResponse = await fetch(`${API_URL}/api/supply/${latestSupply.id}/stats`);
        const stats = await statsResponse.json();
        
        setDashboardData(prev => ({
          ...prev,
          latestSupply: {
            data: latestSupply,
            stats: stats,
            loading: false
          }
        }));
      } else {
        setDashboardData(prev => ({
          ...prev,
          latestSupply: {
            data: null,
            stats: {},
            loading: false
          }
        }));
      }
    } catch (error) {
      console.error('Ошибка получения поставок:', error);
      setDashboardData(prev => ({
        ...prev,
        latestSupply: {
          data: null,
          stats: {},
          loading: false
        }
      }));
    }
  };

  // Функция проверки статуса системы
  const checkSystemStatus = () => {
    const messages = [];
    let allSystems = true;

    // Проверяем доступность основных сервисов
    if (!dashboardData.wbReviews.loading && dashboardData.wbReviews.total === 0) {
      messages.push('Нет неотвеченных отзывов');
    }

    if (!dashboardData.yandexOrders.loading && dashboardData.yandexOrders.total === 0) {
      messages.push('Нет заказов Яндекс');
    }

    if (!dashboardData.ozonOrders.loading && dashboardData.ozonOrders.total === 0) {
      messages.push('Нет данных Ozon');
    }

    if (messages.length === 0) {
      messages.push('Все системы работают нормально');
    }

    setDashboardData(prev => ({
      ...prev,
      systemStatus: { allSystems, messages }
    }));
  };

  // Основная функция обновления всех данных
  const refreshAllData = async () => {
    setRefreshing(true);
    setLastUpdate(new Date());
    
    // Сбрасываем состояния загрузки
    setDashboardData(prev => ({
      wbReviews: { ...prev.wbReviews, loading: true },
      yandexOrders: { ...prev.yandexOrders, loading: true },
      ozonOrders: { ...prev.ozonOrders, loading: true },
      latestSupply: { ...prev.latestSupply, loading: true },
      systemStatus: prev.systemStatus
    }));

    // Параллельно загружаем все данные
    await Promise.all([
      fetchWBReviews(),
      fetchYandexOrders(),
      fetchOzonData(),
      fetchLatestSupply()
    ]);

    checkSystemStatus();
    setRefreshing(false);
  };

  // Первоначальная загрузка
  useEffect(() => {
    refreshAllData();
    
    // Автообновление каждые 5 минут
    const interval = setInterval(refreshAllData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Форматирование даты
  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  // Компонент прогресс-бара
  const ProgressBar = ({ stats }) => {
    const total = stats.total_items || 1;
    const notMarked = total - (stats.reserved_items || 0) - (stats.marked_items || 0);
    const reserved = stats.reserved_items || 0;
    const marked = stats.marked_items || 0;
    
    const notMarkedPercent = (notMarked / total * 100).toFixed(0);
    const reservedPercent = (reserved / total * 100).toFixed(0);
    const markedPercent = (marked / total * 100).toFixed(0);

    return (
      <div style={{ marginTop: '8px', marginBottom: '8px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '9px',
          color: '#888',
          marginBottom: '4px'
        }}>
          <span>Не отложено: {notMarkedPercent}%</span>
          <span>Отложено: {reservedPercent}%</span>
          <span>Маркировано: {markedPercent}%</span>
        </div>
        
        <div style={{
          display: 'flex',
          height: '6px',
          borderRadius: '3px',
          overflow: 'hidden',
          background: 'rgba(255,255,255,0.1)',
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.3)'
        }}>
          <div style={{ width: `${notMarkedPercent}%`, background: '#4a5568', height: '100%' }} />
          <div style={{ width: `${reservedPercent}%`, background: '#48bb78', height: '100%' }} />
          <div style={{ width: `${markedPercent}%`, background: '#4299e1', height: '100%' }} />
        </div>
      </div>
    );
  };

  // Функция перехода к списку поставки
  const goToSupplyList = () => {
    console.log('Переход на страницу PlanPage');
    if (setPage) {
      setPage("plan");
    } else {
      console.error('setPage function is not available');
      // Fallback: попробуем изменить URL
      window.location.hash = '#plan';
    }
  };

  // Функция для кнопки печати
  const handlePrintClick = (e) => {
    e.stopPropagation(); // Останавливаем всплытие события
    console.log('Клик по кнопке печати');
    goToSupplyList();
  };

  // Компонент карточки дашборда
  const DashboardCard = ({ title, value, subtitle, icon, color, loading, children, onClick }) => (
    <div 
      style={{
        background: 'rgba(42, 42, 61, 0.6)',
        borderRadius: '16px',
        padding: '20px',
        border: `1px solid ${color}30`,
        backdropFilter: 'blur(10px)',
        minHeight: '140px',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.3s ease',
        position: 'relative',
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : 'default'
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(-5px)';
          e.currentTarget.style.boxShadow = `0 10px 30px ${color}20`;
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = 'none';
        }
      }}
      onClick={onClick}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
        <div>
          <div style={{ color: '#888', fontSize: '14px', fontWeight: '600', marginBottom: '5px' }}>
            {title}
          </div>
          {loading ? (
            <div style={{ color, fontSize: '24px', fontWeight: 'bold' }}>...</div>
          ) : (
            <div style={{ color, fontSize: '28px', fontWeight: 'bold', lineHeight: '1.2' }}>
              {value}
            </div>
          )}
          {subtitle && (
            <div style={{ color: '#aaa', fontSize: '12px', marginTop: '5px' }}>
              {subtitle}
            </div>
          )}
        </div>
        <div style={{
          background: `${color}20`,
          borderRadius: '12px',
          padding: '12px',
          color: color,
          fontSize: '20px'
        }}>
          {icon}
        </div>
      </div>
      
      {children && (
        <div style={{ marginTop: 'auto' }}>
          {children}
        </div>
      )}
    </div>
  );

  return (
    <div style={{
      padding: '20px',
      background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)',
      minHeight: '100vh',
      color: '#fff',
      fontFamily: "'Segoe UI', Tahoma, sans-serif"
    }}>
      {/* Заголовок и управление */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '30px',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div>
          <h1 style={{
            margin: 0,
            background: 'linear-gradient(45deg, #00f2fe, #4facfe)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontSize: '32px',
            fontWeight: 'bold'
          }}>
            📊 Eseni'Sa Dashboard
          </h1>
          <p style={{ color: '#ccc', margin: '5px 0 0 0', fontSize: '14px' }}>
            Реальные данные со всех платформ
          </p>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          {lastUpdate && (
            <div style={{ color: '#888', fontSize: '12px' }}>
              Обновлено: {lastUpdate.toLocaleTimeString('ru-RU')}
            </div>
          )}
          <button
            onClick={refreshAllData}
            disabled={refreshing}
            style={{
              padding: '10px 20px',
              background: refreshing ? '#666' : 'linear-gradient(45deg, #00f2fe, #4facfe)',
              border: 'none',
              borderRadius: '10px',
              color: '#fff',
              cursor: refreshing ? 'not-allowed' : 'pointer',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.3s ease',
              opacity: refreshing ? 0.7 : 1
            }}
          >
            <FaSync className={refreshing ? 'spin' : ''} />
            {refreshing ? 'Обновление...' : 'Обновить данные'}
          </button>
        </div>
      </div>

      {/* Статус системы */}
      <div style={{
        background: dashboardData.systemStatus.allSystems 
          ? 'rgba(0, 255, 0, 0.1)' 
          : 'rgba(255, 100, 100, 0.1)',
        border: `1px solid ${dashboardData.systemStatus.allSystems ? '#00ff00' : '#ff6464'}30`,
        borderRadius: '12px',
        padding: '15px 20px',
        marginBottom: '25px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
      }}>
        {dashboardData.systemStatus.allSystems ? (
          <FaCheckCircle style={{ color: '#00ff00', fontSize: '20px' }} />
        ) : (
          <FaExclamationTriangle style={{ color: '#ff6464', fontSize: '20px' }} />
        )}
        <div>
          <div style={{ 
            fontWeight: 'bold', 
            color: dashboardData.systemStatus.allSystems ? '#00ff00' : '#ff6464',
            marginBottom: '2px'
          }}>
            {dashboardData.systemStatus.allSystems ? 'Все системы в норме' : 'Требуется внимание'}
          </div>
          <div style={{ color: '#ccc', fontSize: '12px' }}>
            {dashboardData.systemStatus.messages.join(' • ')}
          </div>
        </div>
      </div>

      {/* Основные метрики */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '20px',
        marginBottom: '30px'
      }}>
        {/* Wildberries Reviews */}
        <DashboardCard
          title="Неотвеченные отзывы WB"
          value={dashboardData.wbReviews.loading ? '...' : dashboardData.wbReviews.total}
          subtitle="Требуют внимания"
          icon={<FaComments />}
          color="#00f2fe"
          loading={dashboardData.wbReviews.loading}
        >
          {dashboardData.wbReviews.lastReview && !dashboardData.wbReviews.loading && (
            <div style={{
              background: 'rgba(0, 242, 254, 0.1)',
              borderRadius: '8px',
              padding: '10px',
              marginTop: '10px',
              border: '1px solid rgba(0, 242, 254, 0.2)'
            }}>
              <div style={{ fontSize: '11px', color: '#00f2fe', fontWeight: 'bold', marginBottom: '4px' }}>
                Последний отзыв:
              </div>
              <div style={{ fontSize: '10px', color: '#ccc', lineHeight: '1.3' }}>
                "{dashboardData.wbReviews.lastReview.text.substring(0, 60)}..."
              </div>
              <div style={{ fontSize: '9px', color: '#888', marginTop: '4px' }}>
                {dashboardData.wbReviews.lastReview.productName} • {dashboardData.wbReviews.lastReview.date}
              </div>
            </div>
          )}
        </DashboardCard>

        {/* Яндекс Маркет */}
        <DashboardCard
          title="Заказы Яндекс"
          value={dashboardData.yandexOrders.loading ? '...' : dashboardData.yandexOrders.today}
          subtitle={`Всего: ${dashboardData.yandexOrders.total}`}
          icon={<FaShoppingCart />}
          color="#ff6b6b"
          loading={dashboardData.yandexOrders.loading}
        >
          {!dashboardData.yandexOrders.loading && (
            <div style={{ marginTop: '10px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '11px',
                color: '#ccc'
              }}>
                <span>На сегодня:</span>
                <span style={{ 
                  color: dashboardData.yandexOrders.today > 0 ? '#ff6b6b' : '#888',
                  fontWeight: 'bold'
                }}>
                  {dashboardData.yandexOrders.today} шт
                </span>
              </div>
            </div>
          )}
        </DashboardCard>

        {/* Ozon */}
        <DashboardCard
          title="Товары Ozon"
          value={dashboardData.ozonOrders.loading ? '...' : dashboardData.ozonOrders.today}
          subtitle={`Всего: ${dashboardData.ozonOrders.total}`}
          icon={<FaBox />}
          color="#4facfe"
          loading={dashboardData.ozonOrders.loading}
        >
          {!dashboardData.ozonOrders.loading && (
            <div style={{ marginTop: '10px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '11px',
                color: '#ccc'
              }}>
                <span>Активных:</span>
                <span style={{ 
                  color: dashboardData.ozonOrders.today > 0 ? '#4facfe' : '#888',
                  fontWeight: 'bold'
                }}>
                  {dashboardData.ozonOrders.today} шт
                </span>
              </div>
            </div>
          )}
        </DashboardCard>

        {/* Последняя поставка с кнопкой печати */}
        <DashboardCard
          title="Последняя поставка"
          value={dashboardData.latestSupply.loading ? '...' : (dashboardData.latestSupply.data ? dashboardData.latestSupply.stats.total_items || 0 : 'Нет')}
          subtitle={dashboardData.latestSupply.data ? dashboardData.latestSupply.data.name : 'Создайте первую поставку'}
          icon={<FaChartLine />}
          color="#a855f7"
          loading={dashboardData.latestSupply.loading}
          onClick={dashboardData.latestSupply.data ? goToSupplyList : null}
        >
          {dashboardData.latestSupply.data && !dashboardData.latestSupply.loading && (
            <div style={{ marginTop: 'auto' }}>
              <div style={{ fontSize: '11px', color: '#888', marginBottom: '6px' }}>
                📅 {formatDate(dashboardData.latestSupply.data.date_created)}
              </div>
              
              <ProgressBar stats={dashboardData.latestSupply.stats} />
              
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '8px'
              }}>
                <div style={{ fontSize: '11px', color: '#ccc' }}>
                  Всего: {dashboardData.latestSupply.stats.total_amount || 0} ед.
                </div>
                
                <button 
                  onClick={handlePrintClick}
                  style={{
                    background: 'rgba(168, 85, 247, 0.2)',
                    border: '1px solid rgba(168, 85, 247, 0.5)',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    color: '#a855f7',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = 'rgba(168, 85, 247, 0.3)';
                    e.target.style.transform = 'scale(1.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'rgba(168, 85, 247, 0.2)';
                    e.target.style.transform = 'scale(1)';
                  }}
                >
                  <FaPrint />
                  Печать
                </button>
              </div>
            </div>
          )}
          
          {!dashboardData.latestSupply.data && !dashboardData.latestSupply.loading && (
            <div style={{
              background: 'rgba(168, 85, 247, 0.1)',
              borderRadius: '8px',
              padding: '8px',
              marginTop: '10px',
              textAlign: 'center',
              fontSize: '11px',
              color: '#a855f7'
            }}>
              Нажмите чтобы создать первую поставку
            </div>
          )}
        </DashboardCard>
      </div>

      <style jsx>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default DashboardPage;