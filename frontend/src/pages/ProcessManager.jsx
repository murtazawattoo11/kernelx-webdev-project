import React, { useState } from 'react';
import {
  Activity,
  Plus,
  Play,
  Pause,
  Square,
  Cpu,
  Layers,
  GitBranch,
  Terminal,
  Zap,
} from 'lucide-react';

const STATE_STYLES = {
  NEW: 'bg-slate-800/70 text-slate-300 border-slate-600/50',
  READY: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  RUNNING:
    'bg-emerald-500/15 text-emerald-300 border-emerald-500/50 shadow-[0_0_16px_rgba(16,185,129,0.2)]',
  WAITING: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  TERMINATED: 'bg-rose-500/10 text-rose-400 border-rose-500/30 opacity-65',
};

const STATE_DOT = {
  NEW: 'bg-slate-400',
  READY: 'bg-cyan-400',
  RUNNING: 'bg-emerald-400 animate-pulse',
  WAITING: 'bg-amber-400',
  TERMINATED: 'bg-rose-400',
};

const ProcessManager = () => {
  const [processes, setProcesses] = useState([
    {
      pid: 1001,
      ppid: 1,
      name: 'systemd_init',
      state: 'RUNNING',
      priority: 1,
      memory: 128,
      pc: '0x004F1A20',
      registers: { AX: '0x12F0', BX: '0x0004', SP: '0x7FFF08' },
    },
    {
      pid: 1002,
      ppid: 1001,
      name: 'net_daemon',
      state: 'READY',
      priority: 2,
      memory: 256,
      pc: '0x008B3C10',
      registers: { AX: '0x00A1', BX: '0x3310', SP: '0x7FFE40' },
    },
    {
      pid: 1003,
      ppid: 1001,
      name: 'disk_io_worker',
      state: 'WAITING',
      priority: 3,
      memory: 512,
      pc: '0x00C21904',
      registers: { AX: '0x0000', BX: '0x99F1', SP: '0x7FFD12' },
    },
  ]);

  const [selectedPid, setSelectedPid] = useState(1001);
  const [procName, setProcName] = useState('');
  const [procMem, setProcMem] = useState(256);
  const [procPrio, setProcPrio] = useState(2);

  const createProcess = (e) => {
    e.preventDefault();
    const name = procName.trim() || `user_task_${processes.length + 1}`;
    const nextPid =
      processes.length > 0 ? Math.max(...processes.map((p) => p.pid)) + 1 : 1001;
    const randomHex = () =>
      '0x' +
      Math.floor(Math.random() * 0xffffff)
        .toString(16)
        .toUpperCase()
        .padStart(6, '0');

    const newProcess = {
      pid: nextPid,
      ppid: 1001,
      name,
      state: 'NEW',
      priority: Number(procPrio),
      memory: Number(procMem),
      pc: randomHex(),
      registers: {
        AX:
          '0x' +
          Math.floor(Math.random() * 0xffff)
            .toString(16)
            .toUpperCase()
            .padStart(4, '0'),
        BX:
          '0x' +
          Math.floor(Math.random() * 0xffff)
            .toString(16)
            .toUpperCase()
            .padStart(4, '0'),
        SP:
          '0x7FF' +
          Math.floor(Math.random() * 0xfff)
            .toString(16)
            .toUpperCase()
            .padStart(3, '0'),
      },
    };

    setProcesses([...processes, newProcess]);
    setSelectedPid(nextPid);
    setProcName('');
  };

  const changeState = (pid, newState) => {
    setProcesses((prev) =>
      prev.map((p) => {
        if (p.pid === pid) {
          return { ...p, state: newState };
        }
        // Only 1 process can be RUNNING on a single simulated core at a time
        if (newState === 'RUNNING' && p.state === 'RUNNING') {
          return { ...p, state: 'READY' };
        }
        return p;
      })
    );
  };

  const selectedProcess =
    processes.find((p) => p.pid === selectedPid) || processes[0];

  const counts = {
    NEW: processes.filter((p) => p.state === 'NEW').length,
    READY: processes.filter((p) => p.state === 'READY').length,
    RUNNING: processes.filter((p) => p.state === 'RUNNING').length,
    WAITING: processes.filter((p) => p.state === 'WAITING').length,
    TERMINATED: processes.filter((p) => p.state === 'TERMINATED').length,
  };

  const totalRam = processes
    .filter((p) => p.state !== 'TERMINATED')
    .reduce((sum, p) => sum + p.memory, 0);

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-60 h-60 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Activity className="w-5 h-5 text-white" />
            </div>
            Process Management & PCB Inspector
          </h2>
          <p className="text-sm text-slate-400 mt-1.5">
            Simulate process creation (fork), state transitions, context switching, and live Process Control Blocks
          </p>
        </div>

        <div className="relative flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-lg bg-slate-900/80 border border-slate-700/70 text-cyan-300">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            ACTIVE: {processes.filter((p) => p.state !== 'TERMINATED').length}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-lg bg-slate-900/80 border border-slate-700/70 text-indigo-300">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            RAM: {totalRam} MB
          </span>
        </div>
      </div>

      {/* 5-State Lifecycle Pipeline Bar */}
      <div className="glass-panel p-5 rounded-2xl">
        <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-3.5">
          5-State Process Lifecycle Pipeline
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          {Object.entries(counts).map(([state, count]) => (
            <div
              key={state}
              className={`p-3.5 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${STATE_STYLES[state]}`}
            >
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-wider">
                <span className={`w-1.5 h-1.5 rounded-full ${STATE_DOT[state]}`} />
                {state}
              </div>
              <div className="text-2xl font-bold mt-1.5 text-white">{count}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid: Fork + Table (Left) | PCB Inspector (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Fork Form */}
          <div className="glass-panel p-5 rounded-2xl">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <GitBranch size={15} className="text-cyan-400" /> Fork New Process (sys_fork)
            </h3>
            <form onSubmit={createProcess} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
                  Process Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. chrome_renderer"
                  value={procName}
                  onChange={(e) => setProcName(e.target.value)}
                  className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 transition"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
                  Memory (MB)
                </label>
                <input
                  type="number"
                  min="16"
                  max="4096"
                  value={procMem}
                  onChange={(e) => setProcMem(e.target.value)}
                  className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/60 transition"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
                  Priority (1-10)
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={procPrio}
                  onChange={(e) => setProcPrio(e.target.value)}
                  className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/60 transition"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold py-2 rounded-xl text-sm shadow-md shadow-cyan-500/20 transition cursor-pointer"
                >
                  <Plus size={16} /> Spawn Process
                </button>
              </div>
            </form>
          </div>

          {/* Process Table */}
          <div className="glass-panel p-5 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Kernel Process Table
              </h3>
              <span className="text-[11px] text-slate-500">Click row to inspect PCB</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800/80 text-[11px] text-slate-400 uppercase tracking-wider">
                    <th className="py-2.5 px-3">PID</th>
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">State</th>
                    <th className="py-2.5 px-3">RAM</th>
                    <th className="py-2.5 px-3 text-right">State Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {processes.map((proc) => {
                    const isSelected = selectedProcess?.pid === proc.pid;
                    return (
                      <tr
                        key={proc.pid}
                        onClick={() => setSelectedPid(proc.pid)}
                        className={`cursor-pointer transition-colors duration-150 ${
                          isSelected
                            ? 'bg-cyan-500/10'
                            : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3 px-3 font-mono font-bold text-cyan-400">
                          {proc.pid}
                        </td>
                        <td className="py-3 px-3 font-medium text-white">
                          {proc.name}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-bold rounded-md border ${STATE_STYLES[proc.state]}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${STATE_DOT[proc.state]}`} />
                            {proc.state}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-300">
                          {proc.memory} MB
                        </td>
                        <td
                          className="py-3 px-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            {proc.state !== 'TERMINATED' && (
                              <>
                                {proc.state === 'NEW' && (
                                  <button
                                    onClick={() => changeState(proc.pid, 'READY')}
                                    className="px-2.5 py-1 text-[11px] font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 rounded-lg transition cursor-pointer"
                                    title="Admit to Ready Queue"
                                  >
                                    Admit
                                  </button>
                                )}
                                {(proc.state === 'READY' || proc.state === 'WAITING') && (
                                  <button
                                    onClick={() => changeState(proc.pid, 'RUNNING')}
                                    className="p-1.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 rounded-lg transition cursor-pointer"
                                    title="Dispatch to CPU (Run)"
                                  >
                                    <Play size={13} />
                                  </button>
                                )}
                                {proc.state === 'RUNNING' && (
                                  <button
                                    onClick={() => changeState(proc.pid, 'WAITING')}
                                    className="p-1.5 bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 rounded-lg transition cursor-pointer"
                                    title="I/O Wait (Block)"
                                  >
                                    <Pause size={13} />
                                  </button>
                                )}
                                <button
                                  onClick={() => changeState(proc.pid, 'TERMINATED')}
                                  className="p-1.5 bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 rounded-lg transition cursor-pointer"
                                  title="Kill Process (SIGKILL)"
                                >
                                  <Square size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Live PCB Struct Viewer */}
        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between">
          {selectedProcess && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/70 pb-3.5">
                <div className="flex items-center gap-2">
                  <Terminal size={17} className="text-cyan-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    PCB Struct Inspector
                  </h3>
                </div>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  PID #{selectedProcess.pid}
                </span>
              </div>

              <div className="bg-slate-950/90 p-4 rounded-xl border border-slate-800/80 font-mono text-xs space-y-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">process_id (PID):</span>
                  <span className="text-white font-bold">{selectedProcess.pid}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">parent_pid (PPID):</span>
                  <span className="text-slate-300">{selectedProcess.ppid}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">image_name:</span>
                  <span className="text-cyan-400">{selectedProcess.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">current_state:</span>
                  <span className="text-emerald-400 font-bold">{selectedProcess.state}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">sched_priority:</span>
                  <span className="text-amber-400">{selectedProcess.priority}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">program_counter:</span>
                  <span className="text-indigo-400">{selectedProcess.pc}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">allocated_mem:</span>
                  <span className="text-white">{selectedProcess.memory} MB</span>
                </div>

                <div className="pt-3 border-t border-slate-800/80">
                  <p className="text-slate-500 mb-2 flex items-center gap-1.5">
                    <Cpu size={12} className="text-cyan-400" /> CPU Context Registers:
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-500 mb-0.5">EAX</div>
                      <div className="text-cyan-300 font-semibold">{selectedProcess.registers.AX}</div>
                    </div>
                    <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-500 mb-0.5">EBX</div>
                      <div className="text-cyan-300 font-semibold">{selectedProcess.registers.BX}</div>
                    </div>
                    <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                      <div className="text-[10px] text-slate-500 mb-0.5">ESP</div>
                      <div className="text-cyan-300 font-semibold">{selectedProcess.registers.SP}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 p-3.5 bg-cyan-500/5 border border-cyan-500/20 rounded-xl text-xs text-slate-400 flex items-start gap-2.5 leading-relaxed">
            <Layers size={16} className="text-cyan-400 shrink-0 mt-0.5" />
            <p>
              <strong className="text-slate-200">Context Switch Rule:</strong> Jab tum kisi READY process par Play dabao ge, toh pehle se RUNNING process automatically preempt ho kar READY queue mein chala jayega.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProcessManager;