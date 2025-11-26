import React, { useState, useEffect } from "react";
import { useSpring, animated, config } from '@react-spring/web';
import { FaBarcode, FaHome } from "react-icons/fa";
import { TbBuildingWarehouse } from "react-icons/tb";
import { AiOutlineThunderbolt } from "react-icons/ai";
import { FaBox, FaList, FaChartBar, FaShoppingCart, FaChevronRight, FaShippingFast } from "react-icons/fa";

// Оптимизированный компонент кнопки с анимациями
const AnimatedSidebarButton = ({ icon, label, active, onClick, collapsed, neonColor, delay = 0 }) => {
  const [isHovered, setIsHovered] = useState(false);

  const buttonSpring = useSpring({
    transform: isHovered ? 'translateX(5px)' : 'translateX(0px)',
    background: active 
      ? `linear-gradient(45deg, ${neonColor}30, ${neonColor}15)`
      : isHovered
      ? `linear-gradient(45deg, ${neonColor}15, transparent)`
      : 'rgba(42, 42, 61, 0.4)',
    borderColor: active ? `${neonColor}60` : isHovered ? `${neonColor}40` : 'transparent',
    boxShadow: active
      ? `0 0 20px ${neonColor}30, inset 0 0 10px ${neonColor}15`
      : isHovered
      ? `0 0 15px ${neonColor}20`
      : 'none',
    config: config.stiff
  });

  const iconSpring = useSpring({
    color: active ? neonColor : isHovered ? neonColor : '#fff',
    filter: active ? `drop-shadow(0 0 6px ${neonColor})` : 'none',
    config: config.stiff
  });

  const textSpring = useSpring({
    color: active ? neonColor : isHovered ? neonColor : '#fff',
    textShadow: active ? `0 0 6px ${neonColor}80` : 'none',
    fontWeight: active ? 600 : 500,
    config: config.stiff
  });

  return (
    <animated.div
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: collapsed ? 0 : 12,
        padding: collapsed ? "12px 0" : "12px 12px",
        borderRadius: 10,
        cursor: "pointer",
        justifyContent: collapsed ? "center" : "flex-start",
        fontWeight: 500,
        fontSize: 14,
        position: "relative",
        backdropFilter: "blur(10px)",
        minHeight: "40px",
        marginBottom: 2,
        border: '1px solid',
        ...buttonSpring
      }}
      title={collapsed ? label : ""}
    >
      {/* Активный индикатор */}
      {active && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: "50%",
            transform: "translateY(-50%)",
            width: 3,
            height: "70%",
            background: `linear-gradient(180deg, ${neonColor}, ${neonColor}80)`,
            borderRadius: "0 2px 2px 0",
            boxShadow: `0 0 8px ${neonColor}`,
          }}
        />
      )}

      <animated.span style={{ 
        fontSize: collapsed ? 18 : 16,
        zIndex: 2,
        ...iconSpring
      }}>
        {icon}
      </animated.span>
      
      {!collapsed && (
        <animated.span style={{ 
          zIndex: 2,
          ...textSpring
        }}>
          {label}
        </animated.span>
      )}
      
      {/* Индикатор для свернутого состояния */}
      {collapsed && active && (
        <div
          style={{
            position: "absolute",
            right: 4,
            top: "50%",
            transform: "translateY(-50%)",
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: neonColor,
            boxShadow: `0 0 8px ${neonColor}`,
          }}
        />
      )}
    </animated.div>
  );
};

