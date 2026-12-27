(() => {
  if (window.__odvChatMounted) return;
  window.__odvChatMounted = true;

  const LANG_KEY = 'odv:robo:lang';
  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YAQAAAAAAA==';
  const COPY = {
    pt: {
      subtitle: 'Método Erro Zero',
      welcome: 'Olá, sou o Robô Operador. Como posso ajudar na sua próxima viagem?',
      chips: ['Checklist antes de emitir', 'Voo atrasou — quais meus direitos?', 'Vale a pena o Lote Fundador?'],
      placeholder: 'Escreva sua pergunta',
      thinking: 'Pensando...',
      error: 'Não consegui responder agora. Tente novamente em instantes.',
      open: 'Abrir o chat do Robô Operador',
      reset: 'Recomeçar conversa',
      close: 'Fechar',
      send: 'Enviar',
      voice: 'Voz',
      listen: 'Ouvir',
      stop: 'Parar',
      speaking: 'Falando...',
      generating: 'Gerando voz...',
      mic: 'Falar',
      listening: 'Ouvindo...',
      fabDesktop: 'Falar com o Robô Operador',
      fabMobile: 'Robô Operador · Voz',
      fabSub: 'Voz IA · Grátis',
      calloutAsk: 'Prefere falar por voz ou texto?',
      calloutOpen: 'Abrir Robô Operador',
      calloutTag: 'IA com voz · Ilimitado e grátis',
    },
    en: {
      subtitle: 'Zero-Error Method',
      welcome: 'Hi, I am Robô Operador. How can I help with your next trip?',
      chips: ['Pre-booking checklist', 'Flight delayed — my rights?', 'Is the Founder Plan worth it?'],
      placeholder: 'Write your question',
      thinking: 'Thinking...',
      error: 'I could not reply right now. Please try again shortly.',
      open: 'Open the Robô Operador chat',
      reset: 'Restart conversation',
      close: 'Close',
      send: 'Send',
      voice: 'Voice',
      listen: 'Listen',
      stop: 'Stop',
      speaking: 'Speaking...',
      generating: 'Generating voice...',
      mic: 'Speak',
      listening: 'Listening...',
      fabDesktop: 'Talk to Robô Operador',
      fabMobile: 'Robô Operador · Voice',
      fabSub: 'AI voice · Free',
      calloutAsk: 'Prefer voice or text?',
      calloutOpen: 'Open Robô Operador',
      calloutTag: 'AI voice · Unlimited and free',
    },
  };

  const MIC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg>';
  const SPARK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v10"></path><path d="M8 7v2a4 4 0 0 0 8 0V7"></path><path d="M5 11a7 7 0 0 0 14 0"></path><path d="M12 18v3"></path><path d="M19 4.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"></path></svg>';
  const RESET = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v5h5"></path></svg>';
  const CLOSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
  const SEND = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"></path></svg>';

  const root = document.createElement('div');
  root.className = 'odv-chat no-print';
  document.body.appendChild(root);

  let open = false;
  let turns = [];
  let draft = '';
  let busy = false;
  let error = '';
  let lang = 'pt';
  let voiceOn = false;
  let speakingIndex = null;
  let speechPhase = 'idle';
  let listening = false;
  let recog = null;
  let chatAbort = null;

  try { if (localStorage.getItem(LANG_KEY) === 'en') lang = 'en'; } catch (e) {}

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  }
  function copy() { return COPY[lang]; }
  function speechLang() { return lang === 'en' ? 'en-US' : 'pt-BR'; }
  function speechSupported() { return 'speechSynthesis' in window; }
  function recognitionCtor() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
  function cleanSpeech(text) {
    return String(text)
      .replace(/\u0060\u0060\u0060[\s\S]*?\u0060\u0060\u0060/g, ' ')
      .replace(/\u0060([^\u0060]*)\u0060/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^\s*[-*•]\s+/gm, '')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  let voices = [];
  let utterance = null;
  let speakTimer = null;
  let speakGen = 0;
  let audioEl = null;
  let audioUnlocked = false;
  let unlocking = false;
  let blobUrl = null;
  let ttsAbort = null;

  function loadVoices() { if (speechSupported()) voices = window.speechSynthesis.getVoices() || []; }
  if (speechSupported()) {
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  }
  function pickVoice(code) {
    const list = voices.length ? voices : (speechSupported() ? window.speechSynthesis.getVoices() : []);
    if (!list || !list.length) return null;
    const norm = (value) => String(value || '').toLowerCase().replace('_', '-');
    const wanted = norm(code);
    const prefix = wanted.split('-')[0];
    const preferred = prefix === 'pt' ? 'luciana' : 'samantha';
    const named = list.find((voice) => String(voice.name || '').toLowerCase().includes(preferred) && norm(voice.lang).startsWith(prefix));
    if (named) return named;
    return list.find((voice) => norm(voice.lang) === wanted) || list.find((voice) => norm(voice.lang).startsWith(prefix)) || null;
  }
  function primeSpeech() {
    if (!speechSupported()) return;
    const prime = new SpeechSynthesisUtterance(' ');
    prime.volume = 0;
    prime.rate = 10;
    prime.lang = speechLang();
    const voice = pickVoice(speechLang());
    if (voice) prime.voice = voice;
    utterance = prime;
    window.speechSynthesis.speak(prime);
  }
  function getAudio() {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.preload = 'auto';
      audioEl.setAttribute('playsinline', 'true');
    }
    return audioEl;
  }
  function unlockAudio() {
    const audio = getAudio();
    if (audioUnlocked || unlocking) return;
    unlocking = true;
    const gen = speakGen;
    try {
      audio.src = SILENT_WAV;
      const played = audio.play();
      const done = () => {
        unlocking = false;
        audioUnlocked = true;
        if (speakGen === gen) {
          try { audio.pause(); } catch (e) {}
        }
      };
      if (played && typeof played.then === 'function') played.then(done).catch(() => { unlocking = false; });
      else done();
    } catch (e) {
      unlocking = false;
    }
  }
  function revokeBlob() {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      blobUrl = null;
    }
  }
  function stopSpeech() {
    speakGen += 1;
    if (speakTimer != null) { clearTimeout(speakTimer); speakTimer = null; }
    if (ttsAbort) { ttsAbort.abort(); ttsAbort = null; }
    if (audioEl) {
      audioEl.onended = null;
      audioEl.onerror = null;
      try { audioEl.pause(); } catch (e) {}
    }
    revokeBlob();
    if (speechSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) window.speechSynthesis.cancel();
    utterance = null;
    speakingIndex = null;
    speechPhase = 'idle';
  }
  function speakWithBrowser(clean, index, gen) {
    if (!speechSupported()) {
      if (speakGen === gen) { speakingIndex = null; speechPhase = 'idle'; render(); }
      return;
    }
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = speechLang();
    const voice = pickVoice(speechLang());
    if (voice) utter.voice = voice;
    const finish = () => {
      if (utterance === utter) utterance = null;
      if (speakGen !== gen) return;
      if (speakingIndex === index) speakingIndex = null;
      speechPhase = 'idle';
      render();
    };
    utter.onend = finish;
    utter.onerror = finish;
    utterance = utter;
    speakingIndex = index;
    speechPhase = 'speaking';
    render();
    const start = () => {
      if (speakGen !== gen) return;
      try { window.speechSynthesis.resume(); } catch (e) {}
      window.speechSynthesis.speak(utter);
    };
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
      speakTimer = setTimeout(start, 80);
    } else start();
  }
  async function speak(text, index) {
    const clean = cleanSpeech(text);
    if (!clean) return;
    unlockAudio();
    stopSpeech();
    const gen = speakGen;
    speakingIndex = index;
    speechPhase = 'loading';
    render();
    const controller = new AbortController();
    ttsAbort = controller;
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, lang }),
        signal: controller.signal,
      });
      if (speakGen !== gen) return;
      const type = res.headers.get('content-type') || '';
      if (!res.ok || type.indexOf('audio') === -1) {
        speakWithBrowser(clean, index, gen);
        return;
      }
      const blob = await res.blob();
      if (speakGen !== gen) return;
      if (!blob.size) {
        speakWithBrowser(clean, index, gen);
        return;
      }
      const url = URL.createObjectURL(blob);
      revokeBlob();
      blobUrl = url;
      const audio = getAudio();
      audio.onended = () => {
        if (speakGen !== gen) return;
        revokeBlob();
        if (speakingIndex === index) speakingIndex = null;
        speechPhase = 'idle';
        render();
      };
      audio.onerror = () => {
        if (speakGen !== gen) return;
        revokeBlob();
        speakWithBrowser(clean, index, gen);
      };
      audio.src = url;
      speechPhase = 'speaking';
      render();
      try { await audio.play(); }
      catch (e) {
        if (speakGen !== gen) return;
        speakWithBrowser(clean, index, gen);
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      if (speakGen !== gen) return;
      speakWithBrowser(clean, index, gen);
    } finally {
      if (ttsAbort === controller) ttsAbort = null;
    }
  }

  function listenLabel(index) {
    const c = copy();
    if (speakingIndex !== index) return c.listen;
    if (speechPhase === 'loading') return c.generating;
    return c.speaking + ' · ' + c.stop;
  }

  function fabHtml() {
    const c = copy();
    return '<button type="button" class="odv-chat-fab" aria-haspopup="dialog" aria-expanded="false" aria-label="' + esc(c.open) + '" data-testid="operador-chat-open">'
      + '<span class="odv-chat-live" aria-hidden="true"></span>'
      + SPARK
      + '<span class="odv-chat-fab-copy"><span class="odv-chat-fab-desktop">' + esc(c.fabDesktop) + '</span><span class="odv-chat-fab-mobile">' + esc(c.fabMobile) + '</span><small class="odv-chat-fab-sub">' + esc(c.fabSub) + '</small></span>'
      + '</button>';
  }

  function render() {
    const c = copy();
    syncCallout();
    if (!open) {
      root.innerHTML = fabHtml();
      root.querySelector('[data-testid="operador-chat-open"]').addEventListener('click', () => {
        unlockAudio();
        open = true;
        render();
      });
      return;
    }
    const chips = c.chips.map((item) => '<button type="button" class="odv-chat-chip" data-testid="operador-chat-chip"' + (busy ? ' disabled' : '') + '>' + esc(item) + '</button>').join('');
    const empty = turns.length === 0 ? '<div class="odv-chat-empty"><p>' + esc(c.welcome) + '</p><div class="odv-chat-chips">' + chips + '</div></div>' : '';
    const messages = turns.map((turn, index) => {
      const bubble = '<div class="odv-chat-msg ' + turn.role + '" data-testid="operador-chat-' + turn.role + '">' + esc(turn.content) + '</div>';
      const listen = turn.role === 'assistant'
        ? '<button type="button" class="odv-chat-listen" data-listen="' + index + '" data-testid="operador-chat-listen">' + esc(listenLabel(index)) + '</button>'
        : '';
      return '<div class="odv-chat-row ' + turn.role + '">' + bubble + listen + '</div>';
    }).join('');

    root.innerHTML = '<section class="odv-chat-panel" role="dialog" aria-modal="false" aria-labelledby="odv-chat-title" data-testid="operador-chat-panel">'
      + '<header class="odv-chat-head"><div class="odv-chat-title"><h2 id="odv-chat-title">Operador de Viagens</h2><small>' + esc(c.subtitle) + '</small></div>'
      + '<div class="odv-chat-actions"><div class="odv-chat-lang" role="group" aria-label="PT | EN" data-testid="operador-chat-lang">'
      + '<button type="button" data-lang="pt" class="' + (lang === 'pt' ? 'active' : '') + '">PT</button><span aria-hidden="true">|</span>'
      + '<button type="button" data-lang="en" class="' + (lang === 'en' ? 'active' : '') + '">EN</button></div>'
      + '<button type="button" class="odv-chat-voice' + (voiceOn ? ' active' : '') + '" data-voice aria-pressed="' + voiceOn + '" data-testid="operador-chat-voice">' + esc(c.voice) + '</button>'
      + '<button type="button" class="odv-chat-icon" data-reset aria-label="' + esc(c.reset) + '" data-testid="operador-chat-reset">' + RESET + '</button>'
      + '<button type="button" class="odv-chat-icon" data-close aria-label="' + esc(c.close) + '" data-testid="operador-chat-close">' + CLOSE + '</button>'
      + '</div></header>'
      + '<div class="odv-chat-list" aria-live="polite" data-testid="operador-chat-list">' + empty + messages
      + (busy ? '<div class="odv-chat-thinking" data-testid="operador-chat-thinking">' + esc(c.thinking) + '</div>' : '')
      + (error ? '<div class="odv-chat-error" role="alert">' + esc(error) + '</div>' : '')
      + '</div><form class="odv-chat-form"><textarea rows="1" maxlength="1000" placeholder="' + esc(c.placeholder) + '" data-testid="operador-chat-input"' + (busy ? ' disabled' : '') + '></textarea>'
      + (recognitionCtor() ? '<button type="button" class="odv-chat-mic' + (listening ? ' listening' : '') + '" data-mic aria-label="' + esc(listening ? c.listening : c.mic) + '" data-testid="operador-chat-mic"' + (busy ? ' disabled' : '') + '>' + MIC + '</button>' : '')
      + '<button type="submit" class="odv-chat-send" aria-label="' + esc(c.send) + '" data-testid="operador-chat-send"' + (busy || !draft.trim() ? ' disabled' : '') + '>' + SEND + '</button></form>'
      + (listening ? '<div class="odv-chat-listening">' + esc(c.listening) + '</div>' : '')
      + '</section>';

    const list = root.querySelector('.odv-chat-list');
    if (list) list.scrollTop = list.scrollHeight;
    root.querySelector('[data-close]').addEventListener('click', closeChat);
    root.querySelector('[data-reset]').addEventListener('click', resetChat);
    root.querySelector('[data-voice]').addEventListener('click', toggleVoice);
    root.querySelectorAll('[data-lang]').forEach((button) => button.addEventListener('click', () => {
      lang = button.getAttribute('data-lang') === 'en' ? 'en' : 'pt';
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
      window.dispatchEvent(new CustomEvent('odv:robo-lang', { detail: lang }));
      render();
    }));
    root.querySelectorAll('[data-testid="operador-chat-chip"]').forEach((button) => button.addEventListener('click', () => send(button.textContent || '')));
    root.querySelectorAll('[data-listen]').forEach((button) => button.addEventListener('click', () => {
      unlockAudio();
      const index = Number(button.getAttribute('data-listen'));
      if (speakingIndex === index) { stopSpeech(); render(); }
      else speak(turns[index].content, index);
    }));
    const input = root.querySelector('textarea');
    input.value = draft;
    input.addEventListener('input', () => {
      draft = input.value;
      const sendBtn = root.querySelector('[data-testid="operador-chat-send"]');
      if (sendBtn) sendBtn.disabled = busy || !draft.trim();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(draft); }
    });
    root.querySelector('form.odv-chat-form').addEventListener('submit', (event) => { event.preventDefault(); send(draft); });
    const mic = root.querySelector('[data-mic]');
    if (mic) mic.addEventListener('click', toggleMic);
  }

  function closeChat() {
    stopSpeech();
    if (recog) { try { recog.stop(); } catch (e) {} }
    open = false;
    render();
  }
  function resetChat() {
    if (chatAbort) chatAbort.abort();
    stopSpeech();
    turns = [];
    draft = '';
    error = '';
    busy = false;
    render();
  }
  function toggleVoice() {
    unlockAudio();
    if (voiceOn) { voiceOn = false; stopSpeech(); render(); return; }
    primeSpeech();
    voiceOn = true;
    render();
  }
  function toggleMic() {
    const Ctor = recognitionCtor();
    if (!Ctor || busy) return;
    unlockAudio();
    if (listening) { try { recog && recog.stop(); } catch (e) {} return; }
    recog = new Ctor();
    recog.lang = speechLang();
    recog.interimResults = false;
    recog.continuous = false;
    recog.onresult = (event) => {
      const said = event.results[0] && event.results[0][0] && event.results[0][0].transcript;
      if (said && said.trim()) send(said.trim());
    };
    recog.onerror = () => { listening = false; render(); };
    recog.onend = () => { listening = false; render(); };
    listening = true;
    render();
    try { recog.start(); } catch (e) { listening = false; render(); }
  }
  async function send(text) {
    const content = String(text || '').trim().slice(0, 1000);
    if (!content || busy) return;
    unlockAudio();
    if (voiceOn) primeSpeech();
    turns = turns.concat([{ role: 'user', content }]);
    draft = '';
    error = '';
    busy = true;
    render();
    const controller = new AbortController();
    chatAbort = controller;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: turns.slice(-10), lang }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || typeof data.reply !== 'string' || !data.reply.trim()) {
        error = data && typeof data.error === 'string' ? data.error : copy().error;
      } else {
        turns = turns.concat([{ role: 'assistant', content: data.reply }]);
        if (voiceOn) {
          busy = false;
          render();
          speak(data.reply, turns.length - 1);
          return;
        }
      }
    } catch (err) {
      if (!err || err.name !== 'AbortError') error = copy().error;
    } finally {
      busy = false;
      chatAbort = null;
      render();
    }
  }

  function calloutMarkup() {
    const c = copy();
    return '<div class="odv-robo-callout"><p>' + esc(c.calloutAsk) + '</p>'
      + '<button type="button" class="odv-robo-callout-btn" data-testid="operador-chat-callout-open">' + esc(c.calloutOpen) + '</button>'
      + '<span>' + esc(c.calloutTag) + '</span></div>';
  }
  function syncCallout() {
    const hero = document.querySelector('[data-testid="home-hero-visual"], section.story-hero');
    const existing = document.querySelector('[data-testid="operador-chat-callout"]');
    if (!hero) {
      if (existing && existing.getAttribute('data-odv-injected') === '1') existing.remove();
      return;
    }
    if (existing && existing.getAttribute('data-odv-injected') !== '1') return;
    let node = existing;
    if (!node) {
      node = document.createElement('section');
      node.className = 'odv-robo-callout-wrap';
      node.setAttribute('data-testid', 'operador-chat-callout');
      node.setAttribute('data-odv-injected', '1');
      hero.insertAdjacentElement('afterend', node);
    }
    const html = calloutMarkup();
    if (node.innerHTML !== html) {
      node.innerHTML = html;
      const button = node.querySelector('[data-testid="operador-chat-callout-open"]');
      if (button) button.addEventListener('click', () => {
        unlockAudio();
        open = true;
        render();
      });
    }
  }

  window.addEventListener('odv:open-robo', () => {
    unlockAudio();
    open = true;
    render();
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && open) closeChat(); });

  const observer = new MutationObserver(() => syncCallout());
  observer.observe(document.documentElement, { childList: true, subtree: true });
  render();
})();
