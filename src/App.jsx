import { useEffect, useMemo, useRef, useState } from 'react';
import AnimatedCharacter, { CHARACTERS } from './components/AnimatedCharacter';
import { fetchOllamaReply, testOllama } from './utils/ollamaClient';
import { useStorage } from './hooks/useStorage';

const NAV = [
  ['dashboard', '⌂', 'Dashboard'], ['chat', '✦', 'New Chat'], ['voice', '🎙', 'Voice Chat'],
  ['characters', '◉', 'AI Characters'], ['tools', '⚒', 'Explore AI Tools'],
  ['history', '🕘', 'Chat History'], ['memory', '🧠', 'AI Memory'],
  ['settings', '⚙', 'Settings'], ['profile', '👤', 'My Profile'],
];
const TOOLS = [
  ['📚', 'Study Assistant', 'Help me study this topic step by step: '],
  ['💻', 'Coding Assistant', 'Help me with my programming project: '],
  ['🔎', 'Research Assistant', 'Research this for me and summarize: '],
  ['🎨', 'Creative Assistant', 'Give me creative ideas for: '],
  ['🌍', 'Language Assistant', 'Translate and explain this: '],
  ['☀️', 'Daily Assistant', 'Help me plan my day: '],
];
const EXPRESSIONS = ['Happy', 'Thinking', 'Surprised', 'Serious'];
const uid = () => Math.random().toString(36).slice(2, 10);
const fallbackReply = (name) =>
  `Of course! Let's build something amazing together. (Ollama is not reachable right now, so ${name} is using a built-in reply — start Ollama on your PC for live AI answers.)`;