// Оптимизированная секция меню
const AnimatedMenuSection = ({ title, icon, isOpen, isCollapsed, neonColor, onToggle, children, delay = 0 }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [internalOpen, setInternalOpen] = useState(isOpen);

  // Плавное открытие/закрытие с задержкой
  useEffect(() => {
    if (isOpen !== internalOpen) {
      const timer = setTimeout(() => {
        setInternalOpen(isOpen);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, internalOpen]);

  const headerSpring = useSpring({
    background: isHovered 
      ? `linear-gradient(45deg, ${neonColor}15, transparent)` 
      : 'transparent',
    borderColor: isHovered ? `${neonColor}40` : 'transparent',
    config: config.stiff
  });

  const contentSpring = useSpring({
    maxHeight: internalOpen && !isCollapsed ? 300 : 0,
    opacity: internalOpen && !isCollapsed ? 1 : 0,
    marginLeft: isCollapsed ? 0 : 10,
    config: {
      ...config.gentle,
      mass: 0.8,
      tension: 200,
      friction: 20
    }
  });

  const iconSpring = useSpring({
    filter: isHovered ? `drop-shadow(0 0 6px ${neonColor})` : 'none',
    config: config.stiff
  });

  const arrowSpring = useSpring({
    transform: internalOpen ? 'rotate(90deg)' : 'rotate(0deg)',
    color: neonColor,
    config: config.stiff
  });

  return (
    <div style={{ marginBottom: 10 }}>
      {/* Заголовок секции */}
      <animated.div
        onClick={onToggle}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: isCollapsed ? "center" : "space-between",
          padding: isCollapsed ? "10px 0" : "12px 15px",
          borderRadius: 12,
          cursor: "pointer",
          transition: "all 0.3s ease",
          position: "relative",
          overflow: "hidden",
          marginBottom: 8,
          border: '1px solid',
          ...headerSpring
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: isCollapsed ? 0 : 12,
            justifyContent: isCollapsed ? "center" : "flex-start",
            position: "relative",
            zIndex: 2,
          }}
        >
          <animated.span 
            style={{ 
              fontSize: isCollapsed ? 20 : 18,
              color: neonColor,
              ...iconSpring
            }}
          >
            {icon}
          </animated.span>
          {!isCollapsed && (
            <span style={{ 
              fontWeight: 600, 
              fontSize: 15,
              color: "#fff",
              textShadow: isHovered ? `0 0 8px ${neonColor}` : "none",
            }}>
              {title}
            </span>
          )}
        </div>
        
        {!isCollapsed && (
          <animated.span style={arrowSpring}>
            <FaChevronRight />
          </animated.span>
        )}
      </animated.div>

      {/* Подменю с анимацией */}
      <animated.div
        style={{
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          gap: 8,
          paddingLeft: isCollapsed ? 0 : 5,
          ...contentSpring
        }}
      >
        {children}
      </animated.div>
    </div>
  );
};

export default function Sidebar({ page, setPage, collapsed, setCollapsed }) {
  const [wbOpen, setWbOpen] = useState(false);
  const [ozonOpen, setOzonOpen] = useState(false);
  const [yandexOpen, setYandexOpen] = useState(false);
  const [hoveredMenu, setHoveredMenu] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Анимация для всего сайдбара
  const sidebarSpring = useSpring({
    width: collapsed ? 60 : 240,
    config: {
      mass: 1,
      tension: 280,
      friction: 30
    }
  });

  // Последовательное открытие меню при разворачивании
  useEffect(() => {
    if (!collapsed && !isInitialized) {
      // Первое открытие - открываем все секции с задержкой
      setTimeout(() => setWbOpen(true), 100);
      setTimeout(() => setOzonOpen(true), 200);
      setTimeout(() => setYandexOpen(true), 300);
      setIsInitialized(true);
    } else if (collapsed) {
      // При сворачивании закрываем все секции
      setWbOpen(false);
      setOzonOpen(false);
      setYandexOpen(false);
    }
  }, [collapsed, isInitialized]);

  // Автоматически открываем соответствующую секцию при смене страницы
  useEffect(() => {
    if (page === "stocks" || page === "analytics") {
      setWbOpen(true);
    } else if (page === "ozon-stocks" || page === "ozon-fbs") {
      setOzonOpen(true);
    } else if (page === "yandex-market") {
      setYandexOpen(true);
    }
  }, [page]);

  const handleMenuClick = (menuType) => {
    if (collapsed) {
      if (menuType === 'wb') {
        setPage("stocks");
      } else if (menuType === 'ozon') {
        setPage("ozon-stocks");
      } else if (menuType === 'yandex') {
        setPage("yandex-market");
      }
    } else {
      // Только переключаем состояние открытия/закрытия
      if (menuType === 'wb') {
        setWbOpen(!wbOpen);
      } else if (menuType === 'ozon') {
        setOzonOpen(!ozonOpen);
      } else if (menuType === 'yandex') {
        setYandexOpen(!yandexOpen);
      }
    }
  };

  const neonColors = {
    dashboard: "#ffd700",
    plan: "#ff6b6b",
    wb: "#00f2fe",
    ozon: "#ff6b6b",
    yandex: "#a855f7",
    stocks: "#4facfe",
    analytics: "#00f2fe",
    yandexFbs: "#ec4899",
    updates: "#ffa726"
  };

  return (
    <animated.aside
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        bottom: 0,
        transition: "all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
        background: "linear-gradient(180deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)",
        color: "#fff",
        display: "flex",
        flexDirection: "column",
        padding: "15px 8px",
        zIndex: 1000,
        fontFamily: "'Segoe UI', 'Roboto', 'Arial', sans-serif",
        borderRight: "1px solid rgba(0, 242, 254, 0.2)",
        boxShadow: "0 0 30px rgba(0, 242, 254, 0.1)",
        overflow: "hidden",
        ...sidebarSpring
      }}
    >
      {/* Заголовок + кнопка */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          marginBottom: 25,
          paddingBottom: 15,
          borderBottom: "1px solid rgba(0, 242, 254, 0.3)",
          position: "relative",
        }}
      >
        {!collapsed && (
          <div 
            style={{ 
              display: "flex", 
              alignItems: "center", 
              gap: 12,
              background: "linear-gradient(45deg, #00f2fe, #4facfe)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              fontWeight: "bold",
            }}
          >
            <FaBox style={{ fontSize: 28, filter: "drop-shadow(0 0 8px #00f2fe)" }} />
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>WB-API</h2>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          onMouseEnter={() => setHoveredMenu('toggle')}
          onMouseLeave={() => setHoveredMenu(null)}
          style={{
            width: 32,
            height: 32,
            background: hoveredMenu === 'toggle' 
              ? "linear-gradient(45deg, #6a11cb, #2575fc)" 
              : "rgba(42, 42, 61, 0.8)",
            borderRadius: 6,
            border: "1px solid rgba(0, 242, 254, 0.3)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
            transition: "all 0.3s ease",
            color: "#fff",
            backdropFilter: "blur(10px)",
            boxShadow: hoveredMenu === 'toggle' 
              ? "0 0 15px rgba(106, 17, 203, 0.6)" 
              : "0 0 8px rgba(0, 242, 254, 0.2)",
          }}
        >
          ☰
        </button>
      </div>

      {/* Навигационные секции */}
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 15 }}>
        
        {/* Главная страница - отдельная кнопка в начале */}
        <AnimatedSidebarButton
          icon={<FaHome />}
          label="Главная"
          active={page === "dashboard"}
          collapsed={collapsed}
          neonColor={neonColors.dashboard}
          onClick={() => setPage("dashboard")}
        />

        {/* План поставки - отдельный пункт */}
        <AnimatedSidebarButton
          icon={<FaList />}
          label="Поставки"
          active={page === "plan"}
          collapsed={collapsed}
          neonColor={neonColors.plan}
          onClick={() => setPage("plan")}
        />
        
        {/* Wildberries блок */}
        <AnimatedMenuSection
          title="Wildberries"
          icon={<FaBox />}
          isOpen={wbOpen}
          isCollapsed={collapsed}
          neonColor={neonColors.wb}
          onToggle={() => handleMenuClick('wb')}
        >
          <AnimatedSidebarButton
            icon={<TbBuildingWarehouse />}
            label="Остатки"
            active={page === "stocks"}
            collapsed={collapsed}
            neonColor={neonColors.stocks}
            onClick={() => setPage("stocks")}
          />
          <AnimatedSidebarButton
            icon={<FaChartBar />}
            label="Аналитика"
            active={page === "analytics"}
            collapsed={collapsed}
            neonColor={neonColors.analytics}
            onClick={() => setPage("analytics")}
          />
        </AnimatedMenuSection>

        {/* Ozon блок */}
        <AnimatedMenuSection
          title="Ozon"
          icon={<span style={{ fontSize: "18px" }}>📦</span>}
          isOpen={ozonOpen}
          isCollapsed={collapsed}
          neonColor={neonColors.ozon}
          onToggle={() => handleMenuClick('ozon')}
        >
          <AnimatedSidebarButton
            icon={<TbBuildingWarehouse />}
            label="Остатки"
            active={page === "ozon-stocks"}
            collapsed={collapsed}
            neonColor={neonColors.ozon}
            onClick={() => setPage("ozon-stocks")}
          />
          <AnimatedSidebarButton
            icon={<FaShippingFast />}
            label="Заказы FBS"
            active={page === "ozon-fbs"}
            collapsed={collapsed}
            neonColor={neonColors.ozon}
            onClick={() => setPage("ozon-fbs")}
          />
        </AnimatedMenuSection>

        {/* Яндекс блок */}
        <AnimatedMenuSection
          title="Яндекс"
          icon={<FaShoppingCart />}
          isOpen={yandexOpen}
          isCollapsed={collapsed}
          neonColor={neonColors.yandex}
          onToggle={() => handleMenuClick('yandex')}
        >
          <AnimatedSidebarButton
            icon={<FaShoppingCart />}
            label="Заказы FBS"
            active={page === "yandex-market"}
            collapsed={collapsed}
            neonColor={neonColors.yandexFbs}
            onClick={() => setPage("yandex-market")}
          />
        </AnimatedMenuSection>
      </div>

      {/* Кнопка обновлений внизу сайдбара */}
      <div style={{ marginTop: "auto", marginBottom: collapsed ? "10px" : "15px" }}>
        <AnimatedSidebarButton
          icon={<span style={{ fontSize: collapsed ? "18px" : "16px" }}>🔄</span>}
          label="История обновлений"
          active={page === "updates"}
          collapsed={collapsed}
          neonColor={neonColors.updates}
          onClick={() => setPage("updates")}
        />
      </div>

      {/* Футер */}
      {!collapsed && (
        <div
          style={{
            padding: "15px 10px 5px 10px",
            borderTop: "1px solid rgba(0, 242, 254, 0.2)",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: "11px",
              color: "rgba(0, 242, 254, 0.6)",
              fontWeight: "500",
              letterSpacing: "0.5px",
            }}
          >
            WB-API v1.0
          </div>
          <div
            style={{
              fontSize: "10px",
              color: "rgba(255,255,255,0.3)",
              marginTop: "2px",
            }}
          >
            Powered by React Spring
          </div>
        </div>
      )}
    </animated.aside>
  );
}