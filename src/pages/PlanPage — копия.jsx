import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import * as XLSX from 'xlsx';

// Динамический адрес Flask API
const FLASK_API = `http://${window.location.hostname}:5001`;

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

  // 🆕 СОСТОЯНИЯ ДЛЯ ФИЛЬТРАЦИИ МАТРИЦЫ
  const [matrixFilter, setMatrixFilter] = useState({
    article: '',
    color: '',
    state: 'all' // all, not_marked, reserved, marked
  });

  // Минималистичные неоновые цвета
  const neonColors = ["#00f2fe", "#4facfe", "#a855f7"];

  // 🆕 КОМПОНЕНТ ПРОГРЕСС-БАРА
  const ProgressBar = ({ stats }) => {
    const total = stats.total_items || 1;
    const notMarked = total - (stats.reserved_items || 0) - (stats.marked_items || 0);
    const reserved = stats.reserved_items || 0;
    const marked = stats.marked_items || 0;
    
    const notMarkedPercent = (notMarked / total * 100).toFixed(0);
    const reservedPercent = (reserved / total * 100).toFixed(0);
    const markedPercent = (marked / total * 100).toFixed(0);

    return (
      <div style={{
        marginTop: '12px',
        marginBottom: '8px'
      }}>
        {/* Легенда */}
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
        
        {/* Прогресс-бар */}
        <div style={{
          display: 'flex',
          height: '8px',
          borderRadius: '4px',
          overflow: 'hidden',
          background: 'rgba(255,255,255,0.1)',
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.3)'
        }}>
          <div 
            style={{
              width: `${notMarkedPercent}%`,
              background: '#4a5568',
              height: '100%',
              transition: 'width 0.3s ease',
              position: 'relative'
            }} 
            title={`Не отложено: ${notMarked} позиций`}
          />
          <div 
            style={{
              width: `${reservedPercent}%`,
              background: '#48bb78',
              height: '100%',
              transition: 'width 0.3s ease',
              position: 'relative'
            }} 
            title={`Отложено: ${reserved} позиций`}
          />
          <div 
            style={{
              width: `${markedPercent}%`,
              background: '#4299e1',
              height: '100%',
              transition: 'width 0.3s ease',
              position: 'relative'
            }} 
            title={`Маркировано: ${marked} позиций`}
          />
        </div>
        
        {/* Детальная статистика */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '11px',
          color: '#ccc',
          marginTop: '6px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#4a5568'
            }} />
            <span>{notMarked}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#48bb78'
            }} />
            <span>{reserved}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#4299e1'
            }} />
            <span>{marked}</span>
          </div>
        </div>
      </div>
    );
  };

  // 🆕 ФИЛЬТРАЦИЯ МАТРИЦЫ
  const filteredMatrixData = useMemo(() => {
    return Object.entries(matrixData).filter(([art, data]) => {
      const matchesArticle = art.toLowerCase().includes(matrixFilter.article.toLowerCase());
      const matchesColor = !matrixFilter.color || data.colors.some(color => 
        color.toLowerCase().includes(matrixFilter.color.toLowerCase())
      );
      const hasMatchingState = !matrixFilter.state || matrixFilter.state === 'all' || 
        Object.values(data.data).some(colorData => 
          Object.values(colorData).some(cell => 
            matrixFilter.state === 'reserved' ? cell.state === 1 :
            matrixFilter.state === 'marked' ? cell.state === 2 :
            matrixFilter.state === 'not_marked' ? cell.state === 0 : true
          )
        );
      
      return matchesArticle && matchesColor && hasMatchingState;
    });
  }, [matrixData, matrixFilter]);

  // Получаем список всех поставок и их статистику
  const fetchSupplies = async () => {
    try {
      const res = await axios.get(`${FLASK_API}/api/supplies`);
      const supplies = res.data;
      setSupplyLists(supplies);
      
      // Загружаем статистику для каждого списка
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
    const newVal = prompt("Введите новое количество:");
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

  // Получение стиля ячейки в зависимости от состояния
  const getCellStyle = (cell, isHovered = false) => {
    const baseStyle = {
      border: "1px solid rgba(255,255,255,0.1)",
      padding: "8px",
      textAlign: "center",
      transition: "all 0.2s ease",
      color: "#fff",
      minWidth: 60,
      cursor: cell && cell.amount ? "pointer" : "default",
      fontWeight: "bold",
      borderRadius: "4px",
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
          background: isHovered ? "rgba(0, 255, 0, 0.3)" : "rgba(0, 255, 0, 0.2)",
          border: "1px solid rgba(0, 255, 0, 0.5)",
          boxShadow: isHovered ? "0 0 8px rgba(0, 255, 0, 0.4)" : "none",
        };
      case 2: // Маркировано
        return { 
          ...baseStyle, 
          background: isHovered ? "rgba(30, 144, 255, 0.3)" : "rgba(30, 144, 255, 0.2)",
          border: "1px solid rgba(30, 144, 255, 0.5)",
          boxShadow: isHovered ? "0 0 8px rgba(30, 144, 255, 0.4)" : "none",
        };
      default: // Не отложено
        return { 
          ...baseStyle, 
          background: isHovered ? "rgba(42, 42, 61, 0.8)" : "rgba(42, 42, 61, 0.6)",
          border: "1px solid rgba(0, 242, 254, 0.1)",
        };
    }
  };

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
                return `<td class="${bgClass}">${amount}</td>`;
              })
              .join("");
            
            return `<tr>
              <td style="text-align:left;padding:6px 8px">${color}</td>
              ${cells}
              <td class="total-column" style="border-left: 2px solid #000; background: #f9f9f9;"></td>
            </tr>`;
          })
          .join("");
        
        return `
          <h3 style="margin:14px 0 6px 0;">Артикул: ${art}</h3>
          <table cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr>
                <th style="padding:6px 8px;text-align:left">Цвет / Размер</th>
                ${val.sizes.map((s) => `<th style="padding:6px 8px">${s}</th>`).join("")}
                <th style="padding:6px 8px; border-left: 2px solid #000; background: #e0e0e0;">Итого</th>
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

  // State для ховера ячеек
  const [hoveredCell, setHoveredCell] = useState(null);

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
          padding: 20,
          minHeight: "100vh",
          fontFamily: "'Segoe UI', Tahoma, sans-serif",
        }}
      >
        <h2 style={{ 
          marginBottom: 20,
          background: "linear-gradient(45deg, #00f2fe, #4facfe)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          fontWeight: "bold",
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
                padding: "12px 16px",
                fontSize: "16px",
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
          gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", 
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
                  padding: 20,
                  cursor: "pointer",
                  border: `1px solid ${neonColor}30`,
                  transition: "all 0.3s ease",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = `0 8px 25px ${neonColor}20`;
                  e.currentTarget.style.borderColor = `${neonColor}60`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                  e.currentTarget.style.borderColor = `${neonColor}30`;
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
                    e.currentTarget.style.background = "rgba(255, 59, 48, 0.3)";
                    e.currentTarget.style.transform = "scale(1.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255, 59, 48, 0.2)";
                    e.currentTarget.style.transform = "scale(1)";
                  }}
                >
                  {deletingId === supply.id ? "⏳" : "×"}
                </button>

                {/* Заголовок */}
                <h3 style={{ 
                  color: neonColor,
                  margin: "0 0 8px 0",
                  fontSize: "18px",
                  fontWeight: "bold",
                  paddingRight: 40
                }}>
                  {supply.name}
                </h3>

                {/* Дата создания */}
                <div style={{ 
                  color: "#888",
                  fontSize: "14px",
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
                    <div style={{ color: "#00f2fe", fontSize: "12px" }}>Позиций</div>
                    <div style={{ fontWeight: "bold", color: "#00f2fe" }}>{stats.total_items}</div>
                  </div>
                  <div style={{ 
                    background: "rgba(0,255,0,0.05)",
                    padding: "8px",
                    borderRadius: 6,
                    textAlign: "center"
                  }}>
                    <div style={{ color: "#00ff00", fontSize: "12px" }}>Отложено</div>
                    <div style={{ fontWeight: "bold", color: "#00ff00" }}>{stats.reserved_items}</div>
                  </div>
                  <div style={{ 
                    background: "rgba(30,144,255,0.05)",
                    padding: "8px",
                    borderRadius: 6,
                    textAlign: "center"
                  }}>
                    <div style={{ color: "#1e90ff", fontSize: "12px" }}>Маркировано</div>
                    <div style={{ fontWeight: "bold", color: "#1e90ff" }}>{stats.marked_items}</div>
                  </div>
                </div>

                {/* 🆕 ПРОГРЕСС-БАР */}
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
                    fontSize: "12px"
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
                  fontSize: "14px",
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
        padding: 20,
        minHeight: "100vh",
        fontFamily: "'Segoe UI', Tahoma, sans-serif",
      }}
    >
      <button
        onClick={() => setSelectedSupply(null)}
        style={{
          marginBottom: 20,
          padding: "8px 16px",
          borderRadius: 6,
          border: "none",
          cursor: "pointer",
          background: "rgba(42, 42, 61, 0.6)",
          color: "#00f2fe",
          fontWeight: "bold",
          border: "1px solid rgba(0, 242, 254, 0.3)",
          transition: "all 0.2s ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "rgba(0, 242, 254, 0.1)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
        }}
      >
        ← Назад к спискам
      </button>

      {/* 🆕 ПАНЕЛЬ ФИЛЬТРОВ МАТРИЦЫ */}
      <div style={{
        background: "rgba(42, 42, 61, 0.4)",
        padding: '16px',
        borderRadius: '8px',
        marginBottom: '20px',
        border: "1px solid rgba(255,255,255,0.1)",
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap'
        }}>
          <span style={{ 
            color: "#00f2fe", 
            fontWeight: 'bold',
            fontSize: '14px'
          }}>
            Фильтры матрицы:
          </span>
          
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {/* Фильтр по артикулу */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ color: '#ccc', fontSize: '12px' }}>Артикул</label>
              <input
                type="text"
                placeholder="Поиск по артикулу..."
                value={matrixFilter.article}
                onChange={(e) => setMatrixFilter(prev => ({ ...prev, article: e.target.value }))}
                style={{
                  padding: '8px 12px',
                  background: "rgba(26, 26, 46, 0.6)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: '6px',
                  color: "#fff",
                  fontSize: '14px',
                  minWidth: '150px',
                  outline: 'none'
                }}
              />
            </div>

            {/* Фильтр по цвету */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ color: '#ccc', fontSize: '12px' }}>Цвет</label>
              <input
                type="text"
                placeholder="Поиск по цвету..."
                value={matrixFilter.color}
                onChange={(e) => setMatrixFilter(prev => ({ ...prev, color: e.target.value }))}
                style={{
                  padding: '8px 12px',
                  background: "rgba(26, 26, 46, 0.6)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: '6px',
                  color: "#fff",
                  fontSize: '14px',
                  minWidth: '150px',
                  outline: 'none'
                }}
              />
            </div>

            {/* Фильтр по состоянию */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ color: '#ccc', fontSize: '12px' }}>Статус</label>
              <select
                value={matrixFilter.state}
                onChange={(e) => setMatrixFilter(prev => ({ ...prev, state: e.target.value }))}
                style={{
                  padding: '8px 12px',
                  background: "rgba(26, 26, 46, 0.6)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: '6px',
                  color: "#fff",
                  fontSize: '14px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="all">Все статусы</option>
                <option value="not_marked">Только не отложено</option>
                <option value="reserved">Только отложено</option>
                <option value="marked">Только маркировано</option>
              </select>
            </div>

            {/* Кнопка сброса */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ color: 'transparent', fontSize: '12px' }}>Сброс</label>
              <button
                onClick={() => setMatrixFilter({ article: '', color: '', state: 'all' })}
                style={{
                  padding: '8px 16px',
                  background: 'rgba(255,59,48,0.2)',
                  border: '1px solid rgba(255,59,48,0.4)',
                  borderRadius: '6px',
                  color: '#ff3b30',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255,59,48,0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255,59,48,0.2)';
                }}
              >
                Сбросить
              </button>
            </div>
          </div>

          {/* Статистика фильтрации */}
          <div style={{ 
            marginLeft: 'auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '4px'
          }}>
            <div style={{ color: '#ccc', fontSize: '12px' }}>
              Найдено артикулов: <strong style={{ color: '#00f2fe' }}>{filteredMatrixData.length}</strong>
            </div>
            <div style={{ color: '#ccc', fontSize: '12px' }}>
              Всего артикулов: <strong style={{ color: '#4facfe' }}>{Object.keys(matrixData).length}</strong>
            </div>
          </div>
        </div>

        {/* Индикаторы активных фильтров */}
        {(matrixFilter.article || matrixFilter.color || matrixFilter.state !== 'all') && (
          <div style={{
            marginTop: '12px',
            padding: '8px 12px',
            background: 'rgba(0, 242, 254, 0.1)',
            border: '1px solid rgba(0, 242, 254, 0.3)',
            borderRadius: '4px',
            fontSize: '12px',
            color: '#00f2fe'
          }}>
            <strong>Активные фильтры:</strong>
            {matrixFilter.article && ` Артикул: "${matrixFilter.article}"`}
            {matrixFilter.color && ` Цвет: "${matrixFilter.color}"`}
            {matrixFilter.state !== 'all' && ` Статус: ${
              matrixFilter.state === 'not_marked' ? 'Не отложено' :
              matrixFilter.state === 'reserved' ? 'Отложено' : 'Маркировано'
            }`}
          </div>
        )}
      </div>

      {/* Статистика */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(4, 1fr)", 
        gap: 12, 
        marginBottom: 25 
      }}>
        <div style={{ 
          background: "rgba(42, 42, 61, 0.4)", 
          padding: 15, 
          borderRadius: 6, 
          textAlign: "center",
          border: "1px solid rgba(0, 242, 254, 0.1)",
        }}>
          <div style={{ color: "#00f2fe", fontSize: "14px" }}>Всего</div>
          <div style={{ fontWeight: "bold", fontSize: "20px", color: "#00f2fe" }}>{stats.total}</div>
        </div>
        <div style={{ 
          background: "rgba(42, 42, 61, 0.4)", 
          padding: 15, 
          borderRadius: 6, 
          textAlign: "center",
          border: "1px solid rgba(255,255,255,0.1)",
        }}>
          <div style={{ color: "#ccc", fontSize: "14px" }}>Не отложено</div>
          <div style={{ fontWeight: "bold", fontSize: "20px", color: "#ccc" }}>{stats.notMarked}</div>
        </div>
        <div style={{ 
          background: "rgba(0, 255, 0, 0.1)", 
          padding: 15, 
          borderRadius: 6, 
          textAlign: "center",
          border: "1px solid rgba(0, 255, 0, 0.3)",
        }}>
          <div style={{ color: "#00ff00", fontSize: "14px" }}>Отложено</div>
          <div style={{ fontWeight: "bold", fontSize: "20px", color: "#00ff00" }}>{stats.reserved}</div>
        </div>
        <div style={{ 
          background: "rgba(30, 144, 255, 0.1)", 
          padding: 15, 
          borderRadius: 6, 
          textAlign: "center",
          border: "1px solid rgba(30, 144, 255, 0.3)",
        }}>
          <div style={{ color: "#1e90ff", fontSize: "14px" }}>Маркировано</div>
          <div style={{ fontWeight: "bold", fontSize: "20px", color: "#1e90ff" }}>{stats.marked}</div>
        </div>
      </div>

      {/* Статус маркировки */}
      {markingStatus && (
        <div style={{ 
          background: "rgba(42, 42, 61, 0.4)", 
          padding: 15, 
          borderRadius: 6, 
          marginBottom: 20,
          whiteSpace: 'pre-wrap',
          fontSize: '14px',
          border: '1px solid rgba(168, 85, 247, 0.2)',
          color: "#a855f7"
        }}>
          {markingStatus}
        </div>
      )}

      {/* 🆕 ОТОБРАЖАЕМ ОТФИЛЬТРОВАННЫЕ ДАННЫЕ */}
      {filteredMatrixData.map(([art, val], artIndex) => (
        <div key={art} style={{ 
          marginBottom: 25,
          background: "rgba(42, 42, 61, 0.3)",
          borderRadius: 8,
          padding: 15,
          border: `1px solid ${getNeonColor(artIndex)}20`,
        }}>
          <h3 style={{ 
            color: getNeonColor(artIndex),
            marginBottom: 12
          }}>
            Артикул: {art}
          </h3>
          <div>
            <table
              style={{
                borderCollapse: "collapse",
                width: "100%",
              }}
            >
              <thead>
                <tr>
                  <th style={thStyle}>Цвет / Размер</th>
                  {val.sizes.map((size) => (
                    <th key={size} style={thStyle}>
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
                    <td style={thStyleLeft}>{color}</td>
                    {val.sizes.map((size) => {
                      if (!val.data[color]) val.data[color] = {};
                      if (!val.data[color][size])
                        val.data[color][size] = { amount: 0, checked: false, state: 0, id: null };
                      const cell = val.data[color][size];
                      const isEmpty = !cell || !cell.amount;
                      const cellKey = `${art}-${color}-${size}`;
                      const isHovered = hoveredCell === cellKey;

                      return (
                        <td
                          key={size}
                          onClick={() => {
                            if (!isEmpty) toggleChecked(art, color, size);
                          }}
                          onContextMenu={(e) => {
                            if (!isEmpty) {
                              e.preventDefault();
                              changeAmount(art, color, size);
                            }
                          }}
                          onMouseEnter={() => !isEmpty && setHoveredCell(cellKey)}
                          onMouseLeave={() => setHoveredCell(null)}
                          style={getCellStyle(cell, isHovered)}
                        >
                          {cell.amount === 0 ? "" : cell.amount}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {/* Сообщение если ничего не найдено после фильтрации */}
      {filteredMatrixData.length === 0 && Object.keys(matrixData).length > 0 && (
        <div style={{ 
          textAlign: "center", 
          padding: "40px 20px",
          background: "rgba(42, 42, 61, 0.3)",
          borderRadius: "8px",
          border: "1px solid rgba(255,255,255,0.1)"
        }}>
          <div style={{ fontSize: "48px", marginBottom: 16 }}>🔍</div>
          <h3 style={{ color: "#ccc", marginBottom: 8 }}>
            Ничего не найдено
          </h3>
          <p style={{ color: "#888" }}>
            Попробуйте изменить параметры фильтрации
          </p>
        </div>
      )}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 25 }}>
        <button
          style={{
            padding: "10px 20px",
            borderRadius: 6,
            border: "none",
            cursor: "pointer",
            background: "rgba(42, 42, 61, 0.6)",
            color: "#a855f7",
            fontWeight: "bold",
            fontSize: 14,
            border: "1px solid rgba(168, 85, 247, 0.3)",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(168, 85, 247, 0.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
          }}
          onClick={saveChanges}
        >
          💾 Сохранить изменения
        </button>

        <button
          style={{
            padding: "10px 20px",
            borderRadius: 6,
            border: "none",
            cursor: loadingMarking ? "not-allowed" : "pointer",
            background: loadingMarking 
              ? "rgba(102, 102, 102, 0.4)" 
              : "rgba(42, 42, 61, 0.6)",
            color: loadingMarking ? "#ccc" : "#1e90ff",
            fontWeight: "bold",
            fontSize: 14,
            border: "1px solid rgba(30, 144, 255, 0.3)",
            transition: "all 0.2s ease",
            opacity: loadingMarking ? 0.7 : 1,
          }}
          onMouseEnter={(e) => {
            if (!loadingMarking) {
              e.currentTarget.style.background = "rgba(30, 144, 255, 0.1)";
            }
          }}
          onMouseLeave={(e) => {
            if (!loadingMarking) {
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
            padding: "10px 20px",
            borderRadius: 6,
            border: "none",
            cursor: "pointer",
            background: "rgba(42, 42, 61, 0.6)",
            color: "#00f2fe",
            fontWeight: "bold",
            fontSize: 14,
            border: "1px solid rgba(0, 242, 254, 0.3)",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(0, 242, 254, 0.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(42, 42, 61, 0.6)";
          }}
          onClick={printSupply}
        >
          🖨️ Печать
        </button>
      </div>
    </div>
  );
}