export default function App() {
  const [view, setView] = useState('dashboard');
  const [expression, setExpression] = useState('Happy');
  const [charState, setCharState] = useState('greeting');
  const [notice, setNotice] = useState('');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [voiceState, setVoiceState] = useState('idle');
  const [voiceText, setVoiceText] = useState('');
  const [memInput, setMemInput] = useState('');
  const [testResult, setTestResult] = useState('');
  const chatEndRef = useRef(null);
  const recogRef = useRef(null);

  const { data: config, save: saveConfig } = useStorage('config.json', {
    settings: { ollamaUrl: 'http://localhost:11434', ollamaModel: 'qwen3:1.7b', character: 'aria', voice: 'default', language: 'Auto', appearance: 'Midnight Purple' },
    profile: { name: 'Boss' },
  });
  const { data: store, save: saveStore } = useStorage('ghazi-ui.json', { conversations: [], memories: [], activeId: null });

  const character = CHARACTERS[config?.settings?.character] || CHARACTERS.aria;
  const conversations = store?.conversations || [];
  const memories = store?.memories || [];
  const active = conversations.find((c) => c.id === store?.activeId) || conversations[0] || null;
  const messages = active?.messages || [];

  useEffect(() => { const t = setTimeout(() => setCharState('idle'), 3500); return () => clearTimeout(t); }, []);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, busy, view]);

  const persist = (next) => saveStore({ conversations, memories, activeId: store?.activeId || null, ...next });
  const setSettings = (patch) => saveConfig({ ...config, settings: { ...config.settings, ...patch } });

  function newChat(preset = '') {
    const conv = { id: uid(), title: preset ? preset.slice(0, 40) : 'New conversation', messages: [], createdAt: Date.now() };
    persist({ conversations: [conv, ...conversations], activeId: conv.id });
    setInput(preset); setView('chat');
    return conv;
  }

  async function send(textArg) {
    const text = (textArg ?? input).trim();
    if (!text || busy) return;
    let conv = active;
    let convs = conversations;
    if (!conv) { conv = { id: uid(), title: text.slice(0, 40), messages: [], createdAt: Date.now() }; convs = [conv, ...conversations]; }
    const withUser = { ...conv, title: conv.messages.length ? conv.title : text.slice(0, 40), messages: [...conv.messages, { role: 'user', text }] };
    convs = convs.map((c) => (c.id === conv.id ? withUser : c));
    persist({ conversations: convs, activeId: conv.id });
    setInput(''); setBusy(true); setCharState('thinking'); setExpression('Thinking');
    let reply; let usedFallback = false;
    try {
      reply = await fetchOllamaReply(config, withUser.messages, memories);
    } catch (e) {
      usedFallback = true; reply = fallbackReply(character.name);
      setNotice(`⚠ ${e.message} — built-in reply shown instead.`);
    }
    setCharState('speaking'); setExpression('Happy');
    let i = 0;
    const tick = () => {
      i = Math.min(reply.length, i + 3);
      const partial = { ...withUser, messages: [...withUser.messages, { role: 'assistant', text: reply.slice(0, i) }] };
      persist({ conversations: convs.map((c) => (c.id === conv.id ? partial : c)), activeId: conv.id });
      if (i < reply.length) setTimeout(tick, 18);
      else { setBusy(false); setCharState('idle'); if (!usedFallback) setNotice(''); }
    };
    tick();
  }

  function speak(text) {
    try {
      const u = new SpeechSynthesisUtterance(text.replace(/\(Ollama[\s\S]*?\)/, ''));
      setVoiceState('speaking'); setCharState('speaking');
      u.onend = () => { setVoiceState('idle'); setCharState('idle'); };
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch { setVoiceState('idle'); setCharState('idle'); }
  }

  async function voiceTurn(spoken) {
    setVoiceText(spoken); setVoiceState('speaking'); setCharState('thinking');
    let reply;
    try { reply = await fetchOllamaReply(config, [{ role: 'user', text: spoken }], memories); }
    catch { reply = "Of course! Let's build something amazing together."; setNotice('⚠ Ollama unreachable — built-in voice reply. Start Ollama for live answers.'); }
    setVoiceText(reply); speak(reply);
  }

  function startVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setVoiceState('listening'); setTimeout(() => voiceTurn('Can you help me with my programming project?'), 1800); return; }
    const r = new SR(); recogRef.current = r; r.lang = 'en-US';
    setVoiceState('listening');
    r.onresult = (e) => voiceTurn(e.results[0][0].transcript);
    r.onerror = () => { setVoiceState('idle'); setNotice('Microphone unavailable — check permissions.'); };
    r.start();
  }

  const recent = useMemo(() => conversations.slice(0, 4), [conversations]);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><img className="brand-logo" src="assets/logo-icon.png" alt="GhaziAI logo" /><div><h1>GhaziAI</h1><p>Your AI. Your Companion. Your World.</p></div></div>
        <nav>
          {NAV.map(([id, icon, label]) => (
            <button key={id} className={view === id ? 'active' : ''} onClick={() => (id === 'chat' ? newChat() : setView(id))}>
              <span>{icon}</span>{label}
            </button>
          ))}
        </nav>
        <div className="side-companion">
          <AnimatedCharacter character={character} state={charState} expression={expression} small />
          <div><strong>{character.name}</strong><span className="online">● Online</span></div>
        </div>
      </aside>

      <main>
        {notice && <div className="notice">{notice}<button onClick={() => setNotice('')}>✕</button></div>}

        {view === 'dashboard' && (
          <section className="page dashboard">
            <div className="hero glass">
              <div className="hero-text">
                <h2>Welcome back!</h2><p className="sub">Your companion is ready.</p>
                <p>{character.name} is here — {character.tagline.toLowerCase()}. Ask anything, by chat or voice.</p>
                <div className="expr-row">{EXPRESSIONS.map((e) => <button key={e} className={expression === e ? 'chip active' : 'chip'} onClick={() => setExpression(e)}>{e}</button>)}</div>
              </div>
              <AnimatedCharacter character={character} state={charState} expression={expression} />
            </div>
            <div className="cards">
              <button className="card glass" onClick={() => newChat()}><span>✦</span>Start New Chat</button>
              <button className="card glass" onClick={() => setView('voice')}><span>🎙</span>Voice Conversation</button>
              <button className="card glass" onClick={() => setView('tools')}><span>⚒</span>Explore AI Tools</button>
              <button className="card glass" onClick={() => setView('history')}><span>🕘</span>Recent Conversations</button>
            </div>
            <div className="glass panel">
              <h3>Recent conversations</h3>
              {recent.length === 0 && <p className="muted">No conversations yet — start your first chat with {character.name}.</p>}
              {recent.map((c) => <button key={c.id} className="row-btn" onClick={() => { persist({ activeId: c.id }); setView('chat'); }}>{c.title}<span>{new Date(c.createdAt).toLocaleDateString()}</span></button>)}
            </div>
          </section>
        )}

        {view === 'characters' && (
          <section className="page">
            <h2>AI Characters</h2><p className="sub">Choose your companion — the same character appears everywhere.</p>
            <div className="char-grid">
              {Object.values(CHARACTERS).map((c) => (
                <div key={c.id} className={`glass char-card ${character.id === c.id ? 'selected' : ''}`}>
                  <AnimatedCharacter character={c} state={character.id === c.id ? charState : 'idle'} expression={expression} />
                  <h3>{c.name}</h3><p className="muted">{c.personality}</p>
                  <p className="muted">🎙 {c.voice}</p>
                  <button className="primary" onClick={() => { setSettings({ character: c.id }); setCharState('greeting'); setTimeout(() => setCharState('idle'), 3000); }}>
                    {character.id === c.id ? '✓ Selected' : `Select ${c.name}`}
                  </button>
                </div>
              ))}
            </div>
            <div className="expr-row center">{EXPRESSIONS.map((e) => <button key={e} className={expression === e ? 'chip active' : 'chip'} onClick={() => setExpression(e)}>{e}</button>)}</div>
          </section>
        )}

        {view === 'chat' && (
          <section className="chat-layout">
            <div className="glass chat-history">
              <button className="primary full" onClick={() => newChat()}>＋ New Chat</button>
              {conversations.map((c) => (
                <button key={c.id} className={`row-btn ${active?.id === c.id ? 'active' : ''}`} onClick={() => persist({ activeId: c.id })}>{c.title}</button>
              ))}
            </div>
            <div className="glass chat-main">
              <div className="messages">
                {messages.length === 0 && <div className="empty"><h3>Chat with {character.name}</h3><p className="muted">Try: “Can you help me with my programming project?”</p></div>}
                {messages.map((m, i) => (
                  <div key={i} className={`msg ${m.role}`}>
                    <div className="bubble">{m.text || '…'}</div>
                    {m.role === 'assistant' && m.text && (
                      <div className="msg-actions">
                        <button onClick={() => navigator.clipboard?.writeText(m.text)}>Copy</button>
                        <button onClick={() => { const prev = [...messages].reverse().find((x) => x.role === 'user'); if (prev) send(prev.text); }}>Regenerate</button>
                        <button onClick={() => speak(m.text)}>🔊</button>
                      </div>
                    )}
                  </div>
                ))}
                {busy && <div className="msg assistant"><div className="bubble typing"><span /><span /><span /></div></div>}
                <div ref={chatEndRef} />
              </div>
              <div className="composer">
                <button title="Attach" onClick={() => setNotice('Attachments are coming soon.')}>📎</button>
                <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Message ${character.name}…`}
                  onKeyDown={(e) => e.key === 'Enter' && send()} />
                <button title="Voice" onClick={() => setView('voice')}>🎙</button>
                <button className="primary" onClick={() => send()} disabled={busy}>Send ➤</button>
              </div>
            </div>
            <div className="glass chat-char">
              <AnimatedCharacter character={character} state={charState} expression={expression} />
              <h3>{character.name}</h3><p className="muted">{character.tagline}</p>
              <span className="online">● {busy ? 'Thinking…' : 'Online'}</span>
            </div>
          </section>
        )}

        {view === 'voice' && (
          <section className="page voice-page">
            <div className={`wave-wrap ${voiceState}`}>
              <AnimatedCharacter character={character} state={voiceState === 'speaking' ? 'speaking' : charState} expression={expression} />
              <svg className="wave-ring" viewBox="0 0 200 200">{Array.from({ length: 48 }).map((_, i) => {
                const a = (i / 48) * Math.PI * 2; const len = voiceState === 'idle' ? 6 : 10 + Math.abs(Math.sin(i * 1.7)) * 22;
                return <line key={i} x1={100 + Math.cos(a) * 84} y1={100 + Math.sin(a) * 84} x2={100 + Math.cos(a) * (84 + len)} y2={100 + Math.sin(a) * (84 + len)} style={{ animationDelay: `${i * 40}ms` }} />;
              })}</svg>
            </div>
            <h2>{voiceState === 'listening' ? 'Listening…' : voiceState === 'speaking' ? 'Your companion is speaking.' : `Talk with ${character.name}`}</h2>
            {voiceText && <p className="voice-text glass">{voiceText}</p>}
            <button className="mic-btn" onClick={() => (voiceState === 'idle' ? startVoice() : (recogRef.current?.stop(), speechSynthesis.cancel(), setVoiceState('idle'), setCharState('idle')))}>
              {voiceState === 'idle' ? '🎙 Start talking' : '■ Stop'}
            </button>
          </section>
        )}

        {view === 'tools' && (
          <section className="page"><h2>Explore AI Tools</h2><p className="sub">Pick a tool — {character.name} opens a chat ready for it.</p>
            <div className="cards tools">{TOOLS.map(([icon, name, preset]) => (
              <button key={name} className="card glass" onClick={() => newChat(preset)}><span>{icon}</span>{name}</button>))}
            </div></section>
        )}

        {view === 'history' && (
          <section className="page"><h2>Chat History</h2>
            <div className="glass panel">
              {conversations.length === 0 && <p className="muted">No conversations yet.</p>}
              {conversations.map((c) => (
                <div key={c.id} className="row-line">
                  <button className="row-btn" onClick={() => { persist({ activeId: c.id }); setView('chat'); }}>{c.title}<span>{c.messages.length} messages</span></button>
                  <button className="danger" onClick={() => persist({ conversations: conversations.filter((x) => x.id !== c.id) })}>Delete</button>
                </div>
              ))}
            </div></section>
        )}

        {view === 'memory' && (
          <section className="page"><h2>AI Memory</h2><p className="sub">Things {character.name} should remember about you. Memories are shared with the AI in chat.</p>
            <div className="glass panel">
              <div className="inline-form">
                <input value={memInput} onChange={(e) => setMemInput(e.target.value)} placeholder="e.g. My name is Boss and I make YouTube videos"
                  onKeyDown={(e) => { if (e.key === 'Enter' && memInput.trim()) { persist({ memories: [...memories, memInput.trim()] }); setMemInput(''); } }} />
                <button className="primary" onClick={() => { if (memInput.trim()) { persist({ memories: [...memories, memInput.trim()] }); setMemInput(''); } }}>Remember</button>
              </div>
              {memories.length === 0 && <p className="muted">No memories yet.</p>}
              {memories.map((m, i) => <div key={i} className="row-line"><span>🧠 {m}</span><button className="danger" onClick={() => persist({ memories: memories.filter((_, j) => j !== i) })}>Forget</button></div>)}
            </div></section>
        )}

        {view === 'settings' && (
          <section className="page"><h2>Settings</h2>
            <div className="glass panel form">
              <h3>Ollama connection (your local AI backend)</h3>
              <label>Ollama URL<input value={config?.settings?.ollamaUrl || ''} onChange={(e) => setSettings({ ollamaUrl: e.target.value })} /></label>
              <label>Model<input value={config?.settings?.ollamaModel || ''} onChange={(e) => setSettings({ ollamaModel: e.target.value })} /></label>
              <button className="primary" onClick={async () => { setTestResult('Testing…'); try { setTestResult(await testOllama(config)); } catch (e) { setTestResult(`✕ ${e.message}`); } }}>Test connection</button>
              {testResult && <p className="muted">{testResult}</p>}
              <p className="muted">Run Ollama on your PC and pull the model once: <code>ollama pull qwen3:1.7b</code>. In the Electron app no CORS setup is needed. If you open this UI in a browser instead, set <code>OLLAMA_ORIGINS=*</code> before starting Ollama.</p>
              <h3>Companion</h3>
              <label>Character<select value={character.id} onChange={(e) => setSettings({ character: e.target.value })}><option value="aria">Aria</option><option value="kai">Kai</option></select></label>
              <label>Voice<select value={config?.settings?.voice || 'default'} onChange={(e) => setSettings({ voice: e.target.value })}><option value="default">Default</option><option value="soft">Soft</option><option value="energetic">Energetic</option></select></label>
              <label>Language<select value={config?.settings?.language || 'Auto'} onChange={(e) => setSettings({ language: e.target.value })}><option>Auto</option><option>English</option><option>Urdu</option><option>Roman Urdu</option></select></label>
              <label>Appearance<select value={config?.settings?.appearance || 'Midnight Purple'} onChange={(e) => setSettings({ appearance: e.target.value })}><option>Midnight Purple</option><option>Deep Violet</option><option>Electric Blue</option></select></label>
              <p className="muted">AI configuration: temperature 0.7 • Memory: {memories.length} saved • Settings save automatically.</p>
            </div></section>
        )}

        {view === 'profile' && (
          <section className="page"><h2>My Profile</h2>
            <div className="glass panel form">
              <AnimatedCharacter character={character} state={charState} expression={expression} small />
              <label>Your name<input value={config?.profile?.name || ''} onChange={(e) => saveConfig({ ...config, profile: { name: e.target.value } })} /></label>
              <p className="muted">Companion: {character.name} • Conversations: {conversations.length} • Memories: {memories.length}</p>
              <img className="profile-logo" src="assets/logo.png" alt="GhaziAI logo" /><p className="muted">GhaziAI — More than an AI. Your digital companion.</p>
            </div></section>
        )}
      </main>
    </div>
  );
}
