import React, { useState } from 'react';
import { Bot, Send, Sparkles, User, Loader2 } from 'lucide-react';

const OFFLINE_KNOWLEDGE = [
  {
    keywords: ['deadlock', 'banker', 'coffman', 'circular', 'starvation'],
    answer:
      '**Deadlock & Prevention:**\nA deadlock occurs when processes wait forever for resources held by each other. All 4 Coffman Conditions must hold:\n1. **Mutual Exclusion**\n2. **Hold and Wait**\n3. **No Preemption**\n4. **Circular Wait**\n\n**Solution:** Use **Banker’s Algorithm** (Deadlock Lab tab) to verify a Safe Sequence before allocating resources.',
  },
  {
    keywords: ['round robin', 'rr', 'quantum', 'scheduling', 'fcfs', 'sjf', 'srtf', 'priority', 'convoy'],
    answer:
      '**CPU Scheduling Algorithms:**\n• **FCFS:** Non-preemptive, suffers from *Convoy Effect*.\n• **SJF / SRTF:** Minimizes average waiting time, can cause starvation for long jobs.\n• **Round Robin (RR):** Preemptive time-sharing using a fixed *Time Quantum*. Best for interactive systems.',
  },
  {
    keywords: ['paging', 'page fault', 'lru', 'fifo', 'optimal', 'belady', 'memory', 'mmu', 'tlb', 'virtual memory'],
    answer:
      '**Virtual Memory & Paging:**\n• **Page Table & TLB:** Translates Virtual Addresses to Physical Frames.\n• **Page Fault:** Triggered when a requested page is not in RAM.\n• **Belady’s Anomaly:** In FIFO, adding more RAM frames can actually increase page faults. LRU prevents this.',
  },
  {
    keywords: ['thrashing', 'working set', 'page fault rate'],
    answer:
      '**Thrashing in OS:**\nThrashing happens when a system spends more time swapping pages in and out of disk (handling page faults) than executing actual instructions. It occurs when total working-set memory exceeds physical RAM. **Fix:** Reduce degree of multiprogramming or use Working-Set model.',
  },
  {
    keywords: ['semaphore', 'mutex', 'race', 'critical section', 'producer', 'consumer', 'dining', 'synchronization'],
    answer:
      '**Process Synchronization:**\n• **Race Condition:** Uncontrolled concurrent access to shared data.\n• **Mutex:** Binary lock ensuring mutual exclusion in the Critical Section.\n• **Semaphores:** Signaling counters (`wait()` / `signal()`) used in Producer-Consumer & Dining Philosophers.',
  },
  {
    keywords: ['disk', 'scan', 'sstf', 'seek', 'elevator', 'c-scan', 'look'],
    answer:
      '**Disk Scheduling:**\n• **SSTF:** Picks nearest cylinder next (low seek time, possible starvation).\n• **SCAN (Elevator):** Sweeps end-to-end servicing requests.\n• **C-SCAN:** Returns to track 0 immediately for uniform wait times.',
  },
  {
    keywords: ['pcb', 'process', 'thread', 'context switch', 'fork', 'zombie', 'orphan'],
    answer:
      '**Processes, Threads & PCB:**\n• **PCB:** Stores PID, State, Program Counter, Registers, and Memory limits.\n• **Threads:** Lightweight execution units sharing the parent process heap & code.\n• **Zombie Process:** Finished execution (`exit`), but entry still in PCB table waiting for parent `wait()`.',
  },
  {
    keywords: ['inode', 'file system', 'contiguous', 'linked', 'indexed', 'allocation', 'fat'],
    answer:
      '**File System & Inodes:**\n• **Inode:** Stores file metadata (permissions, size, disk block pointers) without the filename.\n• **Allocation:** *Contiguous* (fast sequential read, external fragmentation), *Linked* (no fragmentation, slow random access), *Indexed* (fast random access via index block).',
  },
  {
    keywords: ['interrupt', 'system call', 'syscall', 'kernel mode', 'user mode', 'trap'],
    answer:
      '**System Calls & Interrupts:**\n• **System Call:** Interface allowing User Mode apps to request Kernel Mode services (e.g., `fork()`, `read()`, `open()`).\n• **Interrupt / Trap:** Hardware or software signal that pauses CPU execution and jumps to an Interrupt Service Routine (ISR).',
  },
];

const QUICK_PROMPTS = [
  'What is Thrashing in OS?',
  'Explain Zombie vs Orphan Process',
  'How do System Calls & Interrupts work?',
  'Compare Contiguous vs Indexed File Allocation',
];

const AiTutor = () => {
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: 'Assalam-o-Alaikum! Main ab **Real AI + Full OS Knowledge Engine** ke saath upgraded hoon. Koi bhi Operating Systems ka sawal poochho (Urdu/Roman Urdu ya English mein) — main exact aur detailed jawab dunga!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const getFallbackReply = (query) => {
    const q = query.toLowerCase();
    const match = OFFLINE_KNOWLEDGE.find((item) => item.keywords.some((kw) => q.includes(kw)));
    if (match) return match.answer;
    return `**"${query}"** ke baray mein:\nOperating System mein har resource (CPU, RAM, Disk, I/O) kernel ke zariye manage hota hai. Agar tum kisi specific algorithm ya concept (jaise Thrashing, Semaphore, Inodes, System Calls, ya Scheduling) ka naam likho toh main usay step-by-step explain kar dunga!`;
  };

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const response = await fetch('https://text.pollinations.ai/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content:
                'You are KernelX AI Tutor, an expert Operating Systems professor and simulator assistant. Give clear, concise, accurate technical explanations with bullet points and examples. Answer in the same language the user asks in (English or Roman Urdu).',
            },
            { role: 'user', content: query },
          ],
          model: 'openai',
        }),
      });

      if (!response.ok) throw new Error('API unavailable');
      const aiText = await response.text();
      if (!aiText || aiText.trim().length < 5) throw new Error('Empty reply');

      setMessages((prev) => [...prev, { role: 'ai', text: aiText.trim() }]);
    } catch {
      const fallback = getFallbackReply(query);
      setMessages((prev) => [...prev, { role: 'ai', text: fallback }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Bot className="text-cyan-400" /> KernelX AI Operating Systems Tutor
        </h2>
        <p className="text-sm text-slate-400">
          Live AI-powered Operating Systems mentor (supports English & Roman Urdu)
        </p>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            onClick={() => sendMessage(prompt)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0f172a] hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 rounded-full text-xs transition cursor-pointer disabled:opacity-50"
          >
            <Sparkles size={12} /> {prompt}
          </button>
        ))}
      </div>

      {/* Chat Box */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[480px]">
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'ai' && (
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
                  <Bot size={18} />
                </div>
              )}
              <div
                className={`max-w-[80%] p-3.5 rounded-xl text-sm whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-cyan-500 text-slate-950 font-medium'
                    : 'bg-slate-950 border border-slate-800 text-slate-200'
                }`}
              >
                {m.text}
              </div>
              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 shrink-0">
                  <User size={16} />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono">
              <Loader2 size={16} className="animate-spin" /> KernelX AI is thinking...
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Koi bhi OS sawal poochho (English ya Roman Urdu mein)..."
            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-lg text-sm transition cursor-pointer disabled:opacity-50"
          >
            <Send size={16} /> Ask
          </button>
        </form>
      </div>
    </div>
  );
};

export default AiTutor;