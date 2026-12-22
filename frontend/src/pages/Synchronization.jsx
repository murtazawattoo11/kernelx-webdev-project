import React, { useState } from 'react';
import { RefreshCw, Lock, Unlock, PlusCircle, MinusCircle, RotateCcw, Utensils, Save, Check } from 'lucide-react';
import { saveSimulationLog } from '../utils/logService';

const Synchronization = () => {
  const [activeLab, setActiveLab] = useState('producer');

  // --- LAB 1: PRODUCER-CONSUMER (BOUNDED BUFFER) ---
  const BUFFER_SIZE = 5;
  const [buffer, setBuffer] = useState(['PKT-101', 'PKT-102']);
  const [mutex, setMutex] = useState(1);
  const [logs, setLogs] = useState([
    '[INIT] Bounded Buffer initialized (Capacity = 5)',
    '[INIT] Semaphores: Mutex = 1, Empty = 3, Full = 2',
  ]);
  const [itemCounter, setItemCounter] = useState(103);
  const [prodSaving, setProdSaving] = useState(false);
  const [prodSaved, setProdSaved] = useState(false);

  const emptySem = BUFFER_SIZE - buffer.length;
  const fullSem = buffer.length;

  const addLog = (msg) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 11)]);
  };

  const handleProduce = () => {
    if (emptySem === 0) {
      addLog('BLOCKED (Producer): Empty Semaphore = 0! Buffer Full. Waiting for Consumer...');
      return;
    }
    setMutex(0); // wait(mutex)
    const newItem = `PKT-${itemCounter}`;
    setItemCounter((c) => c + 1);
    setBuffer((prev) => [...prev, newItem]);
    addLog(`PRODUCED ${newItem}: wait(empty), wait(mutex) → Critical Section → signal(mutex), signal(full)`);
    setProdSaved(false);
    setTimeout(() => setMutex(1), 250);
  };

  const handleConsume = () => {
    if (fullSem === 0) {
      addLog('BLOCKED (Consumer): Full Semaphore = 0! Buffer Empty. Waiting for Producer...');
      return;
    }
    setMutex(0); // wait(mutex)
    const consumedItem = buffer[0];
    setBuffer((prev) => prev.slice(1));
    addLog(`CONSUMED ${consumedItem}: wait(full), wait(mutex) → Critical Section → signal(mutex), signal(empty)`);
    setProdSaved(false);
    setTimeout(() => setMutex(1), 250);
  };

  const resetProducerConsumer = () => {
    setBuffer(['PKT-101', 'PKT-102']);
    setItemCounter(103);
    setMutex(1);
    setLogs(['[RESET] Buffer reset to 2 items. Mutex = 1, Empty = 3, Full = 2']);
    setProdSaved(false);
  };

  const handleSaveProducerLog = async () => {
    if (prodSaving || prodSaved) return;
    setProdSaving(true);
    const ok = await saveSimulationLog({
      moduleName: 'Synchronization',
      algorithm: 'Producer-Consumer (Semaphores)',
      summary: `Buffer: ${fullSem}/${BUFFER_SIZE} full | Empty: ${emptySem} | Mutex: ${mutex} | Items: ${buffer.join(', ') || 'None'}`,
      metrics: {
        bufferSize: BUFFER_SIZE,
        fullSem,
        emptySem,
        mutex,
        bufferItems: buffer,
      },
    });
    setProdSaving(false);
    if (ok) setProdSaved(true);
  };

  // --- LAB 2: DINING PHILOSOPHERS ---
  const [philosophers, setPhilosophers] = useState([
    { id: 0, name: 'Philosopher 0', state: 'THINKING', leftFork: false, rightFork: false },
    { id: 1, name: 'Philosopher 1', state: 'THINKING', leftFork: false, rightFork: false },
    { id: 2, name: 'Philosopher 2', state: 'THINKING', leftFork: false, rightFork: false },
    { id: 3, name: 'Philosopher 3', state: 'THINKING', leftFork: false, rightFork: false },
    { id: 4, name: 'Philosopher 4', state: 'THINKING', leftFork: false, rightFork: false },
  ]);
  const [forks, setForks] = useState([true, true, true, true, true]); // true = available
  const [philMsg, setPhilMsg] = useState('Click any Philosopher to request chopsticks (Asymmetric Deadlock-Free Rule enabled).');
  const [diningSaving, setDiningSaving] = useState(false);
  const [diningSaved, setDiningSaved] = useState(false);

  const togglePhilosopher = (id) => {
    const p = philosophers[id];
    const leftIdx = id;
    const rightIdx = (id + 1) % 5;

    if (p.state === 'EATING') {
      // Release both forks
      const updatedForks = [...forks];
      updatedForks[leftIdx] = true;
      updatedForks[rightIdx] = true;
      setForks(updatedForks);

      setPhilosophers((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, state: 'THINKING', leftFork: false, rightFork: false } : item
        )
      );
      setPhilMsg(`${p.name} finished eating and released Chopsticks #${leftIdx} & #${rightIdx}.`);
    } else {
      // Try to pick up both chopsticks atomically / asymmetrically
      if (forks[leftIdx] && forks[rightIdx]) {
        const updatedForks = [...forks];
        updatedForks[leftIdx] = false;
        updatedForks[rightIdx] = false;
        setForks(updatedForks);

        setPhilosophers((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, state: 'EATING', leftFork: true, rightFork: true } : item
          )
        );
        setPhilMsg(`${p.name} acquired Chopsticks #${leftIdx} & #${rightIdx} and is now EATING.`);
      } else {
        setPhilosophers((prev) =>
          prev.map((item) => (item.id === id ? { ...item, state: 'HUNGRY' } : item))
        );
        setPhilMsg(
          `${p.name} is HUNGRY — Chopstick #${!forks[leftIdx] ? leftIdx : rightIdx} is currently locked by a neighbor!`
        );
      }
    }
    setDiningSaved(false);
  };

  const resetDining = () => {
    setPhilosophers(philosophers.map((p) => ({ ...p, state: 'THINKING', leftFork: false, rightFork: false })));
    setForks([true, true, true, true, true]);
    setPhilMsg('All philosophers are back to THINKING. All 5 chopsticks unlocked.');
    setDiningSaved(false);
  };

  const handleSaveDiningLog = async () => {
    if (diningSaving || diningSaved) return;
    setDiningSaving(true);
    const eating = philosophers.filter((p) => p.state === 'EATING').map((p) => `P${p.id}`);
    const hungry = philosophers.filter((p) => p.state === 'HUNGRY').map((p) => `P${p.id}`);
    const lockedForks = forks.filter((isFree) => !isFree).length;

    const ok = await saveSimulationLog({
      moduleName: 'Synchronization',
      algorithm: 'Dining Philosophers',
      summary: `Eating: ${eating.join(', ') || 'None'} | Hungry: ${hungry.join(', ') || 'None'} | Locked Forks: ${lockedForks}/5`,
      metrics: {
        eatingCount: eating.length,
        hungryCount: hungry.length,
        lockedForks,
        states: philosophers.map((p) => ({ id: p.id, state: p.state })),
      },
    });
    setDiningSaving(false);
    if (ok) setDiningSaved(true);
  };

  return (
    <div className="space-y-6">
      {/* Header & Lab Switcher */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <RefreshCw className="text-cyan-400" /> Process Synchronization & Concurrency Lab
          </h2>
          <p className="text-sm text-slate-400">
            Prevent race conditions using Mutual Exclusion (Mutex) locks and Counting Semaphores
          </p>
        </div>

        <div className="flex bg-[#0f172a] p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveLab('producer')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
              activeLab === 'producer' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Producer-Consumer (Semaphores)
          </button>
          <button
            onClick={() => setActiveLab('dining')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
              activeLab === 'dining' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Dining Philosophers
          </button>
        </div>
      </div>

      {/* ================= LAB 1: PRODUCER - CONSUMER ================= */}
      {activeLab === 'producer' && (
        <div className="space-y-6">
          {/* Semaphore Live Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0f172a] p-4 rounded-xl border border-cyan-500/30 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 uppercase">Binary Semaphore (Mutex)</p>
                <h4 className="text-2xl font-bold text-cyan-400 mt-1">{mutex}</h4>
                <span className="text-[11px] text-slate-500">
                  {mutex === 1 ? 'UNLOCKED (CS Available)' : 'LOCKED (In Critical Section)'}
                </span>
              </div>
              {mutex === 1 ? <Unlock className="text-cyan-400" size={28} /> : <Lock className="text-rose-400" size={28} />}
            </div>

            <div className="bg-[#0f172a] p-4 rounded-xl border border-emerald-500/30">
              <p className="text-xs text-slate-400 uppercase">Empty Slots Semaphore</p>
              <h4 className="text-2xl font-bold text-emerald-400 mt-1">{emptySem} / {BUFFER_SIZE}</h4>
              <span className="text-[11px] text-slate-500">Free spaces available for Producer</span>
            </div>

            <div className="bg-[#0f172a] p-4 rounded-xl border border-purple-500/30">
              <p className="text-xs text-slate-400 uppercase">Full Slots Semaphore</p>
              <h4 className="text-2xl font-bold text-purple-400 mt-1">{fullSem} / {BUFFER_SIZE}</h4>
              <span className="text-[11px] text-slate-500">Ready items available for Consumer</span>
            </div>
          </div>

          {/* Bounded Buffer Visual + Controls */}
          <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
                Shared Bounded Buffer Queue (Size = {BUFFER_SIZE})
              </h3>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={handleSaveProducerLog}
                  disabled={prodSaving || prodSaved}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    prodSaved
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border-cyan-500/30'
                  }`}
                >
                  {prodSaved ? <Check size={14} /> : <Save size={14} />}
                  {prodSaving ? 'Saving...' : prodSaved ? 'Saved' : 'Save Snapshot'}
                </button>
                <button
                  onClick={handleProduce}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs transition cursor-pointer"
                >
                  <PlusCircle size={15} /> Produce Item
                </button>
                <button
                  onClick={handleConsume}
                  className="flex items-center gap-1.5 px-4 py-2 bg-purple-500 hover:bg-purple-400 text-white font-semibold rounded-lg text-xs transition cursor-pointer"
                >
                  <MinusCircle size={15} /> Consume Item
                </button>
                <button
                  onClick={resetProducerConsumer}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs border border-slate-700 transition cursor-pointer"
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>

            {/* 5 Buffer Slots */}
            <div className="grid grid-cols-5 gap-3">
              {Array.from({ length: BUFFER_SIZE }).map((_, idx) => {
                const item = buffer[idx];
                return (
                  <div
                    key={idx}
                    className={`h-20 rounded-xl border flex flex-col items-center justify-center font-mono transition-all ${
                      item
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                        : 'bg-slate-950 border-slate-800 text-slate-600'
                    }`}
                  >
                    <span className="text-[10px] text-slate-500 mb-1">Slot [{idx}]</span>
                    <span className="text-sm font-bold">{item || 'EMPTY'}</span>
                  </div>
                );
              })}
            </div>

            {/* Semaphore Execution Log */}
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1.5 font-mono text-xs max-h-52 overflow-y-auto">
              <div className="text-[11px] text-slate-500 uppercase mb-2">Kernel Semaphore Trace Log</div>
              {logs.map((entry, idx) => (
                <div
                  key={idx}
                  className={
                    entry.includes('BLOCKED')
                      ? 'text-rose-400'
                      : entry.includes('PRODUCED')
                      ? 'text-emerald-400'
                      : entry.includes('CONSUMED')
                      ? 'text-purple-400'
                      : 'text-slate-400'
                  }
                >
                  {entry}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= LAB 2: DINING PHILOSOPHERS ================= */}
      {activeLab === 'dining' && (
        <div className="bg-[#0f172a] p-6 rounded-xl border border-slate-800 space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                <Utensils size={16} className="text-amber-400" /> Dining Philosophers Resource Contention Lab
              </h3>
              <p className="text-xs text-slate-400 mt-1">{philMsg}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveDiningLog}
                disabled={diningSaving || diningSaved}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  diningSaved
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border-amber-500/30'
                }`}
              >
                {diningSaved ? <Check size={14} /> : <Save size={14} />}
                {diningSaving ? 'Saving...' : diningSaved ? 'Saved' : 'Save Snapshot'}
              </button>
              <button
                onClick={resetDining}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs border border-slate-700 cursor-pointer"
              >
                <RotateCcw size={14} /> Reset Table
              </button>
            </div>
          </div>

          {/* Philosophers Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            {philosophers.map((p) => {
              const leftIdx = p.id;
              const rightIdx = (p.id + 1) % 5;
              return (
                <div
                  key={p.id}
                  onClick={() => togglePhilosopher(p.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition text-center space-y-2 ${
                    p.state === 'EATING'
                      ? 'bg-emerald-500/15 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : p.state === 'HUNGRY'
                      ? 'bg-amber-500/15 border-amber-500/50'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-bold text-white">{p.name}</div>
                  <div
                    className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-bold ${
                      p.state === 'EATING'
                        ? 'bg-emerald-500 text-slate-950'
                        : p.state === 'HUNGRY'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {p.state}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 pt-1">
                    Needs Fork #{leftIdx} & #{rightIdx}
                  </div>
                  <div className="text-[10px] text-cyan-400 pt-1">
                    {p.state === 'EATING' ? 'Click to Release Forks' : 'Click to Request Forks'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Shared Chopsticks (Mutex Locks) Status */}
          <div className="pt-4 border-t border-slate-800">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Shared Chopstick Mutex Locks (0 – 4)
            </h4>
            <div className="grid grid-cols-5 gap-3">
              {forks.map((isFree, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border text-center font-mono text-xs ${
                    isFree
                      ? 'bg-slate-950 border-slate-800 text-emerald-400'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-400 font-bold'
                  }`}
                >
                  Fork #{idx}: {isFree ? 'FREE' : 'LOCKED'}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Synchronization;