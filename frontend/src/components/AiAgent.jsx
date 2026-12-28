import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Trash2, Copy, Check, Database, Bot, User } from 'lucide-react';

const WELCOME_MSG = {
  role: 'assistant',
  text: 'Assalam-o-Alaikum! Main KernelX AI Agent hoon. Main tumhare live MongoDB simulation logs analyze kar ke recommendations de sakta hoon. Kya check karein?',
};

const QUICK_PROMPTS = [
  'Mere saved logs analyze karo aur best algorithm batao',
  'CPU Scheduling benchmarks compare karo',
  'Deadlock avoid karne ke 4 methods short mein batao',
  'Memory fragmentation kam karne ki tip do',
];

const formatReply = (text) => {
  if (!text) return '';
  return text
    .replace(/^#{1,6}\s*/gm, '')     // ### headings hatao
    .replace(/\*\*(.*?)\*\*/g, '$1') // **bold** ke stars hatao
    .replace(/^\*\s+/gm, '• ')       // * bullets ko • banao
    .replace(/^\s*-\s+/gm, '• ')     // - bullets ko • banao
    .replace(/\*/g, '');             // baki koi bhi * hatao
};

export default function AiAgent() {
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [meta, setMeta] = useState(null);
  const endRef = useRef(null);

  // Load saved AI chat history from MongoDB on mount
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/ai/history');
        if (!res.ok) throw new Error('Failed to load chat history');
        const data = await res.json();

        if (Array.isArray(data) && data.length > 0) {
          const formatted = data.map((m) => ({
            role: m.role,
            text: m.content,
          }));
          setMessages([WELCOME_MSG, ...formatted]);

          const lastAssistant = [...data].reverse().find((m) => m.role === 'assistant');
          if (lastAssistant && lastAssistant.logsAnalyzed !== undefined) {
            setMeta({ logs: lastAssistant.logsAnalyzed, source: 'MongoDB Atlas' });
          }
        }
      } catch (err) {
        console.error('History load error:', err.message);
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchHistory();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textToSend) => {
    const prompt = (textToSend ?? input).trim();
    if (!prompt || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:5000/api/ai/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI Agent failed');

      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
      setMeta({ logs: data.logsAnalyzed, source: data.source });
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: err.message || 'Connection failed. Check backend server.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Permanently clear chat history in MongoDB
  const handleClearChat = async () => {
    try {
      await fetch('http://localhost:5000/api/ai/history', { method: 'DELETE' });
      setMessages([WELCOME_MSG]);
      setMeta(null);
    } catch (err) {
      console.error('Clear chat error:', err.message);
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(formatReply(text));
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3rem)] max-w-5xl mx-auto glass-panel rounded-2xl overflow-hidden shadow-2xl shadow-black/40">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-800/70 flex items-center justify-between bg-slate-900/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">KernelX AI Agent</h2>
            <p className="text-xs text-slate-400">Live OS Analyst • Powered by Gemini 3.5 Flash Lite</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {meta && (
            <span className="hidden sm:flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              <Database className="w-3.5 h-3.5" />
              {meta.logs} logs • {meta.source}
            </span>
          )}
          <button
            onClick={handleClearChat}
            title="Clear Chat (MongoDB)"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="px-6 py-3 border-b border-slate-800/50 flex gap-2 overflow-x-auto bg-slate-900/20">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q)}
            disabled={loading}
            className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-slate-800/70 hover:bg-cyan-500/15 text-slate-300 hover:text-cyan-300 border border-slate-700/70 hover:border-cyan-500/40 transition-all duration-200 disabled:opacity-50 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
        {loadingHistory ? (
          <div className="text-center text-xs text-slate-400 font-mono py-6">
            Loading chat history from MongoDB Atlas...
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isError = msg.role === 'error';
            return (
              <div key={idx} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && (
                  <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${isError ? 'bg-rose-500/20 text-rose-400' : 'bg-indigo-500/20 text-indigo-300'}`}>
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`group relative max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-gradient-to-br from-cyan-600 to-indigo-600 text-white shadow-md shadow-cyan-500/10'
                      : isError
                      ? 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
                      : 'bg-slate-800/60 text-slate-200 border border-slate-700/50'
                  }`}
                >
                  {isUser ? msg.text : formatReply(msg.text)}
                  {!isUser && !isError && (
                    <button
                      onClick={() => handleCopy(msg.text, idx)}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1.5 rounded-md bg-slate-900/80 text-slate-400 hover:text-cyan-300 transition cursor-pointer"
                      title="Copy reply"
                    >
                      {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-cyan-500/20 text-cyan-300">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex gap-3 items-center text-slate-400 text-sm">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
              <Bot className="w-4 h-4 text-indigo-300 animate-pulse" />
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-slate-800/50 border border-slate-700/50 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:150ms]" />
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:300ms]" />
              <span className="ml-1 text-xs">Analyzing MongoDB logs...</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-4 border-t border-slate-800/70 bg-slate-900/60"
      >
        <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-700/70 focus-within:border-cyan-500/60 rounded-xl px-3 py-2 transition">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Apne OS logs, CPU scheduling, ya Deadlock ke bare mein poocho..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-2 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white disabled:opacity-40 transition shadow-md shadow-cyan-500/20 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}