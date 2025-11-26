import React, { useState, useEffect } from 'react';
import { FaPrint, FaSearch, FaBoxOpen, FaShippingFast, FaSync, FaCheckCircle, FaClock } from 'react-icons/fa';

const OzonFBSPage = () => {
  const [activeTab, setActiveTab] = useState('unfulfilled'); // 'unfulfilled', 'awaiting_deliver', 'delivering'
  const [postings, setPostings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPostings, setSelectedPostings] = useState([]);

  // Получение списка отправлений по статусу
  const fetchPostings = async (status = '') => {
    setLoading(true);
    try {
      // Определяем даты: сегодня и завтра
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const since = today.toISOString().split('T')[0] + 'T00:00:00Z';
      const to = tomorrow.toISOString().split('T')[0] + 'T23:59:59Z';

      const requestBody = {
        dir: 'desc',
        filter: {
          since,
          to,
          ...(status && { status })
        },
        limit: 100,
        offset: 0,
        with: {
          analytics_data: true,
          financial_data: true,
          barcodes: true
        }
      };

      console.log('📦 Запрос отправлений:', { status, since, to });

      const response = await fetch('/api/ozon/fbs/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        const data = await response.json();
        const postingsList = data.result?.postings || [];
        setPostings(postingsList);
        console.log(`✅ Получено ${postingsList.length} отправлений со статусом: ${status}`);
      } else {
        const errorText = await response.text();
        console.error('❌ Ошибка получения отправлений:', errorText);
      }
    } catch (error) {
      console.error('❌ Ошибка:', error);
    } finally {
      setLoading(false);
    }
  };

  // Печать этикеток
  const printLabels = async () => {
    if (selectedPostings.length === 0) return;

    try {
      const response = await fetch('/api/ozon/fbs/print-labels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          posting_number: selectedPostings
        })
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ozon_labels_${Date.now()}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        // После печати можно обновить список
        fetchPostings(getStatusForTab(activeTab));
      }
    } catch (error) {
      console.error('Ошибка печати:', error);
    }
  };

  // Создание задания на формирование этикеток
  const createLabelTask = async () => {
    if (selectedPostings.length === 0) return;

    try {
      const response = await fetch('/api/ozon/fbs/create-labels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          posting_number: selectedPostings
        })
      });

      if (response.ok) {
        const data = await response.json();
        alert(`✅ Задание создано! ID: ${data.result?.tasks?.[0]?.task_id}`);
        
        // После создания задания обновляем список
        fetchPostings(getStatusForTab(activeTab));
      }
    } catch (error) {
      console.error('Ошибка создания задания:', error);
    }
  };

  // Получение статуса для активной вкладки
  const getStatusForTab = (tab) => {
    const statusMap = {
      'unfulfilled': 'awaiting_packaging',
      'awaiting_deliver': 'awaiting_deliver', 
      'delivering': 'delivering',
      'all': ''
    };
    return statusMap[tab] || '';
  };

  // Обработчик смены вкладки
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSelectedPostings([]);
    fetchPostings(getStatusForTab(tab));
  };

  const togglePostingSelection = (postingNumber) => {
    setSelectedPostings(prev => 
      prev.includes(postingNumber)
        ? prev.filter(p => p !== postingNumber)
        : [...prev, postingNumber]
    );
  };

  const selectAllPostings = () => {
    setSelectedPostings(postings.map(p => p.posting_number));
  };

  const clearSelection = () => {
    setSelectedPostings([]);
  };

  useEffect(() => {
    // Загружаем данные при монтировании
    fetchPostings(getStatusForTab(activeTab));
  }, []);

  const getStatusColor = (status) => {
    const statusColors = {
      'awaiting_packaging': '#f39c12', // оранжевый
      'awaiting_deliver': '#3498db', // синий
      'delivering': '#2ecc71', // зеленый
      'acceptance_in_progress': '#9b59b6', // фиолетовый
      'arbitration': '#e74c3c', // красный
      'cancelled': '#95a5a6', // серый
      'delivered': '#27ae60' // темно-зеленый
    };
    return statusColors[status] || '#7f8c8d';
  };

  const getStatusText = (status) => {
    const statusTexts = {
      'awaiting_packaging': 'Ожидает упаковки',
      'awaiting_deliver': 'Ожидает отгрузки',
      'delivering': 'Доставляется',
      'acceptance_in_progress': 'Идёт приёмка',
      'arbitration': 'Арбитраж',
      'cancelled': 'Отменено',
      'delivered': 'Доставлено'
    };
    return statusTexts[status] || status;
  };

  const getTabTitle = (tab) => {
    const titles = {
      'unfulfilled': 'Необработанные',
      'awaiting_deliver': 'Готовы к отгрузке',
      'delivering': 'В доставке',
      'all': 'Все отправления'
    };
    return titles[tab] || tab;
  };

  const getTabIcon = (tab) => {
    const icons = {
      'unfulfilled': FaBoxOpen,
      'awaiting_deliver': FaClock,
      'delivering': FaShippingFast,
      'all': FaCheckCircle
    };
    return icons[tab] || FaBoxOpen;
  };

  return (
    <div style={{ 
      padding: '20px', 
      background: '#14141e', 
      minHeight: '100vh',
      color: 'white'
    }}>
      {/* Заголовок */}
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '15px',
          color: '#ff6b6b',
          marginBottom: '10px'
        }}>
          <FaShippingFast size={32} />
          Ozon FBS - Управление отправлениями
        </h1>
        <p style={{ color: '#ccc', fontSize: '14px' }}>
          Отправления за сегодня и завтра
        </p>
      </div>

      {/* Вкладки */}
      <div style={{
        background: 'rgba(42, 42, 61, 0.8)',
        padding: '10px',
        borderRadius: '12px',
        marginBottom: '20px',
        border: '1px solid rgba(255, 107, 107, 0.2)'
      }}>
        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
          {['unfulfilled', 'awaiting_deliver', 'delivering', 'all'].map(tab => {
            const IconComponent = getTabIcon(tab);
            return (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                style={{
                  background: activeTab === tab 
                    ? 'linear-gradient(45deg, #ff6b6b, #ff8e8e)' 
                    : 'rgba(255,255,255,0.1)',
                  border: 'none',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: 'bold',
                  flex: 1,
                  minWidth: '200px',
                  justifyContent: 'center',
                  transition: 'all 0.3s ease'
                }}
              >
                <IconComponent />
                {getTabTitle(tab)}
                {postings.length > 0 && activeTab === tab && (
                  <span style={{
                    background: 'rgba(255,255,255,0.2)',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    fontSize: '12px'
                  }}>
                    {postings.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Панель управления */}
      <div style={{
        background: 'rgba(42, 42, 61, 0.8)',
        padding: '20px',
        borderRadius: '12px',
        marginBottom: '20px',
        border: '1px solid rgba(255, 107, 107, 0.2)'
      }}>
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => fetchPostings(getStatusForTab(activeTab))}
            disabled={loading}
            style={{
              background: 'linear-gradient(45deg, #ff6b6b, #ff8e8e)',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              color: 'white',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 'bold',
              opacity: loading ? 0.7 : 1
            }}
          >
            <FaSync className={loading ? 'spin' : ''} />
            {loading ? 'Загрузка...' : 'Обновить'}
          </button>

          <button
            onClick={printLabels}
            disabled={selectedPostings.length === 0}
            style={{
              background: selectedPostings.length > 0 
                ? 'linear-gradient(45deg, #3498db, #2980b9)' 
                : '#7f8c8d',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              color: 'white',
              cursor: selectedPostings.length > 0 ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 'bold'
            }}
          >
            <FaPrint />
            Печатать этикетки ({selectedPostings.length})
          </button>

          <button
            onClick={createLabelTask}
            disabled={selectedPostings.length === 0}
            style={{
              background: selectedPostings.length > 0 
                ? 'linear-gradient(45deg, #9b59b6, #8e44ad)' 
                : '#7f8c8d',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              color: 'white',
              cursor: selectedPostings.length > 0 ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 'bold'
            }}
          >
            <FaBoxOpen />
            Создать задание
          </button>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
            <button
              onClick={selectAllPostings}
              disabled={postings.length === 0}
              style={{
                background: postings.length > 0 
                  ? 'rgba(52, 152, 219, 0.2)' 
                  : 'rgba(127, 140, 141, 0.2)',
                border: `1px solid ${postings.length > 0 ? '#3498db' : '#7f8c8d'}`,
                padding: '8px 15px',
                borderRadius: '6px',
                color: postings.length > 0 ? '#3498db' : '#7f8c8d',
                cursor: postings.length > 0 ? 'pointer' : 'not-allowed',
                fontSize: '12px'
              }}
            >
              Выбрать все
            </button>
            <button
              onClick={clearSelection}
              style={{
                background: 'rgba(231, 76, 60, 0.2)',
                border: '1px solid #e74c3c',
                padding: '8px 15px',
                borderRadius: '6px',
                color: '#e74c3c',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Сбросить
            </button>
          </div>
        </div>
      </div>

      {/* Информация о выбранной вкладке */}
      <div style={{
        background: 'rgba(42, 42, 61, 0.6)',
        padding: '15px',
        borderRadius: '8px',
        marginBottom: '20px',
        borderLeft: `4px solid ${getStatusColor(getStatusForTab(activeTab))}`
      }}>
        <h3 style={{ color: '#ff6b6b', marginBottom: '5px' }}>
          {getTabTitle(activeTab)}
        </h3>
        <p style={{ color: '#ccc', fontSize: '12px', margin: 0 }}>
          {activeTab === 'unfulfilled' && 'Отправления, которые нужно собрать и упаковать'}
          {activeTab === 'awaiting_deliver' && 'Отправления готовы к отгрузке в службу доставки'}
          {activeTab === 'delivering' && 'Отправления в процессе доставки покупателю'}
          {activeTab === 'all' && 'Все отправления за сегодня и завтра'}
        </p>
      </div>

      {/* Список отправлений */}
      <div style={{
        background: 'rgba(42, 42, 61, 0.8)',
        borderRadius: '12px',
        overflow: 'hidden'
      }}>
        {postings.length === 0 ? (
          <div style={{ 
            padding: '40px', 
            textAlign: 'center', 
            color: '#ccc' 
          }}>
            {loading ? 'Загрузка отправлений...' : `Нет отправлений в категории "${getTabTitle(activeTab)}"`}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ 
              width: '100%', 
              borderCollapse: 'collapse',
              minWidth: '1000px'
            }}>
              <thead>
                <tr style={{ 
                  background: 'rgba(255, 107, 107, 0.2)',
                  borderBottom: '2px solid rgba(255, 107, 107, 0.3)'
                }}>
                  <th style={{ padding: '12px', textAlign: 'left', width: '40px' }}>
                    <input
                      type="checkbox"
                      checked={selectedPostings.length === postings.length && postings.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          selectAllPostings();
                        } else {
                          clearSelection();
                        }
                      }}
                      disabled={postings.length === 0}
                    />
                  </th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Номер отправления</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Статус</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Товары</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Дата отгрузки</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Получатель</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>Заказ</th>
                </tr>
              </thead>
              <tbody>
                {postings.map((posting, index) => (
                  <tr 
                    key={posting.posting_number}
                    style={{ 
                      borderBottom: '1px solid rgba(255,255,255,0.1)',
                      background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent'
                    }}
                  >
                    <td style={{ padding: '12px' }}>
                      <input
                        type="checkbox"
                        checked={selectedPostings.includes(posting.posting_number)}
                        onChange={() => togglePostingSelection(posting.posting_number)}
                      />
                    </td>
                    <td style={{ padding: '12px', fontWeight: 'bold' }}>
                      {posting.posting_number}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        background: getStatusColor(posting.status),
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}>
                        {getStatusText(posting.status)}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontSize: '12px' }}>
                        {posting.products?.map(product => (
                          <div key={product.sku} style={{ marginBottom: '4px' }}>
                            <div><strong>{product.offer_id}</strong> × {product.quantity}</div>
                            <div style={{ color: '#ccc', fontSize: '11px' }}>{product.name}</div>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px' }}>
                      {posting.shipment_date ? new Date(posting.shipment_date).toLocaleDateString('ru-RU') : '-'}
                      {posting.shipment_date && (
                        <div style={{ color: '#ccc', fontSize: '11px' }}>
                          {new Date(posting.shipment_date).toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'})}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px' }}>
                      {posting.addressee?.name || 'Не указан'}
                      {posting.addressee?.phone && (
                        <div style={{ color: '#ccc', fontSize: '11px' }}>
                          {posting.addressee.phone}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px', fontSize: '12px' }}>
                      {posting.order_id || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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

export default OzonFBSPage;