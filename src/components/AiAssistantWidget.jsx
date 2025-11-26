import React, { useState, useEffect, useRef } from 'react';
import './AiAssistantWidget.css';

const AiAssistantWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [emotion, setEmotion] = useState('neutral');
  const messagesEndRef = useRef(null);
  const [ttsStatus, setTtsStatus] = useState('checking');

  const API_URL = 'http://127.0.0.1:5001';

  // Очистка текста для TTS
  const cleanTextForTTS = (text) => {
    return text
      .replace(/[^\w\sа-яА-ЯёЁ.,!?;:()\- ]/gi, ' ')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/#/g, ' ')
      .replace(/\n/g, '. ')
      .replace(/\s+/g, ' ')
      .replace(/\s+\./g, '.')
      .trim();
  };

  // Проверка TTS системы
  const checkTtsBackend = async () => {
    console.log('🔄 Проверка Yandex TTS системы...');
    
    try {
      // 1. Проверяем доступность сервера
      const healthResponse = await fetch(`${API_URL}/`);
      if (!healthResponse.ok) {
        throw new Error('Сервер недоступен');
      }

      // 2. Проверяем TTS тестовый endpoint
      const testResponse = await fetch(`${API_URL}/api/ai-assistant/tts-test`);
      if (!testResponse.ok) {
        throw new Error('Yandex TTS система недоступна');
      }

      const testData = await testResponse.json();
      console.log('✅ Yandex TTS система:', testData);

      if (!testData.available) {
        setTtsStatus('unavailable');
        return;
      }

      // 3. Пробуем реальный TTS с коротким текстом
      const ttsResponse = await fetch(`${API_URL}/api/ai-assistant/tts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          text: "проверка связи"
        })
      });

      if (ttsResponse.ok) {
        const audioBlob = await ttsResponse.blob();
        console.log(`✅ Yandex TTS работает! Аудио: ${audioBlob.size} байт`);
        setTtsStatus('available');
        
        // Автоматически воспроизводим тестовое аудио
        if (ttsEnabled && audioBlob.size > 0) {
          const audioUrl = URL.createObjectURL(audioBlob);
          const audio = new Audio(audioUrl);
          audio.onended = () => URL.revokeObjectURL(audioUrl);
          audio.onerror = () => URL.revokeObjectURL(audioUrl);
          audio.play().catch(e => console.log('Автовоспроизведение заблокировано'));
        }
      } else {
        console.log('❌ Yandex TTS endpoint вернул ошибку:', ttsResponse.status);
        setTtsStatus('unavailable');
      }
      
    } catch (error) {
      console.log('❌ Ошибка проверки Yandex TTS:', error.message);
      setTtsStatus('unavailable');
    }
  };

  // Yandex TTS озвучка
  const speak = async (text) => {
    if (!ttsEnabled || ttsStatus !== 'available') {
      return;
    }
    
    const cleanText = cleanTextForTTS(text);
    if (!cleanText) {
      return;
    }
    
    console.log('🔊 Yandex TTS озвучка:', cleanText.substring(0, 50));
    
    try {
      const response = await fetch(`${API_URL}/api/ai-assistant/tts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          text: cleanText
        }),
      });
      
      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        
        audio.onended = () => URL.revokeObjectURL(audioUrl);
        audio.onerror = () => URL.revokeObjectURL(audioUrl);
        
        await audio.play();
      } else {
        console.error('❌ Ошибка Yandex TTS сервера:', response.status);
      }
    } catch (error) {
      console.error('❌ Ошибка Yandex TTS запроса:', error);
    }
  };

  // Определение эмоции
  const detectEmotion = (text) => {
    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('привет') || lowerText.includes('здравств') || 
        lowerText.includes('спасибо') || lowerText.includes('отличн')) {
      return 'happy';
    } else if (lowerText.includes('ошибк') || lowerText.includes('проблем') || 
               lowerText.includes('не работ') || lowerText.includes('груст')) {
      return 'sad';
    } else if (lowerText.includes('срочн') || lowerText.includes('важн')) {
      return 'focused';
    } else if (lowerText.includes('злюсь') || lowerText.includes('сердит')) {
      return 'angry';
    } else if (lowerText.includes('удив') || lowerText.includes('неожидан')) {
      return 'surprised';
    } else if (lowerText.includes('скучн') || lowerText.includes('устал')) {
      return 'sleepy';
    } else {
      return 'neutral';
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Авто-режим
  useEffect(() => {
    let interval;
    if (autoMode) {
      interval = setInterval(() => {
        checkReviewsAuto();
      }, 300000);
    }
    return () => clearInterval(interval);
  }, [autoMode]);

  // Инициализация
  useEffect(() => {
    const initBot = async () => {
      await checkTtsBackend();
      
      const welcomeMessage = "Привет! Я Eseni'Sa AI Assistant. Готов помочь с отзывами, заказами и аналитикой!";
      addMessage(welcomeMessage, "ai");
      setEmotion('happy');
      
      if (ttsEnabled && ttsStatus === 'available') {
        setTimeout(() => speak(welcomeMessage), 1000);
      }
    };

    initBot();
  }, []);

  const addMessage = (text, sender) => {
    const newMessage = { 
      text, 
      sender, 
      timestamp: new Date(),
      id: Date.now() + Math.random()
    };
    
    setMessages(prev => [...prev, newMessage]);
    
    if (sender === 'ai') {
      const newEmotion = detectEmotion(text);
      setEmotion(newEmotion);
      
      if (ttsEnabled && ttsStatus === 'available') {
        setTimeout(() => speak(text), 300);
      }
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;
    
    const userMessage = inputText;
    addMessage(userMessage, "user");
    setInputText('');
    setIsLoading(true);
    setEmotion('focused');

    try {
      await processCommand(userMessage);
    } catch (error) {
      addMessage("Извините, произошла ошибка при обработке запроса", "ai");
      setEmotion('sad');
    } finally {
      setIsLoading(false);
    }
  };

  const processCommand = async (command) => {
    try {
      const response = await fetch(`${API_URL}/api/ai-assistant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          command: command,
          auto_mode: autoMode
        }),
      });

      if (response.ok) {
        const data = await response.json();
        addMessage(data.response, "ai");
        
        if (data.auto_mode !== undefined) {
          setAutoMode(data.auto_mode);
        }
      } else {
        throw new Error('Ошибка сервера');
      }
    } catch (error) {
      handleLocalCommand(command);
    }
  };

  const handleLocalCommand = (command) => {
    const lowerCommand = command.toLowerCase();
    
    if (lowerCommand.includes('привет')) {
      addMessage("Привет! Рад вас видеть! Чем могу помочь с управлением магазином?", "ai");
    }
    else if (lowerCommand.includes('авто')) {
      const newAutoMode = !autoMode;
      setAutoMode(newAutoMode);
      addMessage(newAutoMode ? 
        "🟢 Авто-режим включен! Буду автоматически проверять отзывы." : 
        "🔴 Авто-режим выключен.", "ai");
    }
    else if (lowerCommand.includes('отзыв')) {
      addMessage("Проверяю отзывы на Wildberries...", "ai");
    }
    else if (lowerCommand.includes('статус')) {
      addMessage(`📊 Статус системы:
• Авто-режим: ${autoMode ? '🟢 ВКЛ' : '🔴 ВЫКЛ'}
• Yandex TTS: ${ttsStatus === 'available' ? '🟢 Доступен' : '🔴 Недоступен'}
• Сервер: 🟢 Активен`, "ai");
    }
    else if (lowerCommand.includes('помощь')) {
      addMessage(`Доступные команды:
• "Отзывы" - проверить отзывы
• "Авторежим" - включить авто-ответы
• "Статус" - общая информация
• "Заказы" - проверить заказы`, "ai");
    }
    else {
      addMessage("Понимаю ваш запрос! Для полного функционала используйте команды из списка помощи.", "ai");
    }
  };

  const checkReviewsAuto = async () => {
    if (!autoMode) return;
    
    addMessage("🤖 Авто-проверка отзывов...", "system");
    setEmotion('focused');
    
    try {
      const response = await fetch(`${API_URL}/api/ai-assistant/check-reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ auto_mode: true }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.new_reviews > 0) {
          addMessage(`🎉 Авто-режим: обработано ${data.new_reviews} отзывов!`, "system");
          setEmotion('happy');
        }
      }
    } catch (error) {
      setEmotion('sad');
    }
  };

  const toggleAutoMode = () => {
    const newAutoMode = !autoMode;
    setAutoMode(newAutoMode);
    setEmotion(newAutoMode ? 'happy' : 'neutral');
    addMessage(newAutoMode ? 
      "🟢 Авто-режим включен!" : 
      "🔴 Авто-режим выключен.", "ai");
  };

  const toggleTts = () => {
    const newTtsEnabled = !ttsEnabled;
    setTtsEnabled(newTtsEnabled);
    
    if (newTtsEnabled) {
      addMessage("🔊 Yandex TTS озвучка включена", "system");
    } else {
      addMessage("🔇 Озвучка выключена", "system");
    }
  };

  const quickCommands = [
    { text: "📝 Отзывы", command: "отзывы" },
    { text: "🤖 Авто", command: "авторежим" },
    { text: "📊 Статус", command: "статус" },
    { text: "❓ Помощь", command: "помощь" },
  ];

  const getEyeEmotionClass = () => {
    if (isLoading) return 'focused';
    return emotion;
  };

  const getTtsIndicatorColor = () => {
    switch (ttsStatus) {
      case 'available': return '#00ff88';
      case 'unavailable': return '#ff4444';
      case 'checking': return '#ffaa00';
      default: return '#ffaa00';
    }
  };

  return (
    <div className="ai-assistant-widget">
      <div 
        className={`ai-toggle-button ${autoMode ? 'auto-mode' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="ai-eyes">
          <div className={`eye left-eye ${getEyeEmotionClass()}`}></div>
          <div className={`eye right-eye ${getEyeEmotionClass()}`}></div>
        </div>
        {autoMode && <div className="auto-indicator"></div>}
        {ttsEnabled && (
          <div 
            className="tts-indicator" 
            style={{ background: getTtsIndicatorColor() }}
          ></div>
        )}
      </div>

      {isOpen && (
        <div className="ai-chat-window">
          <div className="ai-chat-header">
            <div className="ai-title">
              <h3>Eseni'Sa AI</h3>
              <div className={`auto-status ${autoMode ? 'active' : ''}`}>
                {autoMode ? '🟢 Авто' : '🔴 Выкл'}
              </div>
              <div className="tts-status" style={{
                fontSize: '11px',
                padding: '2px 6px',
                borderRadius: '8px',
                background: ttsStatus === 'available' ? 'rgba(0, 255, 136, 0.2)' : 
                           ttsStatus === 'unavailable' ? 'rgba(255, 68, 68, 0.2)' : 'rgba(255, 170, 0, 0.2)',
                border: `1px solid ${ttsStatus === 'available' ? 'rgba(0, 255, 136, 0.4)' : 
                         ttsStatus === 'unavailable' ? 'rgba(255, 68, 68, 0.4)' : 'rgba(255, 170, 0, 0.4)'}`,
                color: ttsStatus === 'available' ? '#00ff88' : 
                       ttsStatus === 'unavailable' ? '#ff4444' : '#ffaa00'
              }}>
                TTS: {ttsStatus === 'available' ? '🟢' : ttsStatus === 'unavailable' ? '🔴' : '🟡'}
              </div>
            </div>
            <button className="close-btn" onClick={() => setIsOpen(false)}>×</button>
          </div>
          
          <div className="ai-chat-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`message ${msg.sender}`}>
                <div className="message-content">
                  {msg.text}
                </div>
                <div className="message-time">
                  {msg.timestamp.toLocaleTimeString('ru-RU', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="message ai loading">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="quick-commands">
            {quickCommands.map((cmd, index) => (
              <button 
                key={index}
                className="quick-command-btn"
                onClick={() => processCommand(cmd.command)}
                disabled={isLoading}
              >
                {cmd.text}
              </button>
            ))}
          </div>

          <div className="ai-chat-input">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Введите команду..."
              disabled={isLoading}
            />
            <button 
              className="send-btn"
              onClick={handleSend}
              disabled={isLoading || !inputText.trim()}
            >
              {isLoading ? '⏳' : '📤'}
            </button>
            <button 
              className={`auto-btn ${autoMode ? 'active' : ''}`}
              onClick={toggleAutoMode}
              title="Авто-режим"
            >
              {autoMode ? '🤖' : '⚡'}
            </button>
            <button 
              className={`tts-btn ${ttsEnabled ? 'active' : ''}`}
              onClick={toggleTts}
              title={ttsEnabled ? "Выключить озвучку" : "Включить озвучку"}
            >
              {ttsEnabled ? '🔊' : '🔇'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiAssistantWidget;