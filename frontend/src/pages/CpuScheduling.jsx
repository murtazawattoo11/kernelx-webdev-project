import React, { useState, useEffect } from 'react';
import { Play, Plus, Trash2, RotateCcw, Cpu, Clock, BarChart2, Save, Check, History, RefreshCw } from 'lucide-react';
import { saveSimulationLog } from '../utils/logService';

const LOGS_API = 'http://localhost:5000/api/logs';

const COLORS = [
  'bg-cyan-500 text-slate-950',
  'bg-purple-500 text-white',
  'bg-emerald-500 text-slate-950',
  'bg-amber-500 text-slate-950',
  'bg-rose-500 text-white',
  'bg-indigo-500 text-white',
  'bg-teal-400 text-slate-950',
];

const CpuScheduling = () => {
  const [processes, setProcesses] = useState([
    { id: 'P1', arrival: 0, burst: 5, priority: 2 },
    { id: 'P2', arrival: 1, burst: 3, priority: 1 },
    { id: 'P3', arrival: 2, burst: 8, priority: 4 },
    { id: 'P4', arrival: 3, burst: 6, priority: 3 },
  ]);

  const [algorithm, setAlgorithm] = useState('FCFS');
  const [quantum, setQuantum] = useState(2);
  const [newProc, setNewProc] = useState({ arrival: 0, burst: 4, priority: 1 });
  const [results, setResults] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // MongoDB History State
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await fetch(LOGS_API);
      if (!res.ok) throw new Error('Failed to fetch history');
      const data = await res.json();
      setHistory(data.filter((log) => log.moduleName === 'CPU Scheduling'));
    } catch (err) {
      console.error('History fetch error:', err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDeleteHistory = async (id) => {
    try {
      const res = await fetch(`${LOGS_API}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setHistory((prev) => prev.filter((item) => item._id !== id));
      }
    } catch (err) {
      console.error('Delete history error:', err.message);
    }
  };

  const addProcess = (e) => {
    e.preventDefault();
    if (newProc.burst <= 0) return;
    const nextNum = processes.length + 1;
    setProcesses([
      ...processes,
      {
        id: `P${nextNum}`,
        arrival: Number(newProc.arrival),
        burst: Number(newProc.burst),
        priority: Number(newProc.priority),
      },
    ]);
    setNewProc({ arrival: 0, burst: 4, priority: 1 });
    setResults(null);
    setSaved(false);
  };

  const removeProcess = (index) => {
    const updated = processes
      .filter((_, i) => i !== index)
      .map((p, i) => ({ ...p, id: `P${i + 1}` }));
    setProcesses(updated);
    setResults(null);
    setSaved(false);
  };

  const resetDefaults = () => {
    setProcesses([
      { id: 'P1', arrival: 0, burst: 5, priority: 2 },
      { id: 'P2', arrival: 1, burst: 3, priority: 1 },
      { id: 'P3', arrival: 2, burst: 8, priority: 4 },
      { id: 'P4', arrival: 3, burst: 6, priority: 3 },
    ]);
    setResults(null);
    setSaved(false);
  };

  const runSimulation = () => {
    if (processes.length === 0) return;

    const procs = processes.map((p, idx) => ({
      ...p,
      remaining: p.burst,
      color: COLORS[idx % COLORS.length],
      completion: 0,
      turnaround: 0,
      waiting: 0,
      response: -1,
    }));

    let time = 0;
    let completed = 0;
    const n = procs.length;
    const gantt = [];

    if (algorithm === 'FCFS') {
      const sorted = [...procs].sort((a, b) => a.arrival - b.arrival);
      sorted.forEach((p) => {
        if (time < p.arrival) {
          gantt.push({ id: 'IDLE', start: time, end: p.arrival, color: 'bg-slate-800 text-slate-400' });
          time = p.arrival;
        }
        p.response = time - p.arrival;
        const start = time;
        time += p.burst;
        p.completion = time;
        p.turnaround = p.completion - p.arrival;
        p.waiting = p.turnaround - p.burst;
        gantt.push({ id: p.id, start, end: time, color: p.color });
      });
    } else if (algorithm === 'SJF') {
      const isDone = new Array(n).fill(false);
      while (completed < n) {
        let idx = -1;
        let minBurst = Infinity;
        for (let i = 0; i < n; i++) {
          if (!isDone[i] && procs[i].arrival <= time && procs[i].burst < minBurst) {
            minBurst = procs[i].burst;
            idx = i;
          }
        }
        if (idx === -1) {
          gantt.push({ id: 'IDLE', start: time, end: time + 1, color: 'bg-slate-800 text-slate-400' });
          time++;
        } else {
          const p = procs[idx];
          p.response = time - p.arrival;
          const start = time;
          time += p.burst;
          p.completion = time;
          p.turnaround = p.completion - p.arrival;
          p.waiting = p.turnaround - p.burst;
          isDone[idx] = true;
          completed++;
          gantt.push({ id: p.id, start, end: time, color: p.color });
        }
      }
    } else if (algorithm === 'SRTF') {
      while (completed < n) {
        let idx = -1;
        let minRem = Infinity;
        for (let i = 0; i < n; i++) {
          if (procs[i].arrival <= time && procs[i].remaining > 0 && procs[i].remaining < minRem) {
            minRem = procs[i].remaining;
            idx = i;
          }
        }
        if (idx === -1) {
          if (gantt.length > 0 && gantt[gantt.length - 1].id === 'IDLE') {
            gantt[gantt.length - 1].end++;
          } else {
            gantt.push({ id: 'IDLE', start: time, end: time + 1, color: 'bg-slate-800 text-slate-400' });
          }
          time++;
        } else {
          const p = procs[idx];
          if (p.response === -1) p.response = time - p.arrival;
          if (gantt.length > 0 && gantt[gantt.length - 1].id === p.id) {
            gantt[gantt.length - 1].end++;
          } else {
            gantt.push({ id: p.id, start: time, end: time + 1, color: p.color });
          }
          p.remaining--;
          time++;
          if (p.remaining === 0) {
            p.completion = time;
            p.turnaround = p.completion - p.arrival;
            p.waiting = p.turnaround - p.burst;
            completed++;
          }
        }
      }
    } else if (algorithm === 'PRIORITY') {
      const isDone = new Array(n).fill(false);
      while (completed < n) {
        let idx = -1;
        let highestPrio = Infinity; // Lower number = Higher priority
        for (let i = 0; i < n; i++) {
          if (!isDone[i] && procs[i].arrival <= time && procs[i].priority < highestPrio) {
            highestPrio = procs[i].priority;
            idx = i;
          }
        }
        if (idx === -1) {
          gantt.push({ id: 'IDLE', start: time, end: time + 1, color: 'bg-slate-800 text-slate-400' });
          time++;
        } else {
          const p = procs[idx];
          p.response = time - p.arrival;
          const start = time;
          time += p.burst;
          p.completion = time;
          p.turnaround = p.completion - p.arrival;
          p.waiting = p.turnaround - p.burst;
          isDone[idx] = true;
          completed++;
          gantt.push({ id: p.id, start, end: time, color: p.color });
        }
      }
    } else if (algorithm === 'RR') {
      const q = Math.max(1, Number(quantum));
      const sortedIndices = procs
        .map((_, idx) => idx)
        .sort((a, b) => procs[a].arrival - procs[b].arrival);
      const queue = [];
      const inQueue = new Array(n).fill(false);

      sortedIndices.forEach((idx) => {
        if (procs[idx].arrival <= time) {
          queue.push(idx);
          inQueue[idx] = true;
        }
      });

      while (completed < n) {
        if (queue.length === 0) {
          const nextArrival = Math.min(
            ...procs.filter((p) => p.remaining > 0).map((p) => p.arrival)
          );
          gantt.push({ id: 'IDLE', start: time, end: nextArrival, color: 'bg-slate-800 text-slate-400' });
          time = nextArrival;
          sortedIndices.forEach((idx) => {
            if (!inQueue[idx] && procs[idx].remaining > 0 && procs[idx].arrival <= time) {
              queue.push(idx);
              inQueue[idx] = true;
            }
          });
        }

        const idx = queue.shift();
        const p = procs[idx];
        if (p.response === -1) p.response = time - p.arrival;

        const execTime = Math.min(q, p.remaining);
        const start = time;
        time += execTime;
        p.remaining -= execTime;
        gantt.push({ id: p.id, start, end: time, color: p.color });

        sortedIndices.forEach((i) => {
          if (!inQueue[i] && procs[i].remaining > 0 && procs[i].arrival <= time) {
            queue.push(i);
            inQueue[i] = true;
          }
        });

        if (p.remaining === 0) {
          p.completion = time;
          p.turnaround = p.completion - p.arrival;
          p.waiting = p.turnaround - p.burst;
          completed++;
        } else {
          queue.push(idx);
        }
      }
    }

    const avgWT = (procs.reduce((acc, p) => acc + p.waiting, 0) / n).toFixed(2);
    const avgTAT = (procs.reduce((acc, p) => acc + p.turnaround, 0) / n).toFixed(2);
    const avgRT = (procs.reduce((acc, p) => acc + p.response, 0) / n).toFixed(2);
    const totalTime = gantt[gantt.length - 1]?.end || 1;
    const idleTime = gantt
      .filter((g) => g.id === 'IDLE')
      .reduce((acc, g) => acc + (g.end - g.start), 0);
    const cpuUtil = (((totalTime - idleTime) / totalTime) * 100).toFixed(1);

    setResults({
      table: procs,
      gantt,
      avgWT,
      avgTAT,
      avgRT,
      cpuUtil,
      totalTime,
    });
    setSaved(false);
  };

  const handleSaveBenchmark = async () => {
    if (!results || saving || saved) return;
    setSaving(true);
    const ok = await saveSimulationLog({
      moduleName: 'CPU Scheduling',
      algorithm: algorithm === 'RR' ? `RR (Q=${quantum})` : algorithm,
      summary: `${processes.length} processes | Avg WT: ${results.avgWT}ms | Avg TAT: ${results.avgTAT}ms | CPU: ${results.cpuUtil}%`,
      metrics: {
        processes: processes.length,
        avgWT: results.avgWT,
        avgTAT: results.avgTAT,
        avgRT: results.avgRT,
        cpuUtil: results.cpuUtil,
        totalTime: results.totalTime,
      },
    });
    setSaving(false);
    if (ok) {
      setSaved(true);
      await fetchHistory();
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Cpu className="text-cyan-400" /> CPU Scheduling Engine
          </h2>
          <p className="text-sm text-slate-400">
            Configure process bursts, select a kernel scheduler, and visualize execution via Gantt Chart
          </p>
        </div>

        <div className="flex items-center gap-3">
          {results && (
            <button
              onClick={handleSaveBenchmark}
              disabled={saving || saved}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition cursor-pointer ${
                saved
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border-cyan-500/30'
              }`}
            >
              {saved ? <Check size={16} /> : <Save size={16} />}
              {saving ? 'Saving...' : saved ? 'Saved to Logs' : 'Save Benchmark'}
            </button>
          )}
          <button
            onClick={resetDefaults}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm border border-slate-700 transition cursor-pointer"
          >
            <RotateCcw size={16} /> Reset
          </button>
          <button
            onClick={runSimulation}
            className="flex items-center gap-2 px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-lg text-sm shadow-lg shadow-cyan-500/20 transition cursor-pointer"
          >
            <Play size={16} fill="currentColor" /> Run Scheduler
          </button>
        </div>
      </div>

      {/* Algorithm Selector & Add Process Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scheduler Settings */}
        <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">1. Scheduler Policy</h3>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Scheduling Algorithm</label>
            <select
              value={algorithm}
              onChange={(e) => {
                setAlgorithm(e.target.value);
                setResults(null);
                setSaved(false);
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="FCFS">First-Come, First-Served (FCFS)</option>
              <option value="SJF">Shortest Job First (SJF - Non-Preemptive)</option>
              <option value="SRTF">Shortest Remaining Time First (SRTF - Preemptive)</option>
              <option value="PRIORITY">Priority Scheduling (Lower # = Higher Prio)</option>
              <option value="RR">Round Robin (RR)</option>
            </select>
          </div>

          {algorithm === 'RR' && (
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Time Quantum (ms)</label>
              <input
                type="number"
                min="1"
                value={quantum}
                onChange={(e) => setQuantum(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          )}

          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 text-xs text-slate-400 leading-relaxed">
            {algorithm === 'FCFS' && 'Executes processes strictly in the order of their Arrival Time. Simple but suffers from Convoy Effect.'}
            {algorithm === 'SJF' && 'Selects the ready process with the smallest CPU Burst Time. Optimal for minimizing average waiting time.'}
            {algorithm === 'SRTF' && 'Preemptive version of SJF. Interrupts running process if a newly arrived process has shorter remaining burst.'}
            {algorithm === 'PRIORITY' && 'Allocates CPU to the process with highest priority (1 is highest priority).'}
            {algorithm === 'RR' && 'Preemptive time-sharing scheduler. Each process gets a fixed Time Quantum in cyclic order.'}
          </div>
        </div>

        {/* Add Process + Queue Table */}
        <div className="lg:col-span-2 bg-[#0f172a] p-5 rounded-xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">2. Ready Queue Processes</h3>

          <form onSubmit={addProcess} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Arrival Time</label>
              <input
                type="number"
                min="0"
                value={newProc.arrival}
                onChange={(e) => setNewProc({ ...newProc, arrival: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Burst Time (ms)</label>
              <input
                type="number"
                min="1"
                value={newProc.burst}
                onChange={(e) => setNewProc({ ...newProc, burst: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Priority (1=High)</label>
              <input
                type="number"
                min="1"
                value={newProc.priority}
                onChange={(e) => setNewProc({ ...newProc, priority: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-cyan-500/30 py-2 rounded-lg text-sm font-medium transition cursor-pointer"
              >
                <Plus size={16} /> Add Process
              </button>
            </div>
          </form>

          {/* Process Input Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                  <th className="py-2 px-3">PID</th>
                  <th className="py-2 px-3">Arrival Time</th>
                  <th className="py-2 px-3">Burst Time</th>
                  <th className="py-2 px-3">Priority</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {processes.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-slate-900/50">
                    <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">{p.id}</td>
                    <td className="py-2.5 px-3">{p.arrival} ms</td>
                    <td className="py-2.5 px-3">{p.burst} ms</td>
                    <td className="py-2.5 px-3">{p.priority}</td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => removeProcess(idx)}
                        className="text-slate-500 hover:text-rose-400 transition cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Simulation Output Section */}
      {results && (
        <div className="space-y-6 animate-fadeIn">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0f172a] p-4 rounded-xl border border-cyan-500/30">
              <p className="text-xs text-slate-400 flex items-center gap-1.5"><Clock size={14} className="text-cyan-400" /> Avg Waiting Time</p>
              <h4 className="text-2xl font-bold text-white mt-1">{results.avgWT} <span className="text-xs font-normal text-slate-400">ms</span></h4>
            </div>
            <div className="bg-[#0f172a] p-4 rounded-xl border border-purple-500/30">
              <p className="text-xs text-slate-400 flex items-center gap-1.5"><BarChart2 size={14} className="text-purple-400" /> Avg Turnaround Time</p>
              <h4 className="text-2xl font-bold text-white mt-1">{results.avgTAT} <span className="text-xs font-normal text-slate-400">ms</span></h4>
            </div>
            <div className="bg-[#0f172a] p-4 rounded-xl border border-emerald-500/30">
              <p className="text-xs text-slate-400">Avg Response Time</p>
              <h4 className="text-2xl font-bold text-white mt-1">{results.avgRT} <span className="text-xs font-normal text-slate-400">ms</span></h4>
            </div>
            <div className="bg-[#0f172a] p-4 rounded-xl border border-amber-500/30">
              <p className="text-xs text-slate-400">CPU Utilization</p>
              <h4 className="text-2xl font-bold text-white mt-1">{results.cpuUtil}%</h4>
            </div>
          </div>

          {/* Interactive Gantt Chart */}
          <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">CPU Execution Gantt Chart</h3>
              <span className="text-xs font-mono text-slate-400">Total Execution: {results.totalTime} ms</span>
            </div>

            <div className="w-full overflow-x-auto pb-2">
              <div className="flex min-w-full h-14 rounded-lg overflow-hidden border border-slate-700">
                {results.gantt.map((block, index) => {
                  const duration = block.end - block.start;
                  const widthPercent = (duration / results.totalTime) * 100;
                  return (
                    <div
                      key={index}
                      style={{ width: `${Math.max(widthPercent, 6)}%` }}
                      className={`${block.color} flex flex-col items-center justify-center border-r border-slate-950/40 px-2 transition-all hover:opacity-90`}
                      title={`${block.id}: ${block.start}ms → ${block.end}ms`}
                    >
                      <span className="font-bold text-xs">{block.id}</span>
                      <span className="text-[10px] opacity-80">{duration}ms</span>
                    </div>
                  );
                })}
              </div>

              {/* Timeline markers */}
              <div className="flex min-w-full mt-1.5 text-[11px] font-mono text-slate-400">
                {results.gantt.map((block, index) => {
                  const duration = block.end - block.start;
                  const widthPercent = (duration / results.totalTime) * 100;
                  return (
                    <div
                      key={index}
                      style={{ width: `${Math.max(widthPercent, 6)}%` }}
                      className="flex justify-between pr-1"
                    >
                      <span>{block.start}</span>
                      {index === results.gantt.length - 1 && <span>{block.end}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Detailed PCB Metrics Table */}
          <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Process Execution Metrics (PCB Table)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                    <th className="py-2 px-3">PID</th>
                    <th className="py-2 px-3">Arrival</th>
                    <th className="py-2 px-3">Burst</th>
                    <th className="py-2 px-3">Completion (CT)</th>
                    <th className="py-2 px-3">Turnaround (TAT)</th>
                    <th className="py-2 px-3">Waiting (WT)</th>
                    <th className="py-2 px-3">Response (RT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
                  {results.table.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-900/50">
                      <td className="py-2.5 px-3 font-bold text-cyan-400">{p.id}</td>
                      <td className="py-2.5 px-3">{p.arrival}</td>
                      <td className="py-2.5 px-3">{p.burst}</td>
                      <td className="py-2.5 px-3 text-white">{p.completion}</td>
                      <td className="py-2.5 px-3 text-purple-400">{p.turnaround}</td>
                      <td className="py-2.5 px-3 text-amber-400">{p.waiting}</td>
                      <td className="py-2.5 px-3 text-emerald-400">{p.response}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Saved Simulation History (MongoDB Atlas) */}
      <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
            <History size={16} className="text-cyan-400" /> Saved Simulation History (MongoDB Atlas)
          </h3>
          <button
            onClick={fetchHistory}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
          >
            <RefreshCw size={12} className={loadingHistory ? 'animate-spin' : ''} /> Sync
          </button>
        </div>

        {loadingHistory ? (
          <p className="text-xs text-slate-400 font-mono py-4 text-center">Loading history from database...</p>
        ) : history.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No CPU benchmarks saved yet. Run a scheduler and click &quot;Save Benchmark&quot; to persist it to MongoDB!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                  <th className="py-2 px-3">Algorithm</th>
                  <th className="py-2 px-3">Summary</th>
                  <th className="py-2 px-3">Saved At</th>
                  <th className="py-2 px-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {history.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-900/50">
                    <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">{item.algorithm}</td>
                    <td className="py-2.5 px-3 text-slate-300">{item.summary}</td>
                    <td className="py-2.5 px-3 text-slate-500 font-mono">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleDeleteHistory(item._id)}
                        className="text-slate-500 hover:text-rose-400 transition cursor-pointer"
                        title="Delete from MongoDB"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CpuScheduling;