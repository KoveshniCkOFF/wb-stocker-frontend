import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";

const FLASK_API = `http://${window.location.hostname}:5001`;
const AUTO_SAVE_INTERVAL = 10 * 60 * 1000; // 10 минут

export default function SupplyPackingPage() {
  const [supplies, setSupplies] = useState([]);
  const [selectedSupply, setSelectedSupply] = useState(null);
  const [supplyItems, setSupplyItems] = useState([]);
  const [boxes, setBoxes] = useState([]);
  const [currentBox, setCurrentBox] = useState(null);
  const [scannedItems, setScannedItems] = useState([]);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [guideData, setGuideData] = useState({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [lastSaveTime, setLastSaveTime] = useState(null);
  
  const barcodeInputRef = useRef(null);

  // Загрузка списков поставок и восстановление сессии
  useEffect(() => {
    fetchSupplies();
    loadGuideData();
    restoreSession();
    
    // Запускаем автосохранение
    const autoSaveInterval = setInterval(saveSession, AUTO_SAVE_INTERVAL);
    
    return () => clearInterval(autoSaveInterval);
  }, []);

  // Восстановление сессии из localStorage
  const restoreSession = () => {
    try {
      const savedSession = localStorage.getItem('supplyPackingSession');
      if (savedSession) {
        const sessionData = JSON.parse(savedSession);
        setBoxes(sessionData.boxes || []);
        setScannedItems(sessionData.scannedItems || []);
        setCurrentBox(sessionData.currentBox || null);
        setCurrentSessionId(sessionData.sessionId);
        setSelectedSupply(sessionData.selectedSupply || null);
        
        if (sessionData.selectedSupply) {
          fetchSupplyItems(sessionData.selectedSupply);
        }
        
        setStatus(`✅ Восстановлена сессия от ${new Date(sessionData.lastSave).toLocaleString('ru-RU')}`);
      }
    } catch (error) {
      console.error("❌ Ошибка восстановления сессии:", error);
    }
  };

  // Сохранение сессии в localStorage
  const saveSession = useCallback(() => {
    try {
      const sessionData = {
        sessionId: currentSessionId || Date.now().toString(),
        boxes,
        scannedItems,
        currentBox,
        selectedSupply,
        lastSave: new Date().toISOString()
      };
      
      localStorage.setItem('supplyPackingSession', JSON.stringify(sessionData));
      setLastSaveTime(new Date());
      
      if (boxes.length > 0 || scannedItems.length > 0) {
        console.log("💾 Сессия автосохранена");
      }
    } catch (error) {
      console.error("❌ Ошибка сохранения сессии:", error);
    }
  }, [boxes, scannedItems, currentBox, selectedSupply, currentSessionId]);

  // Автосохранение при изменении данных
  useEffect(() => {
    if (boxes.length > 0 || scannedItems.length > 0) {
      const saveTimeout = setTimeout(saveSession, 2000); // Сохраняем через 2 секунды после изменений
      return () => clearTimeout(saveTimeout);
    }
  }, [boxes, scannedItems, saveSession]);

  // Загрузка полного справочника
  const loadGuideData = async () => {
    try {
      setStatus("🔄 Загружаем полный справочник...");
      const response = await fetch('/Справочник.xlsx');
      
      if (!response.ok) {
        throw new Error(`Ошибка загрузки файла: ${response.status}`);
      }
      
      const arrayBuffer = await response.arrayBuffer();
      
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(arrayBuffer, { type: 'arraybuffer' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      
      // Парсим данные - предполагаем формат: Артикул, Баркод, GTIN
      const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      console.log("📋 Первые строки справочника:", data.slice(0, 5));
      
      // Создаем mapping: баркод -> артикул
      const mapping = {};
      let validEntries = 0;
      
      // Пропускаем заголовок и обрабатываем данные
      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (row && row.length >= 2) {
          const article = String(row[0] || '').trim(); // Артикул
          const barcode = String(row[1] || '').trim(); // Баркод
          
          if (barcode && article && barcode.length > 3) {
            // Обрабатываем случай, когда несколько баркодов через ;
            const barcodes = barcode.split(';').map(b => b.trim());
            barcodes.forEach(singleBarcode => {
              if (singleBarcode && singleBarcode.length > 3) {
                mapping[singleBarcode] = article;
                validEntries++;
              }
            });
          }
        }
      }
      
      setGuideData(mapping);
      setStatus(`✅ Загружен полный справочник: ${validEntries} записей`);
      console.log("🗂️ Примеры из справочника:", Object.entries(mapping).slice(0, 5));
      
    } catch (error) {
      console.error("❌ Ошибка загрузки справочника:", error);
      setStatus(`❌ Ошибка загрузки справочника: ${error.message}`);
      
      // Создаем тестовые данные для демонстрации
      const testMapping = {
        '5220478201050': 'w-426/Белый/44',
        '5220641604053': 'b-144/темно-серый/42', 
        '5220641603056': 'b-144/темно-серый/40',
        '5220641601052': 'b-144/темно-серый/36',
        '5220641602059': 'b-144/темно-серый/38',
        '5220642104057': 'b-145/джинс/42',
        '5220642103050': 'b-145/джинс/40',
        '5220642101056': 'b-145/джинс/36',
        '5220642102053': 'b-145/джинс/38',
        '5220641804057': 'b-145/светло-серый/42',
        '5220641803050': 'b-145/светло-серый/40',
        '5220641801056': 'b-145/светло-серый/36',
        '5220641802053': 'b-145/светло-серый/38'
      };
      
      setGuideData(testMapping);
      setStatus(prev => prev + " | Используются тестовые данные");
    }
  };

  const fetchSupplies = async () => {
    try {
      const response = await axios.get(`${FLASK_API}/api/supplies`);
      setSupplies(response.data);
    } catch (error) {
      console.error("Ошибка загрузки списков:", error);
    }
  };

  const fetchSupplyItems = async (supplyId) => {
    setLoading(true);
    try {
      const response = await axios.get(`${FLASK_API}/api/supply/${supplyId}`);
      setSupplyItems(response.data);
      setSelectedSupply(supplyId);
      
      // Создаем новую сессию при выборе списка
      if (!currentSessionId) {
        const newSessionId = Date.now().toString();
        setCurrentSessionId(newSessionId);
      }
      
      setStatus(`✅ Загружено ${response.data.length} позиций`);
    } catch (error) {
      console.error("Ошибка загрузки товаров:", error);
      setStatus("❌ Ошибка загрузки товаров");
    } finally {
      setLoading(false);
    }
  };

  // Создание нового короба
  const createNewBox = () => {
    const boxNumber = boxes.length + 1;
    const newBox = {
      id: Date.now(),
      number: boxNumber,
      items: [],
      createdAt: new Date().toISOString()
    };
    
    setBoxes(prev => [...prev, newBox]);
    setCurrentBox(newBox);
    setStatus(`📦 Создан короб №${boxNumber}`);
    
    // Фокусируемся на поле ввода баркода
    setTimeout(() => {
      if (barcodeInputRef.current) {
        barcodeInputRef.current.focus();
      }
    }, 100);
  };

  // Закрытие текущего короба
  const closeCurrentBox = () => {
    if (currentBox && currentBox.items.length > 0) {
      setStatus(`✅ Короб №${currentBox.number} закрыт (${currentBox.items.length} товаров)`);
    }
    setCurrentBox(null);
  };

  // Обработка сканирования баркода
  const handleBarcodeScan = (e) => {
    if (e.key === 'Enter' && barcodeInput.trim()) {
      processBarcode(barcodeInput.trim());
      setBarcodeInput("");
    }
  };

  const processBarcode = (barcode) => {
    console.log(`🔍 Сканируем баркод: ${barcode}`);
    console.log(`📚 Доступно записей в справочнике: ${Object.keys(guideData).length}`);
    
    // Ищем артикул в справочнике
    const article = guideData[barcode];
    
    if (!article) {
      setStatus(`❌ Баркод "${barcode}" не найден в справочнике`);
      console.log("❌ Баркод не найден. Доступные баркоды:", Object.keys(guideData).slice(0, 10));
      return;
    }

    console.log(`✅ Найден артикул: ${article}`);

    // Ищем товар в списке поставки
    const supplyItem = supplyItems.find(item => {
      const itemKey = `${item.root_article}/${item.color}/${item.size}`;
      console.log(`🔍 Сравниваем: "${itemKey}" с "${article}"`);
      return itemKey === article;
    });

    if (!supplyItem) {
      setStatus(`❌ Товар "${article}" не найден в списке поставки`);
      console.log("❌ Товар не найден в поставке. Доступные товары:", supplyItems.map(item => 
        `${item.root_article}/${item.color}/${item.size}`
      ).slice(0, 5));
      return;
    }

    // Проверяем, не отсканирован ли уже этот товар
    const alreadyScanned = scannedItems.find(item => 
      item.barcode === barcode && item.boxId === currentBox?.id
    );

    if (alreadyScanned) {
      setStatus(`⚠️ Товар "${article}" уже отсканирован в этом коробе`);
      return;
    }

    // Создаем запись об отсканированном товаре
    const scannedItem = {
      id: Date.now(),
      barcode,
      article,
      rootArticle: supplyItem.root_article,
      color: supplyItem.color,
      size: supplyItem.size,
      plannedQuantity: supplyItem.amount,
      actualQuantity: supplyItem.amount, // Предлагаем плановое количество по умолчанию
      boxId: currentBox?.id,
      timestamp: new Date().toISOString()
    };

    // Добавляем в текущий короб
    if (currentBox) {
      setCurrentBox(prev => ({
        ...prev,
        items: [...prev.items, scannedItem]
      }));
      
      setBoxes(prev => prev.map(box => 
        box.id === currentBox.id 
          ? { ...box, items: [...box.items, scannedItem] }
          : box
      ));
    }

    // Добавляем в общий список отсканированных
    setScannedItems(prev => [...prev, scannedItem]);
    
    setStatus(`✅ Добавлен: ${article}`);
  };

  // Обновление количества в коробе
  const updateItemQuantity = (itemId, newQuantity) => {
    const quantity = parseInt(newQuantity) || 0;
    
    if (currentBox) {
      setCurrentBox(prev => ({
        ...prev,
        items: prev.items.map(item => 
          item.id === itemId ? { ...item, actualQuantity: quantity } : item
        )
      }));
      
      setBoxes(prev => prev.map(box => 
        box.id === currentBox.id 
          ? { 
              ...box, 
              items: box.items.map(item => 
                item.id === itemId ? { ...item, actualQuantity: quantity } : item
              )
            }
          : box
      ));
    }
    
    setScannedItems(prev => prev.map(item => 
      item.id === itemId ? { ...item, actualQuantity: quantity } : item
    ));
  };

  // Удаление товара из короба
  const removeItemFromBox = (itemId) => {
    if (currentBox) {
      setCurrentBox(prev => ({
        ...prev,
        items: prev.items.filter(item => item.id !== itemId)
      }));
      
      setBoxes(prev => prev.map(box => 
        box.id === currentBox.id 
          ? { ...box, items: box.items.filter(item => item.id !== itemId) }
          : box
      ));
    }
    
    setScannedItems(prev => prev.filter(item => item.id !== itemId));
  };

  // Получение статистики по товару
  const getItemStats = (article) => {
    const planned = supplyItems.find(item => 
      `${item.root_article}/${item.color}/${item.size}` === article
    )?.amount || 0;
    
    const scanned = scannedItems
      .filter(item => item.article === article)
      .reduce((sum, item) => sum + item.actualQuantity, 0);
    
    return { planned, scanned, remaining: planned - scanned };
  };

  // Ручное сохранение сессии
  const handleManualSave = () => {
    saveSession();
    setStatus(`💾 Сессия сохранена в ${new Date().toLocaleTimeString('ru-RU')}`);
  };

  // Очистка сессии
  const clearSession = () => {
    if (window.confirm("Вы уверены, что хотите очистить текущую сессию? Все данные будут потеряны.")) {
      localStorage.removeItem('supplyPackingSession');
      setBoxes([]);
      setScannedItems([]);
      setCurrentBox(null);
      setCurrentSessionId(null);
      setSelectedSupply(null);
      setSupplyItems([]);
      setStatus("🗑️ Сессия очищена");
    }
  };

  // Функция для рендеринга матрицы поставки
  const renderSupplyMatrix = () => {
    // Группируем товары по артикулам
    const articlesMap = {};
    supplyItems.forEach(item => {
      const article = item.root_article;
      if (!articlesMap[article]) {
        articlesMap[article] = {
          colors: [],
          sizes: [],
          data: {}
        };
      }
      
      if (!articlesMap[article].colors.includes(item.color)) {
        articlesMap[article].colors.push(item.color);
      }
      
      if (!articlesMap[article].sizes.includes(item.size)) {
        articlesMap[article].sizes.push(item.size);
      }
      
      if (!articlesMap[article].data[item.color]) {
        articlesMap[article].data[item.color] = {};
      }
      
      const articleKey = `${article}/${item.color}/${item.size}`;
      const stats = getItemStats(articleKey);
      
      articlesMap[article].data[item.color][item.size] = {
        amount: item.amount,
        planned: stats.planned,
        scanned: stats.scanned,
        remaining: stats.remaining,
        supplyItem: item
      };
    });

    // Сортируем размеры
    Object.values(articlesMap).forEach(article => {
      article.sizes.sort((a, b) => {
        const numA = parseInt(a);
        const numB = parseInt(b);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        return String(a).localeCompare(String(b));
      });
    });

    return Object.entries(articlesMap).map(([article, data]) => (
      <div key={article} style={{ marginBottom: 25 }}>
        <h4 style={{ 
          margin: "0 0 10px 0", 
          padding: "8px 12px",
          background: "linear-gradient(45deg, #3a3a5d, #2a2a4d)",
          borderRadius: 6,
          fontSize: 14
        }}>
          🏷️ {article}
        </h4>
        
        <div style={{ overflowX: "auto" }}>
          <table style={{ 
            borderCollapse: "collapse", 
            width: "100%",
            minWidth: "400px"
          }}>
            <thead>
              <tr>
                <th style={matrixThStyle}>Цвет / Размер</th>
                {data.sizes.map(size => (
                  <th key={size} style={matrixThStyle}>
                    {size}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.colors.map(color => (
                <tr key={color}>
                  <td style={matrixTdStyleLeft}>{color}</td>
                  {data.sizes.map(size => {
                    const cell = data.data[color]?.[size];
                    if (!cell) {
                      return <td key={size} style={matrixEmptyCellStyle}></td>;
                    }
                    
                    // Определяем стиль ячейки в зависимости от статуса
                    const cellStyle = getMatrixCellStyle(cell);
                    
                    return (
                      <td
                        key={size}
                        style={cellStyle}
                        title={`План: ${cell.planned} | Отсканировано: ${cell.scanned} | Осталось: ${cell.remaining}`}
                      >
                        <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                          {cell.scanned > 0 ? `${cell.scanned}/` : ''}{cell.planned}
                        </div>
                        {cell.remaining > 0 && cell.scanned > 0 && (
                          <div style={{ fontSize: "10px", color: "#ffa726", marginTop: "2px" }}>
                            +{cell.remaining}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ));
  };

  // Стили для матрицы
  const matrixThStyle = {
    border: "1px solid #555",
    padding: "8px 6px",
    background: "#2a2a3d",
    textAlign: "center",
    fontSize: "12px",
    fontWeight: "600",
    minWidth: "50px"
  };

  const matrixTdStyleLeft = {
    border: "1px solid #555",
    padding: "8px 10px",
    background: "#2a2a3d",
    textAlign: "left",
    fontSize: "12px",
    fontWeight: "500",
    minWidth: "120px"
  };

  const matrixEmptyCellStyle = {
    border: "1px solid #444",
    padding: "8px 6px",
    background: "#1a1a2e",
    textAlign: "center",
    minWidth: "50px"
  };

  // Функция для определения стиля ячейки матрицы
  const getMatrixCellStyle = (cell) => {
    const baseStyle = {
      border: "1px solid #555",
      padding: "8px 6px",
      textAlign: "center",
      minWidth: "50px",
      fontSize: "11px",
      transition: "all 0.2s ease",
      cursor: "pointer"
    };

    if (cell.remaining === 0 && cell.scanned > 0) {
      // Все отсканировано - зеленый
      return {
        ...baseStyle,
        background: "linear-gradient(135deg, #4CAF50, #45a049)",
        color: "#fff",
        fontWeight: "bold"
      };
    } else if (cell.scanned > 0 && cell.remaining > 0) {
      // Частично отсканировано - оранжевый
      return {
        ...baseStyle,
        background: "linear-gradient(135deg, #FF9800, #f57c00)",
        color: "#fff",
        fontWeight: "bold"
      };
    } else {
      // Не отсканировано или нет в плане - серый
      return {
        ...baseStyle,
        background: "#2a2a3d",
        color: "#ccc",
        border: "1px solid #444"
      };
    }
  };

  // Экспорт коробов в Excel в нужном формате (без пустых строк и "Короб")
  const exportBoxes = async () => {
    try {
      // Формируем данные в нужном формате - только баркоды и количества
      const exportData = [];
      
      boxes.forEach(box => {
        // Добавляем товары этого короба (без номера короба)
        box.items.forEach(item => {
          exportData.push({
            'Баркод': item.barcode,
            'Количество': item.actualQuantity
          });
        });
      });

      const response = await axios.post(`${FLASK_API}/api/export/boxes`, {
        boxes: exportData
      });

      if (response.data.status === "success") {
        setStatus(`✅ Данные экспортированы: ${response.data.file_path}`);
      }
    } catch (error) {
      console.error("Ошибка экспорта:", error);
      setStatus("❌ Ошибка экспорта");
    }
  };

  // Тестовое сканирование
  const testScan = (barcode) => {
    setBarcodeInput(barcode);
    setTimeout(() => {
      processBarcode(barcode);
      setBarcodeInput("");
    }, 100);
  };

  // Стили для анимированных кнопок
  const buttonStyle = (baseColor, disabled = false) => ({
    padding: "10px 20px",
    background: disabled ? "#666" : baseColor,
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    cursor: disabled ? "not-allowed" : "pointer",
    fontWeight: "600",
    transition: "all 0.3s ease",
    transform: "translateY(0)",
    boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
    position: "relative",
    overflow: "hidden"
  });

  const buttonHoverStyle = {
    transform: "translateY(-2px)",
    boxShadow: "0 4px 8px rgba(0,0,0,0.3)"
  };

  const buttonActiveStyle = {
    transform: "translateY(0)",
    boxShadow: "0 1px 2px rgba(0,0,0,0.2)"
  };

  return (
    <div style={{ 
      padding: 20, 
      color: "#fff", 
      background: "#1f1f2e", 
      minHeight: "100vh",
      fontFamily: "'Segoe UI', Tahoma, sans-serif"
    }}>
      {/* Заголовок */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center", 
        marginBottom: 30 
      }}>
        <div>
          <h1 style={{ 
            margin: 0, 
            background: "linear-gradient(45deg, #ff6b6b, #ffa726)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            display: "inline-block"
          }}>
            📦 Сборка поставки
          </h1>
          <div style={{ color: "#ccc", fontSize: 14, marginTop: 5 }}>
            Сканирование товаров и упаковка по коробам {currentSessionId && `(Сессия: ${currentSessionId})`}
          </div>
        </div>
        
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {lastSaveTime && (
            <div style={{ 
              background: "#2a2a3d", 
              padding: "6px 10px", 
              borderRadius: 6, 
              fontSize: 11,
              border: "1px solid #444",
              color: "#4CAF50"
            }}>
              💾 {lastSaveTime.toLocaleTimeString('ru-RU')}
            </div>
          )}
          
          {status && (
            <div style={{ 
              background: "#2a2a3d", 
              padding: "8px 12px", 
              borderRadius: 6, 
              fontSize: 12,
              border: "1px solid #444",
              maxWidth: "400px"
            }}>
              {status}
            </div>
          )}
        </div>
      </div>

      {/* Тестовые кнопки для демонстрации */}
      <div style={{ 
        background: "#2a2a3d", 
        padding: "10px 15px", 
        borderRadius: 8, 
        marginBottom: 15,
        border: "1px solid #444"
      }}>
        <div style={{ fontSize: 12, color: "#ccc", marginBottom: 5 }}>🧪 Тестовые баркоды:</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {Object.keys(guideData).slice(0, 5).map(barcode => (
            <button
              key={barcode}
              onClick={() => testScan(barcode)}
              style={{
                padding: "4px 8px",
                background: "#4CAF50",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                fontSize: "11px",
                cursor: "pointer",
                transition: "all 0.2s ease",
                transform: "translateY(0)"
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = "translateY(-1px)";
                e.target.style.boxShadow = "0 2px 4px rgba(0,0,0,0.3)";
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = "translateY(0)";
                e.target.style.boxShadow = "none";
              }}
              onMouseDown={(e) => {
                e.target.style.transform = "translateY(0)";
              }}
              onMouseUp={(e) => {
                e.target.style.transform = "translateY(-1px)";
              }}
            >
              {barcode}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, height: "calc(100vh - 200px)" }}>
        {/* Левая колонка - Управление и список поставки */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Выбор списка поставки */}
          <div style={{ 
            background: "#2a2a3d", 
            padding: 20, 
            borderRadius: 10,
            border: "1px solid #444"
          }}>
            <h3 style={{ margin: "0 0 15px 0" }}>📋 Выбор списка поставки</h3>
            <select
              value={selectedSupply || ""}
              onChange={(e) => fetchSupplyItems(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                background: "#1a1a2e",
                color: "#fff",
                border: "1px solid #555",
                borderRadius: 6,
                marginBottom: 10,
                transition: "all 0.2s ease"
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "#4CAF50";
                e.target.style.boxShadow = "0 0 0 2px rgba(76, 175, 80, 0.2)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "#555";
                e.target.style.boxShadow = "none";
              }}
            >
              <option value="">-- выберите список --</option>
              {supplies.map(supply => (
                <option key={supply.id} value={supply.id}>
                  {supply.name} ({supply.date_created})
                </option>
              ))}
            </select>
          </div>

          {/* Управление коробами */}
          <div style={{ 
            background: "#2a2a3d", 
            padding: 20, 
            borderRadius: 10,
            border: "1px solid #444"
          }}>
            <h3 style={{ margin: "0 0 15px 0" }}>🎯 Управление коробами</h3>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                onClick={createNewBox}
                disabled={!selectedSupply}
                style={buttonStyle("#4CAF50", !selectedSupply)}
                onMouseEnter={(e) => !selectedSupply || Object.assign(e.target.style, buttonHoverStyle)}
                onMouseLeave={(e) => !selectedSupply || Object.assign(e.target.style, { transform: "translateY(0)", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" })}
                onMouseDown={(e) => !selectedSupply || Object.assign(e.target.style, buttonActiveStyle)}
                onMouseUp={(e) => !selectedSupply || Object.assign(e.target.style, buttonHoverStyle)}
              >
                📦 Новый короб
              </button>
              
              <button
                onClick={closeCurrentBox}
                disabled={!currentBox}
                style={buttonStyle("#FF9800", !currentBox)}
                onMouseEnter={(e) => !currentBox || Object.assign(e.target.style, buttonHoverStyle)}
                onMouseLeave={(e) => !currentBox || Object.assign(e.target.style, { transform: "translateY(0)", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" })}
                onMouseDown={(e) => !currentBox || Object.assign(e.target.style, buttonActiveStyle)}
                onMouseUp={(e) => !currentBox || Object.assign(e.target.style, buttonHoverStyle)}
              >
                ✅ Закрыть короб
              </button>
              
              <button
                onClick={exportBoxes}
                disabled={boxes.length === 0}
                style={buttonStyle("#2196F3", boxes.length === 0)}
                onMouseEnter={(e) => boxes.length === 0 || Object.assign(e.target.style, buttonHoverStyle)}
                onMouseLeave={(e) => boxes.length === 0 || Object.assign(e.target.style, { transform: "translateY(0)", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" })}
                onMouseDown={(e) => boxes.length === 0 || Object.assign(e.target.style, buttonActiveStyle)}
                onMouseUp={(e) => boxes.length === 0 || Object.assign(e.target.style, buttonHoverStyle)}
              >
                💾 Экспорт
              </button>

              <button
                onClick={handleManualSave}
                disabled={boxes.length === 0 && scannedItems.length === 0}
                style={buttonStyle("#9C27B0", boxes.length === 0 && scannedItems.length === 0)}
                onMouseEnter={(e) => (boxes.length === 0 && scannedItems.length === 0) || Object.assign(e.target.style, buttonHoverStyle)}
                onMouseLeave={(e) => (boxes.length === 0 && scannedItems.length === 0) || Object.assign(e.target.style, { transform: "translateY(0)", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" })}
                onMouseDown={(e) => (boxes.length === 0 && scannedItems.length === 0) || Object.assign(e.target.style, buttonActiveStyle)}
                onMouseUp={(e) => (boxes.length === 0 && scannedItems.length === 0) || Object.assign(e.target.style, buttonHoverStyle)}
              >
                💾 Сохранить
              </button>

              <button
                onClick={clearSession}
                style={buttonStyle("#f44336")}
                onMouseEnter={(e) => Object.assign(e.target.style, buttonHoverStyle)}
                onMouseLeave={(e) => Object.assign(e.target.style, { transform: "translateY(0)", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" })}
                onMouseDown={(e) => Object.assign(e.target.style, buttonActiveStyle)}
                onMouseUp={(e) => Object.assign(e.target.style, buttonHoverStyle)}
              >
                🗑️ Очистить
              </button>
            </div>

            {/* Поле для сканирования */}
            {currentBox && (
              <div style={{ marginTop: 15 }}>
                <label style={{ display: "block", marginBottom: 8, fontSize: 14 }}>
                  🔍 Сканирование (Enter для добавления):
                </label>
                <input
                  ref={barcodeInputRef}
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyPress={handleBarcodeScan}
                  placeholder="Отсканируйте баркод..."
                  style={{
                    width: "100%",
                    padding: "10px",
                    background: "#1a1a2e",
                    color: "#fff",
                    border: "2px solid #4CAF50",
                    borderRadius: "6px",
                    fontSize: "16px",
                    transition: "all 0.2s ease",
                    boxShadow: "0 2px 4px rgba(76, 175, 80, 0.2)"
                  }}
                  onFocus={(e) => {
                    e.target.style.boxShadow = "0 2px 8px rgba(76, 175, 80, 0.4)";
                    e.target.style.transform = "translateY(-1px)";
                  }}
                  onBlur={(e) => {
                    e.target.style.boxShadow = "0 2px 4px rgba(76, 175, 80, 0.2)";
                    e.target.style.transform = "translateY(0)";
                  }}
                />
              </div>
            )}
          </div>

          {/* Список поставки в виде матриц */}
          <div style={{ 
            background: "#2a2a3d", 
            padding: 20, 
            borderRadius: 10,
            border: "1px solid #444",
            flex: 1,
            overflow: "auto"
          }}>
            <h3 style={{ margin: "0 0 15px 0" }}>
              📄 Список поставки {supplyItems.length > 0 && `(${supplyItems.length} позиций)`}
            </h3>
            
            {loading ? (
              <div style={{ textAlign: "center", padding: 20, color: "#ccc" }}>
                Загрузка...
              </div>
            ) : supplyItems.length === 0 ? (
              <div style={{ textAlign: "center", padding: 20, color: "#ccc" }}>
                Выберите список поставки
              </div>
            ) : (
              <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                {renderSupplyMatrix()}
              </div>
            )}
          </div>
        </div>

        {/* Правая колонка - Текущий короб и список коробов */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Текущий короб */}
          {currentBox ? (
            <div style={{ 
              background: "#2a2a3d", 
              padding: 20, 
              borderRadius: 10,
              border: "2px solid #4CAF50",
              flex: 1,
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 4px 12px rgba(76, 175, 80, 0.3)",
              transition: "all 0.3s ease"
            }}>
              <div style={{ 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "center",
                marginBottom: 15
              }}>
                <h3 style={{ margin: 0 }}>📦 Короб №{currentBox.number}</h3>
                <div style={{ 
                  background: "#4CAF50", 
                  padding: "4px 8px", 
                  borderRadius: "12px",
                  fontSize: "12px",
                  fontWeight: "bold",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
                }}>
                  {currentBox.items.length} товаров
                </div>
              </div>
              
              {currentBox.items.length === 0 ? (
                <div style={{ 
                  textAlign: "center", 
                  padding: 40, 
                  color: "#ccc",
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}>
                  Начните сканировать товары...
                </div>
              ) : (
                <div style={{ flex: 1, overflowY: "auto" }}>
                  {currentBox.items.map((item, index) => (
                    <BoxItem
                      key={item.id}
                      item={item}
                      index={index}
                      onQuantityChange={updateItemQuantity}
                      onRemove={removeItemFromBox}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ 
              background: "#2a2a3d", 
              padding: 40, 
              borderRadius: 10,
              border: "2px dashed #666",
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              color: "#ccc",
              transition: "all 0.3s ease"
            }}>
              <div>
                <div style={{ fontSize: 48, marginBottom: 10 }}>📦</div>
                <div>Создайте новый короб для начала работы</div>
              </div>
            </div>
          )}

          {/* Список коробов */}
          <div style={{ 
            background: "#2a2a3d", 
            padding: 20, 
            borderRadius: 10,
            border: "1px solid #444",
            maxHeight: "200px",
            overflowY: "auto"
          }}>
            <h3 style={{ margin: "0 0 15px 0" }}>📋 Все короба ({boxes.length})</h3>
            
            {boxes.length === 0 ? (
              <div style={{ textAlign: "center", color: "#ccc", padding: 10 }}>
                Короба не созданы
              </div>
            ) : (
              boxes.map(box => (
                <div
                  key={box.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    background: box.id === currentBox?.id ? "rgba(76, 175, 80, 0.2)" : 
                               "rgba(255,255,255,0.05)",
                    border: box.id === currentBox?.id ? "1px solid #4CAF50" : "1px solid transparent",
                    borderRadius: "6px",
                    marginBottom: "8px",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    transform: "translateY(0)"
                  }}
                  onClick={() => setCurrentBox(box)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-1px)";
                    e.currentTarget.style.boxShadow = "0 2px 4px rgba(0,0,0,0.2)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  <div>
                    <span style={{ fontWeight: "bold" }}>Короб №{box.number}</span>
                    <div style={{ fontSize: 12, color: "#ccc" }}>
                      {new Date(box.createdAt).toLocaleTimeString('ru-RU')}
                    </div>
                  </div>
                  <div style={{ 
                    background: "#666", 
                    padding: "2px 6px", 
                    borderRadius: "8px",
                    fontSize: 12
                  }}>
                    {box.items.length} шт
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Компонент товара в коробе (остается без изменений)
// ... (компонент BoxItem остается таким же как в предыдущем коде)

// Компонент товара в коробе
function BoxItem({ item, index, onQuantityChange, onRemove }) {
  const [quantity, setQuantity] = useState(item.actualQuantity);
  const inputRef = useRef(null);

  useEffect(() => {
    // Автофокус на поле ввода при добавлении нового товара
    if (index === 0 && inputRef.current) {
      setTimeout(() => {
        inputRef.current.focus();
        inputRef.current.select();
      }, 100);
    }
  }, [index]);

  const handleQuantityChange = (e) => {
    const newQuantity = parseInt(e.target.value) || 0;
    setQuantity(newQuantity);
  };

  const handleQuantityBlur = () => {
    onQuantityChange(item.id, quantity);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      onQuantityChange(item.id, quantity);
      e.target.blur();
    }
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        padding: "12px",
        background: index % 2 === 0 ? "rgba(255,255,255,0.05)" : "transparent",
        borderBottom: "1px solid #444",
        transition: "all 0.2s ease"
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "rgba(255,255,255,0.1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = index % 2 === 0 ? "rgba(255,255,255,0.05)" : "transparent";
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: "bold", fontSize: 14 }}>{item.article}</div>
        <div style={{ fontSize: 12, color: "#ccc" }}>
          Баркод: {item.barcode} | План: {item.plannedQuantity}
        </div>
      </div>
      
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <input
          ref={inputRef}
          type="number"
          value={quantity}
          onChange={handleQuantityChange}
          onBlur={handleQuantityBlur}
          onKeyPress={handleKeyPress}
          min="0"
          style={{
            width: 60,
            padding: "4px 8px",
            background: "#1a1a2e",
            color: "#fff",
            border: "1px solid #555",
            borderRadius: "4px",
            textAlign: "center",
            transition: "all 0.2s ease"
          }}
          onFocus={(e) => {
            e.target.style.borderColor = "#4CAF50";
            e.target.style.boxShadow = "0 0 0 2px rgba(76, 175, 80, 0.2)";
          }}
          onBlur={(e) => {
            e.target.style.borderColor = "#555";
            e.target.style.boxShadow = "none";
          }}
        />
        
        <button
          onClick={() => onRemove(item.id)}
          style={{
            background: "none",
            border: "none",
            color: "#ff6b6b",
            cursor: "pointer",
            fontSize: 16,
            padding: "4px 8px",
            borderRadius: "4px",
            transition: "all 0.2s ease",
            transform: "scale(1)"
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = "scale(1.1)";
            e.target.style.background = "rgba(255, 107, 107, 0.1)";
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = "scale(1)";
            e.target.style.background = "none";
          }}
          title="Удалить из короба"
        >
          ×
        </button>
      </div>
    </div>
  );
}