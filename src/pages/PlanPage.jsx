import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import axios from "axios";
import * as XLSX from 'xlsx';
import domtoimage from 'dom-to-image';

// 🟢 ИСПРАВЛЕННЫЙ АДРЕС - используем IP вместо localhost
const FLASK_API = `http://192.168.2.62:5001`; // ЗАМЕНИТЕ НА ВАШ IP

// Хук для определения типа устройства
const useDeviceType = () => {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkDevice = () => {
      setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768);
    };
    
    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);
  
  return isMobile;
};

// Компонент навигации по вкладкам
const TabNavigation = ({ activeTab, onTabChange }) => {
  return (
    <div style={{ 
      display: "flex", 
      gap: 10, 
      marginBottom: 20,
      background: "rgba(42, 42, 61, 0.4)",
      borderRadius: 12,
      padding: 8,
      border: "1px solid rgba(255,255,255,0.1)"
    }}>
      <button
        onClick={() => onTabChange('wb')}
        style={{
          flex: 1,
          padding: "12px 16px",
          borderRadius: 8,
          border: "none",
          background: activeTab === 'wb' 
            ? "linear-gradient(45deg, #00f2fe, #4facfe)" 
            : "rgba(42, 42, 61, 0.6)",
          color: "#fff",
          fontWeight: "bold",
          cursor: "pointer",
          transition: "all 0.3s ease",
          border: activeTab === 'wb' ? "1px solid #00f2fe" : "1px solid transparent"
        }}
      >
        🟪 Wildberries
      </button>
      <button
        onClick={() => onTabChange('ozon')}
        style={{
          flex: 1,
          padding: "12px 16px",
          borderRadius: 8,
          border: "none",
          background: activeTab === 'ozon' 
            ? "linear-gradient(45deg, #ff6b6b, #ffa726)" 
            : "rgba(42, 42, 61, 0.6)",
          color: "#fff",
          fontWeight: "bold",
          cursor: "pointer",
          transition: "all 0.3s ease",
          border: activeTab === 'ozon' ? "1px solid #ff6b6b" : "1px solid transparent"
        }}
      >
        🟦 Ozon
      </button>
    </div>
  );
};

