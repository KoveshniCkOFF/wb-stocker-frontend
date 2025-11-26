// OzonArticleDetails.jsx - улучшенная версия с поддержкой списка допоставки
import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import Plot from "react-plotly.js";

const API_BASE = `http://${window.location.hostname}:8000`;
const FLASK_API = `http://${window.location.hostname}:5001`;

// Анимированный компонент кнопки (аналогичный WB)
const AnimatedButton = ({ children, onClick, neonColor = "#ff6b6b", ...props }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        padding: "8px 16px",
        borderRadius: 8,
        border: "none",
        cursor: "pointer",
        background: `linear-gradient(45deg, ${neonColor}, ${neonColor}80)`,
        color: "#fff",
        fontWeight: "bold",
        transition: "all 0.3s ease",
        transform: isHovered ? 'translateY(-2px)' : 'translateY(0px)',
        boxShadow: isHovered 
          ? `0 0 25px ${neonColor}80` 
          : `0 0 15px ${neonColor}50`,
        ...props.style
      }}
      {...props}
    >
      {children}
    </button>
  );
};

// Ультра-компактная карусель цветов
const CompactColorCarousel = ({ colors, selectedColor, onColorSelect }) => {
  const neonColors = ["#ff6b6b", "#ffa726", "#4facfe", "#a855f7", "#00f2fe"];

  const getNeonColor = (index) => neonColors[index % neonColors.length];

  return (
    <div style={{ 
      margin: "10px 0",
      background: "rgba(42, 42, 61, 0.4)",
      borderRadius: "8px",
      padding: "10px",
      backdropFilter: "blur(10px)",
      border: "1px solid rgba(255, 107, 107, 0.1)",
    }}>
      <div style={{ 
        display: "flex", 
        gap: "4px",
        overflowX: "auto",
        padding: "2px",
        scrollbarWidth: "none",
        msOverflowStyle: "none"
      }}>
        {colors.map((color, index) => (
          <ColorChip
            key={color}
            color={color}
            isSelected={color === selectedColor}
            neonColor={getNeonColor(index)}
            onClick={() => onColorSelect(color)}
          />
        ))}
      </div>

      <style jsx>{`
        div::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
};

// Ультра-компактный чип
const ColorChip = ({ color, isSelected, neonColor, onClick }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        flex: '0 0 auto',
        padding: "6px 10px",
        borderRadius: "16px",
        cursor: "pointer",
        background: isSelected 
          ? `linear-gradient(45deg, ${neonColor}20, ${neonColor}10)` 
          : isHovered 
          ? `linear-gradient(45deg, ${neonColor}10, transparent)`
          : "rgba(42, 42, 61, 0.6)",
        border: isSelected 
          ? `1px solid ${neonColor}` 
          : isHovered 
          ? `1px solid ${neonColor}50`
          : "1px solid rgba(255, 255, 255, 0.1)",
        transition: "all 0.2s ease",
        minWidth: "fit-content"
      }}
    >
      <span
        style={{
          color: isSelected ? neonColor : isHovered ? neonColor : "#fff",
          fontSize: "11px",
          fontWeight: isSelected ? "600" : "400",
          transition: "all 0.2s ease",
          textShadow: isSelected ? `0 0 6px ${neonColor}80` : "none",
          whiteSpace: "nowrap"
        }}
      >
        {color.length > 10 ? `${color.substring(0, 10)}...` : color}
      </span>
    </div>
  );
};

// Анимированная строка таблицы
const AnimatedTableRow = ({ item, idx, inputValue, inputRef, onChange, onAdd, neonColor }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <tr
      style={{
        transition: "all 0.3s ease",
        position: "relative",
        background: isHovered 
          ? `linear-gradient(45deg, ${neonColor}15, transparent)`
          : idx % 2 === 0 ? "rgba(36, 36, 58, 0.5)" : "rgba(31, 31, 46, 0.5)",
        transform: isHovered ? 'translateX(5px)' : 'translateX(0px)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <td style={{...tdStyle, color: neonColor, fontWeight: "bold"}}>{item.size}</td>
      <td style={{...tdStyle, color: "#ffa726"}}>{item.stock}</td>
      <td style={{...tdStyle, color: "#4facfe"}}>{item.weekly_sales}</td>
      <td style={tdStyle}>
        <input
          ref={inputRef}
          type="number"
          min="0"
          placeholder="0"
          value={inputValue}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onAdd(e.target.value);
          }}
          style={{
            width: 70,
            padding: "6px 8px",
            borderRadius: 6,
            background: "rgba(42, 42, 61, 0.8)",
            color: "#fff",
            textAlign: "center",
            transition: "all 0.3s ease",
            border: `1px solid ${neonColor}`,
            boxShadow: isHovered ? `0 0 10px ${neonColor}40` : 'none',
          }}
          onFocus={(e) => {
            e.target.style.boxShadow = `0 0 15px ${neonColor}60`;
            e.target.style.background = "rgba(42, 42, 61, 0.9)";
          }}
          onBlur={(e) => {
            e.target.style.boxShadow = isHovered ? `0 0 10px ${neonColor}40` : "none";
            e.target.style.background = "rgba(42, 42, 61, 0.8)";
          }}
        />
      </td>
    </tr>
  );
};

// Анимированная строка допоставки
const AnimatedSupplyRow = ({ item, index, onDelete, neonColor }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <tr
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ 
        transition: "all 0.3s ease",
        position: "relative",
        background: isHovered 
          ? `linear-gradient(45deg, ${neonColor}15, transparent)`
          : index % 2 === 0 ? "rgba(36, 36, 58, 0.5)" : "rgba(31, 31, 46, 0.5)",
        transform: isHovered ? 'translateX(5px)' : 'translateX(0px)',
      }}
    >
      <td style={tdStyle}>
        <span
          onClick={onDelete}
          style={{
            color: "#ff6b6b",
            cursor: "pointer",
            fontWeight: "bold",
            fontSize: 18,
            textShadow: "0 0 10px rgba(255, 107, 107, 0.5)",
            transform: isHovered ? 'scale(1.2)' : 'scale(1)',
            opacity: isHovered ? 1 : 0.7,
            transition: "all 0.2s ease",
          }}
        >
          ×
        </span>
      </td>
      <td style={{...tdStyle, color: neonColor}}>{`${item.rootArticle}/${item.color}/${item.size}`}</td>
      <td style={{...tdStyle, color: "#ffa726", fontWeight: "bold"}}>{item.amount}</td>
    </tr>
  );
};

// Летающий элемент
const FlyingElement = ({ startX, startY, text, color }) => {
  return (
    <div
      style={{
        position: "fixed",
        left: startX,
        top: startY,
        color: color,
        fontWeight: "bold",
        fontSize: 14,
        pointerEvents: "none",
        zIndex: 1000,
        textShadow: `0 0 10px ${color}`,
        animation: "flyToCart 1.5s ease-out forwards",
      }}
    >
      {text}
    </div>
  );
};

export default function OzonArticleDetails({ rootArticle, onBack, supplyList, setSupplyList }) {
  const [articleData, setArticleData] = useState({ colors: [], data: [] });
  const [selectedColor, setSelectedColor] = useState("");
  const [inputValues, setInputValues] = useState({});
  const [flyingItems, setFlyingItems] = useState([]);
  const inputsRef = useRef({});

  // НОВЫЕ СОСТОЯНИЯ ДЛЯ ВЫБОРА СПИСКА (как в WB)
  const [supplyLists, setSupplyLists] = useState([]);
  const [selectedSupplyId, setSelectedSupplyId] = useState(null);
  const [newSupplyName, setNewSupplyName] = useState("");

  const neonColors = ["#ff6b6b", "#ffa726", "#4facfe", "#a855f7", "#00f2fe"];

  // Загружаем списки при монтировании
  useEffect(() => {
    fetchSupplyLists();
  }, []);

  useEffect(() => {
    if (!rootArticle) return;

    axios
      .get(`${API_BASE}/api/ozon/article/${rootArticle}`)
      .then((res) => {
        const data = res.data;
        setArticleData(data);
        if (data.colors && data.colors.length > 0) {
          setSelectedColor(data.colors[0]);
        }
      })
      .catch((err) => console.error("❌ Ошибка загрузки деталей Ozon:", err));
  }, [rootArticle]);

  // сброс inputValues при смене цвета
  useEffect(() => {
    setInputValues({});
  }, [selectedColor]);

  // ПОДГРУЗКА ДАННЫХ ВЫБРАННОГО СПИСКА
  useEffect(() => {
    if (selectedSupplyId) {
      loadSelectedSupply();
    }
  }, [selectedSupplyId]);

  const fetchSupplyLists = async () => {
    try {
      const res = await axios.get(`${FLASK_API}/api/supplies`);
      setSupplyLists(res.data);
      setNewSupplyName(`OZON ${new Date().toLocaleDateString()}`);
    } catch (err) {
      console.error("Ошибка загрузки списков:", err);
    }
  };

  const loadSelectedSupply = async () => {
    try {
      const response = await axios.get(`${FLASK_API}/api/supply/${selectedSupplyId}`);
      const supplyData = response.data;
      
      // Преобразуем данные из БД в формат supplyList
      const formattedSupplyList = supplyData.map(item => ({
        rootArticle: item.root_article || item.rootArticle,
        color: item.color,
        size: item.size,
        amount: item.amount,
        state: item.state || 0,
        id: item.id,
        source: 'ozon' // Добавляем источник
      }));
      
      setSupplyList(formattedSupplyList);
    } catch (err) {
      console.error("Ошибка загрузки списка:", err);
      alert("❌ Ошибка загрузки выбранного списка");
    }
  };

  // Фильтруем данные по выбранному цвету
  const filteredData = articleData.data.filter(item => item.color === selectedColor);

  const handleAddSupply = (item, value, idx) => {
    const amount = parseInt(value);
    if (isNaN(amount) || amount <= 0) return;

    // Анимация "улета"
    const inputElement = inputsRef.current[idx];
    if (inputElement) {
      const rect = inputElement.getBoundingClientRect();
      const flyingItem = {
        id: Date.now() + idx,
        startX: rect.left,
        startY: rect.top,
        text: `${amount} шт`,
        color: neonColors[idx % neonColors.length]
      };
      setFlyingItems(prev => [...prev, flyingItem]);

      setTimeout(() => {
        setFlyingItems(prev => prev.filter(fly => fly.id !== flyingItem.id));
      }, 1500);
    }

    setSupplyList((prev) => {
      const updated = [...prev];
      const existingIdx = updated.findIndex(
        (x) => x.rootArticle === rootArticle && x.color === item.color && x.size === item.size
      );

      if (existingIdx >= 0) {
        updated[existingIdx] = { 
          ...updated[existingIdx], 
          amount: updated[existingIdx].amount + amount, 
          state: 0 
        };
      } else {
        updated.push({ 
          rootArticle, 
          color: item.color, 
          size: item.size, 
          amount, 
          state: 0,
          source: 'ozon',
          id: null
        });
      }

      return updated;
    });

    // Очистка поля
    setInputValues((prev) => ({ ...prev, [idx]: "" }));

    const nextIdx = idx + 1;
    if (inputsRef.current[nextIdx]) inputsRef.current[nextIdx].focus();
  };

  const handleDeleteItem = (index) => {
    setSupplyList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveSupplyToDB = async () => {
    if (!supplyList || supplyList.length === 0) return;

    try {
      let supplyId = selectedSupplyId;

      // Если список не выбран, создаем новый
      if (!supplyId) {
        const supplyData = {
          name: newSupplyName,
          items: supplyList
        };

        const response = await axios.post(`${FLASK_API}/api/supply`, supplyData);
        if (response.data.status === "ok") {
          supplyId = response.data.supply_id;
          await fetchSupplyLists();
          setSelectedSupplyId(supplyId);
          alert(`✅ Создан новый список "${newSupplyName}"`);
        }
      } else {
        // Обновляем существующий список
        await axios.post(`${FLASK_API}/api/supply/${supplyId}/update`, { 
          items: supplyList 
        });

        const supplyName = supplyLists.find(s => s.id === supplyId)?.name;
        alert(`✅ Список "${supplyName}" обновлен!`);
      }
      
    } catch (err) {
      console.error(err);
      alert("❌ Ошибка при сохранении допоставки");
    }
  };

  const getNeonColor = (index) => neonColors[index % neonColors.length];

  return (
    <div style={{
      color: "#fff",
      background: "linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)",
      padding: 20,
      minHeight: "100vh",
      fontFamily: "'Segoe UI', Tahoma, sans-serif",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Летающие элементы */}
      {flyingItems.map((fly) => (
        <FlyingElement key={fly.id} {...fly} />
      ))}

      {/* Кнопка назад */}
      <AnimatedButton onClick={onBack} neonColor="#ff6b6b" style={{ marginBottom: 20 }}>
        ← Назад к Ozon
      </AnimatedButton>

      {/* Заголовок */}
      <h2 style={{ 
        background: "linear-gradient(45deg, #ff6b6b, #ffa726)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        fontWeight: "bold",
        textShadow: "0 0 10px rgba(255, 107, 107, 0.3)",
        marginBottom: 15
      }}>
        📦 Ozon Артикул {rootArticle}
      </h2>

      {/* СЕЛЕКТОР СПИСКА ДОПОСТАВКИ (как в WB) */}
      <div style={{ 
        background: "rgba(42, 42, 61, 0.6)", 
        borderRadius: 12, 
        padding: 15,
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 107, 107, 0.2)",
        boxShadow: "0 0 20px rgba(255, 107, 107, 0.1)",
        marginBottom: 15
      }}>
        <h4 style={{ color: "#ffa726", margin: "0 0 10px 0", fontSize: 16 }}>
          📦 Выбор списка для сохранения:
        </h4>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {/* Выбор существующего списка */}
          {supplyLists.length > 0 && (
            <div>
              <label style={{ color: "#fff", fontSize: 14, marginBottom: 5, display: "block" }}>
                Существующие списки:
              </label>
              <select
                value={selectedSupplyId || ""}
                onChange={(e) => setSelectedSupplyId(e.target.value ? Number(e.target.value) : null)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  background: "rgba(42, 42, 61, 0.8)",
                  border: "1px solid rgba(255, 107, 107, 0.3)",
                  color: "#fff",
                  fontSize: 14
                }}
              >
                <option value="">-- Создать новый список --</option>
                {supplyLists.map(supply => (
                  <option key={supply.id} value={supply.id}>
                    {supply.name} ({new Date(supply.date_created).toLocaleDateString()})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Поле для имени нового списка */}
          {!selectedSupplyId && (
            <div>
              <label style={{ color: "#fff", fontSize: 14, marginBottom: 5, display: "block" }}>
                Название нового списка:
              </label>
              <input
                type="text"
                value={newSupplyName}
                onChange={(e) => setNewSupplyName(e.target.value)}
                placeholder="Название списка"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  background: "rgba(42, 42, 61, 0.8)",
                  border: "1px solid rgba(255, 107, 107, 0.3)",
                  color: "#fff",
                  fontSize: 14
                }}
              />
            </div>
          )}

          {/* Информация о выбранном списке */}
          <div style={{ fontSize: 12, color: "#888" }}>
            {selectedSupplyId ? (
              <>Работаем с: <strong>{supplyLists.find(s => s.id === selectedSupplyId)?.name}</strong></>
            ) : (
              <>Будет создан новый список: <strong>{newSupplyName}</strong></>
            )}
          </div>
        </div>
      </div>

      {/* Ультра-компактная карусель цветов */}
      {articleData.colors.length > 0 && (
        <CompactColorCarousel
          colors={articleData.colors}
          selectedColor={selectedColor}
          onColorSelect={setSelectedColor}
        />
      )}

      {/* Таблица */}
      <div style={{ 
        background: "rgba(42, 42, 61, 0.6)", 
        borderRadius: 12, 
        padding: 15,
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 107, 107, 0.2)",
        boxShadow: "0 0 20px rgba(255, 107, 107, 0.1)",
        marginTop: 10,
        maxWidth: "100%",
        overflowX: "auto"
      }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "500px" }}>
          <thead>
            <tr style={{ 
              background: "linear-gradient(45deg, rgba(255, 107, 107, 0.2), rgba(255, 167, 38, 0.2))",
            }}>
              <th style={{...thStyle, color: "#ff6b6b"}}>Размер</th>
              <th style={{...thStyle, color: "#ffa726"}}>Остаток</th>
              <th style={{...thStyle, color: "#4facfe"}}>Продажи/нед</th>
              <th style={{...thStyle, color: "#a855f7"}}>Допоставка</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((item, idx) => (
              <AnimatedTableRow 
                key={`${item.color}-${item.size}-${idx}`}
                item={item}
                idx={idx}
                inputValue={inputValues[idx] || ""}
                inputRef={el => inputsRef.current[idx] = el}
                onChange={(value) => setInputValues((prev) => ({ ...prev, [idx]: value }))}
                onAdd={(value) => handleAddSupply(item, value, idx)}
                neonColor={getNeonColor(idx)}
              />
            ))}
          </tbody>
        </table>

        {filteredData.length === 0 && (
          <div style={{
            textAlign: "center",
            padding: "40px 20px",
            color: "#ff6b6b",
            fontSize: 16
          }}>
            📭 Нет данных для выбранного цвета
          </div>
        )}
      </div>

      {/* График */}
      {filteredData.length > 0 && (
        <div style={{ 
          marginTop: 30,
          background: "rgba(42, 42, 61, 0.6)",
          borderRadius: 12,
          padding: 20,
          backdropFilter: "blur(10px)",
          border: "1px solid rgba(255, 167, 38, 0.2)",
          boxShadow: "0 0 20px rgba(255, 167, 38, 0.1)",
          maxWidth: "100%"
        }}>
          <h3 style={{ color: "#ffa726", textShadow: "0 0 10px rgba(255, 167, 38, 0.3)", marginBottom: 20 }}>
            📈 Остатки Ozon ({rootArticle} - {selectedColor})
          </h3>
          <Plot
            data={[{
              x: filteredData.map((s) => s.size),
              y: filteredData.map((s) => s.stock),
              type: "bar",
              name: "Остатки",
              marker: { 
                color: filteredData.map((_, i) => getNeonColor(i)),
                line: {
                  color: 'rgba(255,255,255,0.3)',
                  width: 1
                }
              },
            }]}
            layout={{
              plot_bgcolor: "rgba(0,0,0,0)",
              paper_bgcolor: "rgba(0,0,0,0)",
              font: { color: "#fff" },
              margin: { t: 30, l: 40, r: 20, b: 40 },
              height: 350,
              xaxis: {
                gridcolor: "rgba(255,255,255,0.1)",
                color: "#ff6b6b"
              },
              yaxis: {
                gridcolor: "rgba(255,255,255,0.1)",
                color: "#ff6b6b"
              },
              showlegend: false
            }}
            style={{ width: "100%" }}
          />
        </div>
      )}

      {/* === Список допоставки === */}
      <div style={{ 
        marginTop: 25,
        background: "rgba(42, 42, 61, 0.6)",
        borderRadius: 12,
        padding: 20,
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 107, 107, 0.2)",
        boxShadow: "0 0 20px rgba(255, 107, 107, 0.1)",
        maxWidth: "100%",
        overflowX: "auto"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 15 }}>
          <h3 style={{ color: "#ff6b6b", textShadow: "0 0 10px rgba(255, 107, 107, 0.3)", margin: 0 }}>
            🟢 Текущая допоставка Ozon
          </h3>
          {supplyList.length > 0 && (
            <AnimatedButton
              onClick={handleSaveSupplyToDB}
              neonColor="#a855f7"
              style={{
                padding: "8px 16px",
                fontSize: 12,
              }}
            >
              💾 Сохранить
            </AnimatedButton>
          )}
        </div>
        
        {supplyList.length > 0 ? (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "400px" }}>
            <thead>
              <tr style={{ 
                background: "linear-gradient(45deg, rgba(255, 107, 107, 0.2), rgba(255, 167, 38, 0.2))" 
              }}>
                <th style={{ ...thStyle, width: "30px", color: "#ff6b6b" }}></th>
                <th style={{...thStyle, color: "#ff6b6b"}}>Артикул / Цвет / Размер</th>
                <th style={{...thStyle, color: "#ff6b6b"}}>Кол-во</th>
              </tr>
            </thead>
            <tbody>
              {supplyList.map((s, i) => (
                <AnimatedSupplyRow 
                  key={i}
                  item={s}
                  index={i}
                  onDelete={() => handleDeleteItem(i)}
                  neonColor={getNeonColor(i)}
                />
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ textAlign: "center", padding: "20px", color: "#888" }}>
            Нет добавленных позиций. Добавьте позиции из таблицы выше.
          </div>
        )}
      </div>

      <style>{`
        @keyframes flyToCart {
          0% { transform: translate(0, 0) scale(1); opacity: 1; }
          50% { transform: translate(100px, -50px) scale(1.2); opacity: 0.8; }
          100% { transform: translate(200px, -100px) scale(0.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

const thStyle = {
  padding: "12px 10px",
  borderBottom: "1px solid rgba(255,255,255,0.2)",
  textAlign: "center",
  fontWeight: "bold",
  fontSize: 14,
};

const tdStyle = {
  padding: "10px 10px",
  borderBottom: "1px solid rgba(255,255,255,0.1)",
  textAlign: "center",
};