// ============================================================
// chatbot.js — Floating AI chatbot
// ============================================================

(function () {
  const CHAT_HISTORY_KEY = 'bladecuts_chat_history';

  const responses = {
    schedule: {
      user: '📅 Marcar horário',
      bot: 'Para marcar um horário, clique no botão <strong>Agendar</strong> no site! Você poderá escolher o barbeiro, serviço e horário disponível em poucos cliques. 😊'
    },
    hours: {
      user: '🕒 Horário de funcionamento',
      bot: 'Funcionamos de <strong>Segunda a Sábado</strong> das <strong>09:00 às 19:00</strong>. Não trabalhamos aos domingos.'
    },
    location: {
      user: '📍 Localização',
      bot: 'Estamos localizados em <strong>Sete Lagoas - MG</strong>. Fácil acesso e estacionamento próximo! 📍'
    },
    services: {
      user: '💈 Serviços e preços',
      bot: 'Nossos principais serviços:\n✂️ <strong>Corte Tradicional</strong> — R$ 35\n💈 <strong>Degradê</strong> — R$ 45\n🪒 <strong>Barba</strong> — R$ 30\n⭐ <strong>Corte + Barba</strong> — R$ 65\n👑 <strong>Corte Premium</strong> — R$ 80\n\nConfira a seção de serviços para mais detalhes!'
    },
    whatsapp: {
      user: '📞 Falar no WhatsApp',
      bot: 'Vou te redirecionar para o nosso WhatsApp agora! 💬',
      action: () => window.open('https://wa.me/5531992546664', '_blank')
    }
  };

  function getInitialBotMessage() {
    return {
      type: 'bot',
      text: '👋 Olá! Sou o assistente da <strong>BladeCuts</strong>. Como posso ajudar você hoje?',
      ts: Date.now()
    };
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(CHAT_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [getInitialBotMessage()];
    } catch { return [getInitialBotMessage()]; }
  }

  function saveHistory(history) {
    localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(history.slice(-30)));
  }

  function buildChatbot() {
    // Trigger button
    const trigger = document.createElement('button');
    trigger.className = 'chatbot-trigger';
    trigger.innerHTML = '💬<span class="chat-badge"></span>';
    trigger.setAttribute('aria-label', 'Abrir chat');

    // Chat window
    const win = document.createElement('div');
    win.className = 'chatbot-window hidden';
    win.innerHTML = `
      <div class="chatbot-header">
        <div class="chatbot-header-info">
          <div class="chatbot-avatar">🤖</div>
          <div>
            <div class="chatbot-name">Assistente BladeCuts</div>
            <div class="chatbot-status">Online agora</div>
          </div>
        </div>
        <button class="chatbot-close" aria-label="Fechar">✕</button>
      </div>
      <div class="chatbot-messages" id="chatMessages"></div>
      <div class="chatbot-quick-replies" id="chatQuickReplies"></div>
    `;

    document.body.appendChild(trigger);
    document.body.appendChild(win);

    const messagesEl = win.querySelector('#chatMessages');
    const quickRepliesEl = win.querySelector('#chatQuickReplies');
    let history = loadHistory();
    let isTyping = false;

    function renderMessages() {
      messagesEl.innerHTML = '';
      history.forEach(msg => appendMessage(msg, false));
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function appendMessage(msg, scroll = true) {
      const div = document.createElement('div');
      div.className = `chat-message ${msg.type}`;
      const avatar = msg.type === 'bot' ? '🤖' : '👤';
      div.innerHTML = `
        <div class="chat-msg-avatar">${avatar}</div>
        <div class="chat-msg-bubble">${msg.text.replace(/\n/g, '<br>')}</div>
      `;
      messagesEl.appendChild(div);
      if (scroll) setTimeout(() => { messagesEl.scrollTop = messagesEl.scrollHeight; }, 10);
    }

    function showTyping() {
      const div = document.createElement('div');
      div.className = 'chat-message bot';
      div.id = 'typingIndicator';
      div.innerHTML = `
        <div class="chat-msg-avatar">🤖</div>
        <div class="chat-typing">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      `;
      messagesEl.appendChild(div);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function hideTyping() {
      const el = document.getElementById('typingIndicator');
      if (el) el.remove();
    }

    function addUserMessage(text) {
      const msg = { type: 'user', text, ts: Date.now() };
      history.push(msg);
      saveHistory(history);
      appendMessage(msg);
    }

    function addBotMessage(text) {
      const msg = { type: 'bot', text, ts: Date.now() };
      history.push(msg);
      saveHistory(history);
      appendMessage(msg);
    }

    function handleQuickReply(key) {
      if (isTyping) return;
      const resp = responses[key];
      quickRepliesEl.innerHTML = '';
      addUserMessage(resp.user);
      isTyping = true;
      showTyping();

      const delay = 800 + Math.random() * 600;
      setTimeout(() => {
        hideTyping();
        addBotMessage(resp.bot);
        isTyping = false;
        if (resp.action) setTimeout(resp.action, 400);
        renderQuickReplies();
      }, delay);
    }

    function renderQuickReplies() {
      quickRepliesEl.innerHTML = '';
      const options = [
        { key: 'schedule',  label: '📅 Marcar horário' },
        { key: 'hours',     label: '🕒 Funcionamento' },
        { key: 'location',  label: '📍 Localização' },
        { key: 'services',  label: '💈 Serviços' },
        { key: 'whatsapp',  label: '📞 WhatsApp' }
      ];
      options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'quick-reply-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => handleQuickReply(opt.key));
        quickRepliesEl.appendChild(btn);
      });
    }

    // Toggle chat
    trigger.addEventListener('click', () => {
      const isOpen = !win.classList.contains('hidden');
      if (isOpen) {
        win.classList.add('hidden');
      } else {
        win.classList.remove('hidden');
        trigger.querySelector('.chat-badge')?.remove();
        renderMessages();
        renderQuickReplies();
        setTimeout(() => { messagesEl.scrollTop = messagesEl.scrollHeight; }, 50);
      }
    });

    win.querySelector('.chatbot-close').addEventListener('click', () => {
      win.classList.add('hidden');
    });

    // Show badge after delay if not opened
    setTimeout(() => {
      if (win.classList.contains('hidden') && !trigger.querySelector('.chat-badge')) {
        const badge = document.createElement('span');
        badge.className = 'chat-badge';
        trigger.appendChild(badge);
      }
    }, 3000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildChatbot);
  } else {
    buildChatbot();
  }
})();