export default function PlanPage() {
  const [supplyLists, setSupplyLists] = useState([]);
  const [selectedSupply, setSelectedSupply] = useState(null);
  const [matrixData, setMatrixData] = useState({});
  const [supplyList, setSupplyList] = useState([]);
  const [loadingMarking, setLoadingMarking] = useState(false);
  const [markingStatus, setMarkingStatus] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [supplyStats, setSupplyStats] = useState({});
  const [selectedArticles, setSelectedArticles] = useState({}); // Для чекбоксов
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [activeTab, setActiveTab] = useState('wb'); // Добавлено состояние для активной вкладки

  // Состояния для контекстного меню
  const [contextMenu, setContextMenu] = useState({
    visible: false,
    x: 0,
    y: 0,
    art: null,
    color: null,
    size: null
  });

  const isMobile = useDeviceType();
  const neonColors = ["#00f2fe", "#4facfe", "#a855f7"];

  // Компонент контекстного меню
  const ContextMenu = ({ menu, onClose, onAction }) => {
    if (!menu.visible || !menu.art) return null;

    const cell = matrixData?.[menu.art]?.data?.[menu.color]?.[menu.size];
    if (!cell || !cell.amount) return null;

    return (
      <div 
        style={{
          position: 'fixed',
          top: menu.y,
          left: menu.x,
          background: 'rgba(42, 42, 61, 0.95)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)',
          borderRadius: '12px',
          padding: '8px',
          zIndex: 1000,
          boxShadow: '0 8px 25px rgba(0,0,0,0.5)',
          minWidth: '180px'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{
          padding: '8px 12px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          color: '#fff',
          fontSize: '14px',
          fontWeight: 'bold'
        }}>
          Действия с ячейкой
        </div>
        
        <button
          onClick={() => onAction('toggle')}
          style={{
            width: '100%',
            padding: '10px 12px',
            background: 'rgba(0, 255, 0, 0.1)',
            border: '1px solid rgba(0, 255, 0, 0.3)',
            borderRadius: '6px',
            color: '#00ff00',
            fontSize: '14px',
            margin: '4px 0',
            cursor: 'pointer',
            textAlign: 'left'
          }}
        >
          📌 {cell.state === 0 ? 'Отложить' : 'Снять отметку'}
        </button>
        
        <button
          onClick={() => onAction('mark')}
          style={{
            width: '100%',
            padding: '10px 12px',
            background: 'rgba(30, 144, 255, 0.1)',
            border: '1px solid rgba(30, 144, 255, 0.3)',
            borderRadius: '6px',
            color: '#1e90ff',
            fontSize: '14px',
            margin: '4px 0',
            cursor: 'pointer',
            textAlign: 'left'
          }}
        >
          🏷️ Отметить как маркировано
        </button>
        
        <button
          onClick={() => onAction('amount')}
          style={{
            width: '100%',
            padding: '10px 12px',
            background: 'rgba(0, 242, 254, 0.1)',
            border: '1px solid rgba(0, 242, 254, 0.3)',
            borderRadius: '6px',
            color: '#00f2fe',
            fontSize: '14px',
            margin: '4px 0',
            cursor: 'pointer',
            textAlign: 'left'
          }}
        >
          ✏️ Изменить количество
        </button>
        
        <button
          onClick={onClose}
          style={{
            width: '100%',
            padding: '10px 12px',
            background: 'rgba(255, 59, 48, 0.1)',
            border: '1px solid rgba(255, 59, 48, 0.3)',
            borderRadius: '6px',
            color: '#ff3b30',
            fontSize: '14px',
            margin: '4px 0',
            cursor: 'pointer',
            textAlign: 'left'
          }}
        >
          ❌ Закрыть
        </button>
      </div>
    );
  };

  // Обработчик ПКМ для контекстного меню
  const handleCellContextMenu = useCallback((e, art, color, size) => {
    const cell = matrixData?.[art]?.data?.[color]?.[size];
    if (!cell || !cell.amount || isMobile) return;

    e.preventDefault();
    e.stopPropagation();
    
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      art,
      color,
      size
    });
  }, [matrixData, isMobile]);

  // Закрытие контекстного меню
  const closeContextMenu = useCallback(() => {
    setContextMenu({
      visible: false,
      x: 0,
      y: 0,
      art: null,
      color: null,
      size: null
    });
  }, []);

  // Обработчик действий из контекстного меню
  const handleContextMenuAction = useCallback((action) => {
    const { art, color, size } = contextMenu;
    
    if (!art || !color || !size) return;
    
    switch (action) {
      case 'toggle':
        toggleChecked(art, color, size);
        break;
      case 'mark':
        setMatrixData((prev) => {
          const copy = { ...prev };
          if (copy[art]?.data[color]?.[size]) {
            copy[art].data[color][size].state = 2;
          }
          return copy;
        });

        setSupplyList((prev) => {
          const idx = prev.findIndex(
            (x) => x.rootArticle === art && x.color === color && x.size === size
          );
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = { ...copy[idx], state: 2 };
            return copy;
          }
          return prev;
        });
        break;
      case 'amount':
        changeAmount(art, color, size);
        break;
    }
    
    closeContextMenu();
  }, [contextMenu]);

  // Закрытие меню при клике вне его
  useEffect(() => {
    const handleClickOutside = () => {
      closeContextMenu();
    };

    if (contextMenu.visible) {
      document.addEventListener('click', handleClickOutside);
      document.addEventListener('contextmenu', handleClickOutside);
      
      return () => {
        document.removeEventListener('click', handleClickOutside);
        document.removeEventListener('contextmenu', handleClickOutside);
      };
    }
  }, [contextMenu.visible, closeContextMenu]);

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
      <div style={{ marginTop: '12px', marginBottom: '8px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '10px',
          color: '#888',
          marginBottom: '4px'
        }}>
          <span>Не отложено: {notMarkedPercent}%</span>
          <span>Отложено: {reservedPercent}%</span>
          <span>Маркировано: {markedPercent}%</span>
        </div>
        
        <div style={{
          display: 'flex',
          height: '8px',
          borderRadius: '4px',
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

  // Получаем список всех поставок и их статистику
  const fetchSupplies = async () => {
    try {
      const res = await axios.get(`${FLASK_API}/api/supplies`);
      const supplies = res.data;
      setSupplyLists(supplies);
      
      const statsPromises = supplies.map(supply => 
        axios.get(`${FLASK_API}/api/supply/${supply.id}/stats`)
          .then(res => ({ [supply.id]: res.data }))
          .catch(err => ({ [supply.id]: { 
            total_items: 0, 
            reserved_items: 0, 
            marked_items: 0,
            total_amount: 0 
          }}))
      );
      
      const statsResults = await Promise.all(statsPromises);
      const statsMap = Object.assign({}, ...statsResults);
      setSupplyStats(statsMap);
      
    } catch (err) {
      console.error("Ошибка загрузки списков:", err);
    }
  };

  useEffect(() => {
    fetchSupplies();
  }, []);

  // Удаление списка
  const deleteSupply = async (supplyId, event) => {
    event.stopPropagation();
    
    if (!window.confirm("Вы уверены, что хотите удалить этот список? Это действие нельзя отменить.")) {
      return;
    }

    setDeletingId(supplyId);
    try {
      await axios.delete(`${FLASK_API}/api/supply/${supplyId}`);
      
      setSupplyLists(prev => prev.filter(s => s.id !== supplyId));
      setSupplyStats(prev => {
        const newStats = { ...prev };
        delete newStats[supplyId];
        return newStats;
      });
      
      if (selectedSupply === supplyId) {
        setSelectedSupply(null);
      }
    } catch (err) {
      console.error("Ошибка удаления:", err);
      alert("Ошибка при удалении списка");
    } finally {
      setDeletingId(null);
    }
  };

  // Получаем выбранную поставку
  useEffect(() => {
    if (!selectedSupply) return;

    axios
      .get(`${FLASK_API}/api/supply/${selectedSupply}`)
      .then((res) => {
        const raw = res.data;
        const artMatrix = {};
        const initialSupplyList = [];

        raw.forEach((item) => {
          const art = item.root_article || item.rootArticle;
          if (!artMatrix[art]) artMatrix[art] = { colors: [], sizes: [], data: {} };

          if (!artMatrix[art].colors.includes(item.color)) artMatrix[art].colors.push(item.color);
          if (!artMatrix[art].sizes.includes(item.size)) artMatrix[art].sizes.push(item.size);

          if (!artMatrix[art].data[item.color]) artMatrix[art].data[item.color] = {};
          artMatrix[art].data[item.color][item.size] = {
            amount: item.amount,
            checked: item.checked === 1,
            state: item.state ?? 0,
            id: item.id ?? null,
          };

          initialSupplyList.push({
            id: item.id ?? null,
            rootArticle: art,
            color: item.color,
            size: item.size,
            amount: item.amount,
            checked: item.checked === 1,
            state: item.state ?? 0,
          });
        });

        // Сортировка размеров
        Object.values(artMatrix).forEach((a) =>
          a.sizes.sort((x, y) => {
            const nx = parseInt(x);
            const ny = parseInt(y);
            if (!isNaN(nx) && !isNaN(ny)) return nx - ny;
            return String(x).localeCompare(String(y));
          })
        );

        setMatrixData(artMatrix);
        setSupplyList(initialSupplyList);
        
        // Инициализируем чекбоксы - все выбраны по умолчанию
        const initialSelected = {};
        Object.keys(artMatrix).forEach(art => {
          initialSelected[art] = true;
        });
        setSelectedArticles(initialSelected);
      })
      .catch((err) => console.error(err));
  }, [selectedSupply]);

  // Фильтрация списков
  const filteredLists = supplyLists.filter(supply => 
    supply.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supply.date_created.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Получение статистики для конкретного списка
  const getSupplyStats = (supplyId) => {
    return supplyStats[supplyId] || { 
      total_items: 0, 
      reserved_items: 0, 
      marked_items: 0,
      total_amount: 0 
    };
  };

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

  // Нормализация ключа артикула
  const normalizeArticleKey = (article) => {
    if (!article) return "";
    let normalized = String(article)
      .trim()
      .replace(/\\/g, "/")
      .replace(/ \//g, "/")
      .replace(/\/ /g, "/");
    normalized = normalized.replace(/\s+/g, " ").toLowerCase();
    return normalized;
  };

  // Переключение состояния
  const toggleChecked = (art, color, size) => {
    const cell = matrixData?.[art]?.data?.[color]?.[size];
    if (!cell || !cell.amount) return;

    const newState = cell.state === 0 ? 1 : 0;

    setMatrixData((prev) => {
      const copy = { ...prev };
      copy[art] = { ...copy[art] };
      copy[art].data = { ...copy[art].data };
      copy[art].data[color] = { ...copy[art].data[color] };
      copy[art].data[color][size] = {
        ...copy[art].data[color][size],
        state: newState,
        checked: newState === 1,
      };
      return copy;
    });

    setSupplyList((prev) => {
      const idx = prev.findIndex(
        (x) => x.rootArticle === art && x.color === color && x.size === size
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], state: newState, checked: newState === 1 };
        return copy;
      }
      const newItem = {
        id: null,
        rootArticle: art,
        color,
        size,
        amount: cell?.amount ?? 0,
        checked: newState === 1,
        state: newState,
      };
      return [...prev, newItem];
    });
  };

  // Изменение количества через prompt
  const changeAmount = (art, color, size) => {
    const cell = matrixData?.[art]?.data?.[color]?.[size];
    const currentAmount = cell?.amount || 0;
    
    const newVal = prompt(`Введите новое количество (текущее: ${currentAmount}):`);
    if (newVal === null) return;
    const num = parseInt(newVal);
    if (isNaN(num) || num < 0) return;

    setMatrixData((prev) => {
      const copy = { ...prev };
      copy[art] = { ...copy[art] };
      copy[art].data = { ...copy[art].data };
      copy[art].data[color] = { ...copy[art].data[color] };
      copy[art].data[color][size] = {
        ...(copy[art].data[color][size] || { amount: 0, checked: false, state: 0 }),
        amount: num,
      };
      return copy;
    });

    setSupplyList((prev) => {
      const idx = prev.findIndex(
        (x) => x.rootArticle === art && x.color === color && x.size === size
      );
      const copy = [...prev];
      if (idx >= 0) {
        copy[idx] = { ...copy[idx], amount: num };
      } else {
        copy.push({
          id: null,
          rootArticle: art,
          color,
          size,
          amount: num,
          checked: false,
          state: 0,
        });
      }
      return copy;
    });
  };

  // Обработчик чекбокса для артикула
  const handleArticleCheckbox = (art) => {
    setSelectedArticles(prev => ({
      ...prev,
      [art]: !prev[art]
    }));
  };

  // Обработчик "Выбрать все"
  const handleSelectAll = () => {
    const allSelected = Object.keys(selectedArticles).every(art => selectedArticles[art]);
    
    const newSelected = {};
    Object.keys(selectedArticles).forEach(art => {
      newSelected[art] = !allSelected;
    });
    
    setSelectedArticles(newSelected);
  };

  // Функция для формирования PDF
  const generatePDF = async () => {
    setGeneratingPDF(true);
    
    try {
      // Фильтруем только неотложенные позиции и выбранные артикулы
      const notReservedItems = supplyList.filter(item => 
        item.state === 0 && 
        selectedArticles[item.rootArticle] &&
        item.amount > 0
      );
      
      if (notReservedItems.length === 0) {
        alert("Нет неотложенных позиций для формирования PDF");
        return;
      }

      // Группируем по артикулам
      const articlesMap = {};
      notReservedItems.forEach(item => {
        if (!articlesMap[item.rootArticle]) {
          articlesMap[item.rootArticle] = {
            colors: [],
            sizes: [],
            data: {}
          };
        }
        
        if (!articlesMap[item.rootArticle].colors.includes(item.color)) {
          articlesMap[item.rootArticle].colors.push(item.color);
        }
        
        if (!articlesMap[item.rootArticle].sizes.includes(item.size)) {
          articlesMap[item.rootArticle].sizes.push(item.size);
        }
        
        if (!articlesMap[item.rootArticle].data[item.color]) {
          articlesMap[item.rootArticle].data[item.color] = {};
        }
        
        articlesMap[item.rootArticle].data[item.color][item.size] = item.amount;
      });

      // Функция для правильной сортировки размеров
      const sortSizes = (sizes) => {
        return sizes.sort((x, y) => {
          // Пытаемся извлечь числовые значения из размера
          const extractNumbers = (str) => {
            const matches = str.match(/\d+/g);
            return matches ? matches.map(Number) : [];
          };
          
          const numsX = extractNumbers(x);
          const numsY = extractNumbers(y);
          
          // Если оба размера содержат числа, сравниваем их численно
          if (numsX.length > 0 && numsY.length > 0) {
            // Сравниваем первые числа (для диапазонов типа "44-46")
            if (numsX[0] !== numsY[0]) {
              return numsX[0] - numsY[0];
            }
            // Если первые числа равны, сравниваем вторые числа (если есть)
            if (numsX[1] !== undefined && numsY[1] !== undefined) {
              return numsX[1] - numsY[1];
            }
            // Если только одно число, то оно идет первым
            return numsX.length - numsY.length;
          }
          
          // Если один содержит числа, а другой нет - числа идут первыми
          if (numsX.length > 0 && numsY.length === 0) return -1;
          if (numsX.length === 0 && numsY.length > 0) return 1;
          
          // Если оба не содержат чисел, сравниваем как строки
          return String(x).localeCompare(String(y));
        });
      };

      // Сортируем размеры для каждого артикула
      Object.values(articlesMap).forEach(articleData => {
        articleData.sizes = sortSizes(articleData.sizes);
      });

      // Загружаем библиотеки из CDN
      await new Promise((resolve, reject) => {
        const script1 = document.createElement('script');
        script1.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script1.onload = resolve;
        script1.onerror = reject;
        document.head.appendChild(script1);
      });

      await new Promise((resolve, reject) => {
        const script2 = document.createElement('script');
        script2.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
        script2.onload = resolve;
        script2.onerror = reject;
        document.head.appendChild(script2);
      });

      // Создаем временный контейнер для PDF
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '0';
      tempContainer.style.width = '1122px'; // A4 landscape width in pixels
      tempContainer.style.background = 'white';
      tempContainer.style.color = 'black';
      tempContainer.style.fontFamily = 'Arial, sans-serif';
      document.body.appendChild(tempContainer);

      // Функция для загрузки изображения и возврата base64 с проверкой
      const loadImageAsBase64 = async (art) => {
        try {
          const imageVariants = [
            `/images/${art}.jpeg`,
            `/images/${art}.jpg`, 
            `/images/${art}.png`,
            `/${art}.jpeg`,
            `/${art}.jpg`,
            `/${art}.png`,
            `/images/${art.toLowerCase()}.jpeg`,
            `/images/${art.toLowerCase()}.jpg`,
            `/images/${art.toLowerCase()}.png`,
          ];
          
          for (const imagePath of imageVariants) {
            try {
              const imageResponse = await fetch(imagePath);
              if (imageResponse.ok) {
                const imageBlob = await imageResponse.blob();
                const base64Image = await new Promise((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onloadend = () => {
                    if (reader.result) {
                      console.log(`🔍 Base64 для ${art}:`, {
                        path: imagePath,
                        size: reader.result.length,
                        startsWith: reader.result.substring(0, 50),
                        type: reader.result.split(';')[0]
                      });
                      resolve(reader.result);
                    } else {
                      reject(new Error('FileReader не вернул результат'));
                    }
                  };
                  reader.onerror = () => reject(new Error('Ошибка FileReader'));
                  reader.readAsDataURL(imageBlob);
                });
                
                console.log('✅ Изображение найдено и конвертировано в base64:', imagePath);
                
                // Тестируем base64 - создаем временное изображение для проверки
                const testImg = new Image();
                await new Promise((resolve, reject) => {
                  testImg.onload = () => {
                    console.log(`🔄 Тест изображения ${art}:`, {
                      width: testImg.width,
                      height: testImg.height,
                      naturalWidth: testImg.naturalWidth,
                      naturalHeight: testImg.naturalHeight
                    });
                    resolve();
                  };
                  testImg.onerror = () => {
                    console.error(`❌ Тест изображения ${art} FAILED`);
                    reject(new Error('Base64 изображение невалидно'));
                  };
                  testImg.src = base64Image;
                });
                
                return base64Image;
              }
            } catch (imgError) {
              console.log(`❌ Ошибка загрузки ${imagePath}:`, imgError);
              continue;
            }
          }
          return null;
        } catch (error) {
          console.warn('Ошибка загрузки изображения:', error);
          return null;
        }
      };

      // Создаем страницы для каждого артикула
      for (const [art, data] of Object.entries(articlesMap)) {
        const pageDiv = document.createElement('div');
        pageDiv.style.padding = '20px';
        pageDiv.style.pageBreakAfter = 'always';
        pageDiv.style.display = 'flex';
        pageDiv.style.gap = '20px';
        pageDiv.style.minHeight = '560px';
        
        // Левая часть - фото (увеличено)
        const imageContainer = document.createElement('div');
        imageContainer.style.flex = '1.6';
        imageContainer.style.display = 'flex';
        imageContainer.style.flexDirection = 'column';
        imageContainer.style.alignItems = 'center';
        imageContainer.style.justifyContent = 'center';
        imageContainer.style.background = '#f8f9fa';
        imageContainer.style.border = '1px solid #ddd';
        imageContainer.style.borderRadius = '8px';
        imageContainer.style.padding = '15px';
        
        const imageDiv = document.createElement('div');
        imageDiv.style.width = '100%';
        imageDiv.style.height = '480px';
        imageDiv.style.display = 'flex';
        imageDiv.style.alignItems = 'center';
        imageDiv.style.justifyContent = 'center';
        imageDiv.style.background = '#ffffff';
        imageDiv.style.border = '1px solid #eee';
        imageDiv.style.borderRadius = '4px';
        imageDiv.id = `image-${art}`;
        
        // Загружаем изображение как base64
        const base64Image = await loadImageAsBase64(art);
        
        if (base64Image) {
          // Создаем изображение и ждем его загрузку
          const img = new Image();
          img.style.maxWidth = '100%';
          img.style.maxHeight = '100%';
          img.style.objectFit = 'contain';
          img.style.transform = 'scale(1)'; // Масштаб фото (можно изменить на 1.4, 1.5 и т.д.)
          img.alt = `Изображение ${art}`;
          
          await new Promise((resolve) => {
            img.onload = () => {
              console.log(`🎯 Изображение ${art} загружено в DOM:`, {
                complete: img.complete,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight
              });
              resolve();
            };
            img.onerror = () => {
              console.error(`💥 Ошибка загрузки изображения ${art} в DOM`);
              resolve();
            };
            img.src = base64Image;
          });
          
          imageDiv.appendChild(img);
          console.log('🖼️ Изображение вставлено в DOM для артикула:', art);
        } else {
          console.log('❌ Изображение не найдено для артикула:', art);
          imageDiv.innerHTML = `
            <div style="text-align: center; color: #666;">
              <div style="font-size: 48px; margin-bottom: 10px;">📷</div>
              <div style="font-size: 14px;">Изображение не найдено</div>
              <div style="font-size: 12px; margin-top: 5px;">Артикул: ${art}</div>
            </div>
          `;
        }
        
        const artTitle = document.createElement('div');
        artTitle.style.marginTop = '15px';
        artTitle.style.fontSize = '20px';
        artTitle.style.fontWeight = 'bold';
        artTitle.style.color = '#2c3e50';
        artTitle.style.textAlign = 'center';
        artTitle.textContent = art;
        
        imageContainer.appendChild(imageDiv);
        imageContainer.appendChild(artTitle);
        
        // Правая часть - таблица
        const tableContainer = document.createElement('div');
        tableContainer.style.flex = '1';
        tableContainer.style.display = 'flex';
        tableContainer.style.flexDirection = 'column';
        
        // Создаем таблицу
        const table = document.createElement('table');
        table.style.width = '100%';
        table.style.borderCollapse = 'collapse';
        table.style.fontSize = '14px';
        table.style.marginTop = '10px';
        
        // Заголовок таблицы
        let headerRow = '<tr>';
        headerRow += '<th style="border: 2px solid #34495e; padding: 15px; background: #34495e; color: white; text-align: left; font-size: 16px;">Цвет / Размер</th>';
        
        data.sizes.forEach(size => {
          headerRow += `<th style="border: 2px solid #34495e; padding: 15px; background: #34495e; color: white; text-align: center; font-size: 16px;">${size}</th>`;
        });
        
        headerRow += '</tr>';
        table.innerHTML += headerRow;
        
        // Данные таблицы
        data.colors.forEach((color, colorIndex) => {
          const row = document.createElement('tr');
          row.style.background = colorIndex % 2 === 0 ? '#f8f9fa' : '#ffffff';
          
          // Ячейка цвета
          const colorCell = document.createElement('td');
          colorCell.style.border = '1px solid #ddd';
          colorCell.style.padding = '12px';
          colorCell.style.fontWeight = 'bold';
          colorCell.style.fontSize = '14px';
          colorCell.textContent = color;
          row.appendChild(colorCell);
          
          // Ячейки размеров
          data.sizes.forEach(size => {
            const amount = data.data[color]?.[size] || 0;
            
            const sizeCell = document.createElement('td');
            sizeCell.style.border = '1px solid #ddd';
            sizeCell.style.padding = '12px';
            sizeCell.style.textAlign = 'center';
            sizeCell.style.fontWeight = 'bold';
            sizeCell.style.fontSize = '14px';
            sizeCell.style.background = amount > 0 ? '#e8f5e8' : 'transparent';
            sizeCell.textContent = amount > 0 ? amount : '-';
            row.appendChild(sizeCell);
          });
          
          table.appendChild(row);
        });
        
        tableContainer.appendChild(table);
        
        pageDiv.appendChild(imageContainer);
        pageDiv.appendChild(tableContainer);
        tempContainer.appendChild(pageDiv);
      }

      // Ждем немного чтобы все изображения гарантированно загрузились
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Создаем PDF из HTML
      const jsPDF = window.jspdf.jsPDF;
      const pdf = new jsPDF('l', 'mm', 'a4');
      
      // Конвертируем каждую страницу в canvas и добавляем в PDF
      const pages = tempContainer.children;
      
      for (let i = 0; i < pages.length; i++) {
        if (i > 0) {
          pdf.addPage();
        }
        
        console.log(`📄 Конвертируем страницу ${i + 1} из ${pages.length}`);
        
        const canvas = await html2canvas(pages[i], {
          scale: 1,
          useCORS: false,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: true,
          onclone: (clonedDoc, element) => {
            console.log('🔄 Клонирование завершено, проверяем изображения...');
            const images = element.getElementsByTagName('img');
            console.log(`📸 Найдено ${images.length} изображений в клоне`);
            for (let img of images) {
              console.log('🖼️ Изображение в клоне:', {
                src: img.src.substring(0, 100) + '...',
                complete: img.complete,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight
              });
            }
          }
        });
        
        console.log(`✅ Страница ${i + 1} сконвертирована, размер: ${canvas.width}x${canvas.height}`);
        
        const imgData = canvas.toDataURL('image/jpeg', 0.9);
        const imgWidth = 297;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      }

      // Сохраняем PDF
      pdf.save(`поставка_${new Date().toISOString().split('T')[0]}.pdf`);
      
      // Убираем временный контейнер
      document.body.removeChild(tempContainer);
      
    } catch (error) {
      console.error("Ошибка при формировании PDF:", error);
      alert("Ошибка при формировании PDF файла: " + error.message);
    } finally {
      setGeneratingPDF(false);
    }
  };

  // Функция для заказа маркировки
  const orderMarking = async () => {
    setLoadingMarking(true);
    setMarkingStatus("Начинаем процесс маркировки...");
    
    try {
      const itemsToMark = supplyList.filter(item => item.state === 1 && item.amount > 0);
      
      if (itemsToMark.length === 0) {
        setMarkingStatus("❌ Нет отложенных товаров для маркировки!");
        return;
      }

      setMarkingStatus(`Найдено ${itemsToMark.length} позиций для маркировки`);

      // Загружаем справочник GTIN
      setMarkingStatus("📋 Загружаем справочник GTIN...");
      const guideResponse = await fetch('/Справочник.xlsx');
      if (!guideResponse.ok) {
        throw new Error('Файл справочника не найден');
      }
      
      const arrayBuffer = await guideResponse.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const guideData = XLSX.utils.sheet_to_json(worksheet, { header: ['article_full', 'ignore', 'gtin'] });

      const gtinMapping = {};
      guideData.forEach(row => {
        if (row.article_full && row.gtin) {
          const normalizedKey = normalizeArticleKey(row.article_full);
          gtinMapping[normalizedKey] = String(row.gtin).trim();
        }
      });

      setMarkingStatus(`📋 Загружено ${Object.keys(gtinMapping).length} записей из справочника`);

      // Сопоставляем с GTIN из справочника
      const markingData = [];
      const notFoundItems = [];

      itemsToMark.forEach(item => {
        const key = `${item.rootArticle}/${item.color}/${item.size}`;
        const normalizedKey = normalizeArticleKey(key);
        const gtin = gtinMapping[normalizedKey];
        
        if (gtin) {
          markingData.push({
            ...item,
            gtin,
            key: normalizedKey
          });
        } else {
          notFoundItems.push(key);
        }
      });

      if (notFoundItems.length > 0) {
        setMarkingStatus(`⚠️ Не найден GTIN для: ${notFoundItems.slice(0, 5).join(', ')}${notFoundItems.length > 5 ? '...' : ''}`);
      }

      if (markingData.length === 0) {
        setMarkingStatus("❌ Нет позиций с найденными GTIN для маркировки");
        return;
      }

      setMarkingStatus(`✅ Сопоставлено ${markingData.length} позиций с GTIN`);

      // Генерируем файл маркировки
      setMarkingStatus("📝 Сохраняем файл маркировки...");
      
      const excelData = markingData.map(item => ({
        'GTIN': item.gtin,
        'Количество': item.amount,
        'Артикул': item.rootArticle,
        'Цвет': item.color,
        'Размер': item.size
      }));

      const fileResponse = await axios.post(`${FLASK_API}/api/marking/save-file`, {
        marking_data: excelData
      });

      if (fileResponse.data.status === "success") {
        setMarkingStatus(prev => prev + `\n📁 ${fileResponse.data.message}`);
      } else {
        throw new Error(fileResponse.data.error);
      }

      // Обновляем состояние ячеек на "маркировано"
      setMatrixData((prev) => {
        const copy = { ...prev };
        markingData.forEach(({ rootArticle, color, size }) => {
          if (copy[rootArticle]?.data[color]?.[size]) {
            copy[rootArticle].data[color][size].state = 2;
          }
        });
        return copy;
      });

      setSupplyList((prev) => 
        prev.map(item => {
          const markingItem = markingData.find(m => 
            m.rootArticle === item.rootArticle && 
            m.color === item.color && 
            m.size === item.size
          );
          if (markingItem) {
            return { ...item, state: 2 };
          }
          return item;
        })
      );

      await saveChanges();

      setMarkingStatus(prev => prev + `\n🎉 Маркировка заказана для ${markingData.length} позиций!`);
      
      if (notFoundItems.length > 0) {
        setMarkingStatus(prev => prev + `\n⚠️ Всего не найдено GTIN: ${notFoundItems.length} позиций`);
      }
	  
	  await saveChanges();

    } catch (error) {
      console.error("Ошибка при заказе маркировки:", error);
      setMarkingStatus(`❌ Ошибка при заказе маркировки: ${error.message}`);
    } finally {
      setLoadingMarking(false);
    }
  };

  // Сохраняем изменения в БД
  const saveChanges = async () => {
    try {
      await axios.post(`${FLASK_API}/api/supply/${selectedSupply}/update`, { items: supplyList });
      setMarkingStatus(prev => prev + "\n💾 Изменения сохранены в БД");
      
      fetchSupplies();
    } catch (err) {
      console.error(err);
      setMarkingStatus(prev => prev + "\n❌ Ошибка при сохранении в БД");
    }
  };

  // Стиль ячейки
  const getCellStyle = (cell) => {
    const baseStyle = {
      border: "1px solid rgba(255,255,255,0.1)",
      padding: isMobile ? "12px 8px" : "8px",
      textAlign: "center",
      transition: "all 0.2s ease",
      color: "#fff",
      minWidth: isMobile ? 70 : 60,
      cursor: cell && cell.amount ? "pointer" : "default",
      fontWeight: "bold",
      borderRadius: "4px",
      fontSize: isMobile ? "16px" : "14px",
      userSelect: "none",
      WebkitUserSelect: "none",
      MozUserSelect: "none",
      msUserSelect: "none",
      WebkitTouchCallout: "none",
      WebkitTapHighlightColor: "transparent",
    };

    if (!cell || !cell.amount) {
      return { 
        ...baseStyle, 
        background: "rgba(26, 26, 46, 0.4)",
      };
    }

    switch (cell.state) {
      case 1: // Отложено
        return { 
          ...baseStyle, 
          background: "rgba(0, 255, 0, 0.2)",
          border: "1px solid rgba(0, 255, 0, 0.5)",
        };
      case 2: // Маркировано
        return { 
          ...baseStyle, 
          background: "rgba(30, 144, 255, 0.2)",
          border: "1px solid rgba(30, 144, 255, 0.5)",
        };
      default: // Не отложено
        return { 
          ...baseStyle, 
          background: "rgba(42, 42, 61, 0.6)",
          border: "1px solid rgba(0, 242, 254, 0.1)",
        };
    }
  };

  // Компонент ячейки
  const MatrixCell = React.memo(({ art, color, size, val }) => {
    if (!val.data[color]) val.data[color] = {};
    if (!val.data[color][size])
      val.data[color][size] = { amount: 0, checked: false, state: 0, id: null };
    
    const cell = val.data[color][size];
    const isEmpty = !cell || !cell.amount;

    const handleClick = (e) => {
      if (!isEmpty) {
        e.preventDefault();
        e.stopPropagation();
        toggleChecked(art, color, size);
      }
    };

    const handleContextMenu = (e) => {
      if (!isEmpty && !isMobile) {
        e.preventDefault();
        e.stopPropagation();
        handleCellContextMenu(e, art, color, size);
      }
    };

    return (
      <td
        key={size}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        style={getCellStyle(cell)}
      >
        {cell.amount === 0 ? "" : cell.amount}
      </td>
    );
  });

  // Подсчет статистики
  const getStats = () => {
    const items = supplyList.filter(item => item.amount > 0);
    const notMarked = items.filter(item => item.state === 0).length;
    const reserved = items.filter(item => item.state === 1).length;
    const marked = items.filter(item => item.state === 2).length;
    
    return { total: items.length, notMarked, reserved, marked };
  };

  const stats = getStats();

  // Печать
  const printSupply = () => {
    const printable = Object.entries(matrixData)
      .map(([art, val]) => {
        const rows = val.colors
          .map((color) => {
            const cells = val.sizes
              .map((size) => {
                const cell = val.data[color]?.[size];
                const amount = cell && cell.amount > 0 ? String(cell.amount) : "";
                let bgClass = "";
                if (cell) {
                  if (cell.state === 1) bgClass = 'bg-green';
                  else if (cell.state === 2) bgClass = 'bg-blue';
                }
                return `<td class="${bgClass}" style="text-align: center; vertical-align: middle;">${amount}</td>`;
              })
              .join("");
            
            return `<tr>
              <td style="text-align:left;padding:6px 8px">${color}</td>
              ${cells}
              <td class="total-column" style="border-left: 2px solid #000; background: #f9f9f9; text-align: center;"></td>
            </tr>`;
          })
          .join("");
        
        return `
          <h3 style="margin:14px 0 6px 0;">Артикул: ${art}</h3>
          <table cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr>
                <th style="padding:6px 8px;text-align:left">Цвет / Размер</th>
                ${val.sizes.map((s) => `<th style="padding:6px 8px;text-align:center">${s}</th>`).join("")}
                <th style="padding:6px 8px; border-left: 2px solid #000; background: #e0e0e0; text-align: center;">Итого</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        `;
      })
      .join("<hr style='margin:18px 0;border:none;border-top:1px solid #ccc;'>");

    const win = window.open("", "_blank");
    win.document.write(`
      <html>
        <head>
          <title>План поставки</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, sans-serif;
              color: #000;
              padding: 12px;
              zoom: 0.8;
              display: flex;
              justify-content: center;
            }
            .container {
              width: 900px;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-bottom: 10px; 
            }
            th, td { 
              border: 1px solid #333; 
              padding: 6px 8px; 
              text-align: center; 
              vertical-align: middle;
            }
            th:first-child, td:first-child { 
              text-align: left; 
              width: 160px; 
            }
            thead th { 
              background: #f0f0f0 !important; 
              -webkit-print-color-adjust: exact; 
              print-color-adjust: exact;
            }
            
            @media print {
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              .bg-green, .bg-blue, .total-column {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
            }
            
            .bg-green {
              background: #a4e6a4 !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .bg-blue {
              background: #add8e6 !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .total-column {
              background: #f9f9f9 !important;
              border-left: 2px solid #000 !important;
              min-width: 80px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h2 style="text-align:center;margin-bottom:8px">План поставки</h2>
            <div style="margin-bottom: 15px; font-style: italic; color: #666;">
              
            </div>
            ${printable}
          </div>
        </body>
      </html>
    `);
    win.document.close();
    win.print();
  };

  const getNeonColor = (index) => neonColors[index % neonColors.length];

  // Стили для заголовков таблицы
  const thStyle = {
    padding: "10px 8px",
    borderBottom: "1px solid rgba(255,255,255,0.1)",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 14,
    color: "#00f2fe",
    background: "rgba(42, 42, 61, 0.4)",
  };

  const thStyleLeft = {
    padding: "10px 12px",
    borderBottom: "1px solid rgba(255,255,255,0.1)",
    textAlign: "left",
    fontWeight: "bold",
    fontSize: 14,
    color: "#4facfe",
    background: "rgba(42, 42, 61, 0.4)",
    minWidth: 160,
  };

  if (!selectedSupply) {
    return (
      <div
        style={{
          color: "#fff",
          background: "linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)",
          padding: isMobile ? 12 : 20,
          minHeight: "100vh",
          fontFamily: "'Segoe UI', Tahoma, sans-serif",
        }}
      >
        {/* Навигация по вкладкам */}
        <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />

        <h2 style={{ 
          marginBottom: 20,
          background: "linear-gradient(45deg, #00f2fe, #4facfe)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          fontWeight: "bold",
          fontSize: isMobile ? '20px' : '24px'
        }}>
          План поставки
        </h2>
        
        {/* Поиск */}
        <div className="search-container" style={{ marginBottom: 25 }}>
          <div className="search-input-wrapper">
            <input
              type="text"
              placeholder="Поиск по названию или дате..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
              style={{
                width: "100%",
                maxWidth: "400px",
                padding: isMobile ? "14px 16px" : "12px 16px",
                fontSize: isMobile ? "16px" : "16px",
                background: "rgba(26, 26, 26, 0.8)",
                border: "2px solid transparent",
                borderRadius: "25px",
                color: "white",
                fontFamily: "'Segoe UI', Tahoma, sans-serif",
                outline: "none",
                transition: "all 0.3s ease",
                backdropFilter: "blur(10px)",
              }}
            />
          </div>
        </div>

        {/* Список карточек */}
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(320px, 1fr))", 
          gap: 16,
          marginTop: 20
        }}>
          {filteredLists.map((supply, index) => {
            const stats = getSupplyStats(supply.id);
            const neonColor = getNeonColor(index);
            
            return (
              <div
                key={supply.id}
                className="supply-card"
                onClick={() => setSelectedSupply(supply.id)}
                style={{
                  background: "rgba(42, 42, 61, 0.4)",
                  borderRadius: 12,
                  padding: isMobile ? 16 : 20,
                  cursor: "pointer",
                  border: `1px solid ${neonColor}30`,
                  transition: "all 0.3s ease",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseEnter={(e) => {
                  if (!isMobile) {
                    e.currentTarget.style.transform = "translateY(-4px)";
                    e.currentTarget.style.boxShadow = `0 8px 25px ${neonColor}20`;
                    e.currentTarget.style.borderColor = `${neonColor}60`;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isMobile) {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "none";
                    e.currentTarget.style.borderColor = `${neonColor}30`;
                  }
                }}
              >
                {/* Кнопка удаления */}
                <button
                  onClick={(e) => deleteSupply(supply.id, e)}
                  disabled={deletingId === supply.id}
                  style={{
                    position: "absolute",
                    top: 12,
                    right: 12,
                    background: "rgba(255, 59, 48, 0.2)",
                    border: "1px solid rgba(255, 59, 48, 0.4)",
                    borderRadius: "50%",
                    width: 32,
                    height: 32,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: "#ff3b30",
                    fontSize: "18px",
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    if (!isMobile) {
                      e.currentTarget.style.background = "rgba(255, 59, 48, 0.3)";
                      e.currentTarget.style.transform = "scale(1.1)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isMobile) {
                      e.currentTarget.style.background = "rgba(255, 59, 48, 0.2)";
                      e.currentTarget.style.transform = "scale(1)";
                    }
                  }}
                >
                  {deletingId === supply.id ? "⏳" : "×"}
                </button>

                {/* Заголовок */}
                <h3 style={{ 
                  color: neonColor,
                  margin: "0 0 8px 0",
                  fontSize: isMobile ? "16px" : "18px",
                  fontWeight: "bold",
                  paddingRight: 40
                }}>
                  {supply.name}
                </h3>

                {/* Дата создания */}
                <div style={{ 
                  color: "#888",
                  fontSize: isMobile ? "12px" : "14px",
                  marginBottom: 16
                }}>
                  📅 {formatDate(supply.date_created)}
                </div>

                {/* Статистика */}
                <div style={{ 
                  display: "grid", 
                  gridTemplateColumns: "repeat(3, 1fr)", 
                  gap: 8,
                  marginBottom: 12
                }}>
                  <div style={{ 
                    background: "rgba(255,255,255,0.05)",
                    padding: "8px",
                    borderRadius: 6,
                    textAlign: "center"
                  }}>
                    <div style={{ color: "#00f2fe", fontSize: isMobile ? "10px" : "12px" }}>Позиций</div>
                    <div style={{ fontWeight: "bold", color: "#00f2fe", fontSize: isMobile ? "14px" : "16px" }}>{stats.total_items}</div>
                  </div>
                  <div style={{ 
                    background: "rgba(0,255,0,0.05)",
                    padding: "8px",
                    borderRadius: 6,
                    textAlign: "center"
                  }}>
                    <div style={{ color: "#00ff00", fontSize: isMobile ? "10px" : "12px" }}>Отложено</div>
                    <div style={{ fontWeight: "bold", color: "#00ff00", fontSize: isMobile ? "14px" : "16px" }}>{stats.reserved_items}</div>
                  </div>
                  <div style={{ 
                    background: "rgba(30,144,255,0.05)",
                    padding: "8px",
                    borderRadius: 6,
                    textAlign: "center"
                  }}>
                    <div style={{ color: "#1e90ff", fontSize: isMobile ? "10px" : "12px" }}>Маркировано</div>
                    <div style={{ fontWeight: "bold", color: "#1e90ff", fontSize: isMobile ? "14px" : "16px" }}>{stats.marked_items}</div>
                  </div>
                </div>

                {/* ПРОГРЕСС-БАР */}
                <ProgressBar stats={stats} />

                {/* Общее количество */}
                {stats.total_amount > 0 && (
                  <div style={{ 
                    background: "rgba(168, 85, 247, 0.1)",
                    border: "1px solid rgba(168, 85, 247, 0.3)",
                    borderRadius: 6,
                    padding: "6px 8px",
                    textAlign: "center",
                    marginBottom: 12,
                    fontSize: isMobile ? "11px" : "12px"
                  }}>
                    <span style={{ color: "#a855f7" }}>Всего единиц: </span>
                    <strong style={{ color: "#a855f7" }}>{stats.total_amount}</strong>
                  </div>
                )}

                {/* Кнопка выбора */}
                <div style={{
                  background: `linear-gradient(45deg, ${neonColor}20, ${neonColor}10)`,
                  border: `1px solid ${neonColor}30`,
                  borderRadius: 6,
                  padding: "8px 12px",
                  textAlign: "center",
                  color: neonColor,
                  fontSize: isMobile ? "13px" : "14px",
                  fontWeight: "bold",
                  transition: "all 0.2s ease"
                }}>
                  Выбрать список →
                </div>
              </div>
            );
          })}
        </div>

        {/* Сообщение если нет списков */}
        {filteredLists.length === 0 && (
          <div style={{ 
            textAlign: "center", 
            padding: "60px 20px",
            color: "#888"
          }}>
            <div style={{ fontSize: "48px", marginBottom: 16 }}>📦</div>
            <h3 style={{ color: "#ccc", marginBottom: 8 }}>
              {supplyLists.length === 0 ? "Нет созданных списков" : "Ничего не найдено"}
            </h3>
            <p style={{ color: "#666" }}>
              {supplyLists.length === 0 
                ? "Создайте первый список поставки чтобы начать работу" 
                : "Попробуйте изменить поисковый запрос"}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        color: "#fff",
        background: "linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)",
        padding: isMobile ? 12 : 20,
        minHeight: "100vh",
        fontFamily: "'Segoe UI', Tahoma, sans-serif",
      }}
      onClick={closeContextMenu}
      onContextMenu={closeContextMenu}
    >
      {/* КОНТЕКСТНОЕ МЕНЮ ДЛЯ ПКМ */}
      <ContextMenu 
        menu={contextMenu}
        onClose={closeContextMenu}
        onAction={handleContextMenuAction}
      />

      {/* Навигация по вкладкам */}
      <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />

      <button
        onClick={() => setSelectedSupply(null)}
        style={{
          marginBottom: 20,
          padding: isMobile ? "10px 16px" : "8px 16px",
          borderRadius: 6,
          border: "none",
          cursor: "pointer",
          background: "rgba(42, 42, 61, 0.6)",
          color: "#00f2fe",
          fontWeight: "bold",
          border: "1px solid rgba(0, 242, 254, 0.3)",
          transition: "all 0.2s ease",
          fontSize: isMobile ? "14px" : "12px"
        }}
        onMouseEnter={(e) => {
          if (!isMobile) {
            e.currentTarget.style.background = "rgba(0, 242, 254, 0.1)";
          }
        }}
        onMouseLeave={(e) => {
          if (!isMobile) {
            e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
          }
        }}
      >
        ← Назад к спискам
      </button>

      {/* Статистика */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)", 
        gap: 12, 
        marginBottom: 25 
      }}>
        <div style={{ 
          background: "rgba(42, 42, 61, 0.4)", 
          padding: isMobile ? 12 : 15, 
          borderRadius: 6, 
          textAlign: "center",
          border: "1px solid rgba(0, 242, 254, 0.1)",
        }}>
          <div style={{ color: "#00f2fe", fontSize: isMobile ? "12px" : "14px" }}>Всего</div>
          <div style={{ fontWeight: "bold", fontSize: isMobile ? "18px" : "20px", color: "#00f2fe" }}>{stats.total}</div>
        </div>
        <div style={{ 
          background: "rgba(42, 42, 61, 0.4)", 
          padding: isMobile ? 12 : 15, 
          borderRadius: 6, 
          textAlign: "center",
          border: "1px solid rgba(255,255,255,0.1)",
        }}>
          <div style={{ color: "#ccc", fontSize: isMobile ? "12px" : "14px" }}>Не отложено</div>
          <div style={{ fontWeight: "bold", fontSize: isMobile ? "18px" : "20px", color: "#ccc" }}>{stats.notMarked}</div>
        </div>
        <div style={{ 
          background: "rgba(0, 255, 0, 0.1)", 
          padding: isMobile ? 12 : 15, 
          borderRadius: 6, 
          textAlign: "center",
          border: "1px solid rgba(0, 255, 0, 0.3)",
        }}>
          <div style={{ color: "#00ff00", fontSize: isMobile ? "12px" : "14px" }}>Отложено</div>
          <div style={{ fontWeight: "bold", fontSize: isMobile ? "18px" : "20px", color: "#00ff00" }}>{stats.reserved}</div>
        </div>
        <div style={{ 
          background: "rgba(30, 144, 255, 0.1)", 
          padding: isMobile ? 12 : 15, 
          borderRadius: 6, 
          textAlign: "center",
          border: "1px solid rgba(30, 144, 255, 0.3)",
        }}>
          <div style={{ color: "#1e90ff", fontSize: isMobile ? "12px" : "14px" }}>Маркировано</div>
          <div style={{ fontWeight: "bold", fontSize: isMobile ? "18px" : "20px", color: "#1e90ff" }}>{stats.marked}</div>
        </div>
      </div>

      {/* Статус маркировки */}
      {markingStatus && (
        <div style={{ 
          background: "rgba(42, 42, 61, 0.4)", 
          padding: isMobile ? 12 : 15, 
          borderRadius: 6, 
          marginBottom: 20,
          whiteSpace: 'pre-wrap',
          fontSize: isMobile ? '13px' : '14px',
          border: '1px solid rgba(168, 85, 247, 0.2)',
          color: "#a855f7"
        }}>
          {markingStatus}
        </div>
      )}

      {/* Панель выбора артикулов для PDF */}
      <div style={{ 
        background: "rgba(42, 42, 61, 0.4)", 
        padding: isMobile ? 12 : 15, 
        borderRadius: 6, 
        marginBottom: 20,
        border: '1px solid rgba(0, 242, 254, 0.2)',
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: 12 
        }}>
          <h3 style={{ color: "#00f2fe", margin: 0, fontSize: isMobile ? '14px' : '16px' }}>
            📋 Выбор артикулов для PDF
          </h3>
          <button
            onClick={handleSelectAll}
            style={{
              padding: "6px 12px",
              borderRadius: 4,
              border: "1px solid rgba(0, 242, 254, 0.3)",
              background: "rgba(0, 242, 254, 0.1)",
              color: "#00f2fe",
              cursor: "pointer",
              fontSize: isMobile ? "12px" : "13px"
            }}
          >
            {Object.keys(selectedArticles).every(art => selectedArticles[art]) ? "Снять все" : "Выбрать все"}
          </button>
        </div>
        
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', 
          gap: 8 
        }}>
          {Object.keys(matrixData).map(art => (
            <label key={art} style={{ 
              display: 'flex', 
              alignItems: 'center',
              cursor: 'pointer',
              padding: '4px 0'
            }}>
              <input
                type="checkbox"
                checked={selectedArticles[art] || false}
                onChange={() => handleArticleCheckbox(art)}
                style={{ 
                  marginRight: 8,
                  transform: 'scale(1.2)'
                }}
              />
              <span style={{ color: '#fff', fontSize: isMobile ? '13px' : '14px' }}>
                {art}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* ОТОБРАЖАЕМ ДАННЫЕ */}
      {Object.entries(matrixData).map(([art, val], artIndex) => (
        <div key={art} style={{ 
          marginBottom: 20,
          background: "rgba(42, 42, 61, 0.3)",
          borderRadius: 8,
          padding: isMobile ? 12 : 15,
          border: `1px solid ${getNeonColor(artIndex)}20`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
            <input
              type="checkbox"
              checked={selectedArticles[art] || false}
              onChange={() => handleArticleCheckbox(art)}
              style={{ 
                marginRight: 12,
                transform: 'scale(1.3)'
              }}
            />
            <h3 style={{ 
              color: getNeonColor(artIndex),
              margin: 0,
              fontSize: isMobile ? '16px' : '18px'
            }}>
              🏷️ {art}
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ 
              borderCollapse: "collapse", 
              width: "100%", 
              minWidth: isMobile ? '500px' : 'auto'
            }}>
              <thead>
                <tr>
                  <th style={{ 
                    ...thStyle, 
                    padding: isMobile ? '12px 8px' : '10px 8px',
                    fontSize: isMobile ? '14px' : '12px'
                  }}>
                    Цвет / Размер
                  </th>
                  {val.sizes.map((size) => (
                    <th key={size} style={{ 
                      ...thStyle, 
                      padding: isMobile ? '12px 8px' : '10px 8px',
                      fontSize: isMobile ? '14px' : '12px'
                    }}>
                      {size}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {val.colors.map((color, colorIndex) => (
                  <tr key={color} style={{
                    background: colorIndex % 2 === 0 ? "rgba(36, 36, 58, 0.2)" : "rgba(31, 31, 46, 0.2)",
                  }}>
                    <td style={{ 
                      ...thStyleLeft, 
                      padding: isMobile ? '12px 8px' : '10px 12px',
                      fontSize: isMobile ? '14px' : '12px',
                      minWidth: isMobile ? 120 : 160
                    }}>
                      {color}
                    </td>
                    {val.sizes.map((size) => (
                      <MatrixCell
                        key={size}
                        art={art}
                        color={color}
                        size={size}
                        val={val}
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <div style={{ 
        display: "flex", 
        gap: 12, 
        flexWrap: "wrap", 
        marginTop: 25,
        justifyContent: isMobile ? 'center' : 'flex-start'
      }}>
        <button
          style={{
            padding: isMobile ? "12px 20px" : "10px 20px",
            borderRadius: 6,
            border: "none",
            cursor: "pointer",
            background: "rgba(42, 42, 61, 0.6)",
            color: "#a855f7",
            fontWeight: "bold",
            fontSize: isMobile ? "14px" : "14px",
            border: "1px solid rgba(168, 85, 247, 0.3)",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            if (!isMobile) {
              e.currentTarget.style.background = "rgba(168, 85, 247, 0.1)";
            }
          }}
          onMouseLeave={(e) => {
            if (!isMobile) {
              e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
            }
          }}
          onClick={saveChanges}
        >
          💾 Сохранить изменения
        </button>

        <button
          style={{
            padding: isMobile ? "12px 20px" : "10px 20px",
            borderRadius: 6,
            border: "none",
            cursor: loadingMarking ? "not-allowed" : "pointer",
            background: loadingMarking 
              ? "rgba(102, 102, 102, 0.4)" 
              : "rgba(42, 42, 61, 0.6)",
            color: loadingMarking ? "#ccc" : "#1e90ff",
            fontWeight: "bold",
            fontSize: isMobile ? "14px" : "14px",
            border: "1px solid rgba(30, 144, 255, 0.3)",
            transition: "all 0.2s ease",
            opacity: loadingMarking ? 0.7 : 1,
          }}
          onMouseEnter={(e) => {
            if (!loadingMarking && !isMobile) {
              e.currentTarget.style.background = "rgba(30, 144, 255, 0.1)";
            }
          }}
          onMouseLeave={(e) => {
            if (!loadingMarking && !isMobile) {
              e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
            }
          }}
          onClick={orderMarking}
          disabled={loadingMarking}
        >
          {loadingMarking ? "⏳ Обработка..." : "🏷️ Заказать маркировку"}
        </button>

        <button
          style={{
            padding: isMobile ? "12px 20px" : "10px 20px",
            borderRadius: 6,
            border: "none",
            cursor: "pointer",
            background: "rgba(42, 42, 61, 0.6)",
            color: "#00f2fe",
            fontWeight: "bold",
            fontSize: isMobile ? "14px" : "14px",
            border: "1px solid rgba(0, 242, 254, 0.3)",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            if (!isMobile) {
              e.currentTarget.style.background = "rgba(0, 242, 254, 0.1)";
            }
          }}
          onMouseLeave={(e) => {
            if (!isMobile) {
              e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
            }
          }}
          onClick={printSupply}
        >
          🖨️ Печать списка
        </button>

        <button
          style={{
            padding: isMobile ? "12px 20px" : "10px 20px",
            borderRadius: 6,
            border: "none",
            cursor: generatingPDF ? "not-allowed" : "pointer",
            background: generatingPDF 
              ? "rgba(102, 102, 102, 0.4)" 
              : "rgba(42, 42, 61, 0.6)",
            color: generatingPDF ? "#ccc" : "#ff6b6b",
            fontWeight: "bold",
            fontSize: isMobile ? "14px" : "14px",
            border: "1px solid rgba(255, 107, 107, 0.3)",
            transition: "all 0.2s ease",
            opacity: generatingPDF ? 0.7 : 1,
          }}
          onMouseEnter={(e) => {
            if (!generatingPDF && !isMobile) {
              e.currentTarget.style.background = "rgba(255, 107, 107, 0.1)";
            }
          }}
          onMouseLeave={(e) => {
            if (!generatingPDF && !isMobile) {
              e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
            }
          }}
          onClick={generatePDF}
          disabled={generatingPDF}
        >
          {generatingPDF ? "⏳ Формируем PDF..." : "📄 Сформировать PDF"}
        </button>
      </div>
    </div>
  );
}