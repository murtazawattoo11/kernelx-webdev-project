import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Play,
  RotateCcw,
  AlertTriangle,
  Plus,
  Trash2,
  Save,
  Check,
  Send,
  Layers,
} from 'lucide-react';
import { saveSimulationLog } from '../utils/logService';

const DeadlockLab = () => {
  const [available, setAvailable] = useState([3, 3, 2]);
  const [processes, setProcesses] = useState([
    { id: 'P0', alloc: [0, 1, 0], max: [7, 5, 3] },
    { id: 'P1', alloc: [2, 0, 0], max: [3, 2, 2] },
    { id: 'P2', alloc: [3, 0, 2], max: [9, 0, 2] },
    { id: 'P3', alloc: [2, 1, 1], max: [2, 2, 2] },
    { id: 'P4', alloc: [0, 0, 2], max: [4, 3, 3] },
  ]);

  const [analysis, setAnalysis] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Resource Request Simulator state
  const [reqPid, setReqPid] = useState('P1');
  const [reqVec, setReqVec] = useState([1, 0, 2]);
  const [reqResult, setReqResult] = useState(null);

  const resetResults = () => {
    setAnalysis(null);
    setReqResult(null);
    setSaved(false);
  };

  const updateMatrix = (pIdx, type, rIdx, value) => {
    const num = Math.max(0, Number(value) || 0);
    setProcesses((prev) =>
      prev.map((p, idx) => {
        if (idx !== pIdx) return p;
        const updatedArr = [...p[type]];
        updatedArr[rIdx] = num;
        return { ...p, [type]: updatedArr };
      })
    );
    resetResults();
  };

  const updateAvailable = (rIdx, value) => {
    const num = Math.max(0, Number(value) || 0);
    const updated = [...available];
    updated[rIdx] = num;
    setAvailable(updated);
    resetResults();
  };

  const addProcess = () => {
    const nextNum = processes.length;
    setProcesses([
      ...processes,
      { id: `P${nextNum}`, alloc: [0, 0, 0], max: [2, 2, 2] },
    ]);
    resetResults();
  };

  const removeProcess = (idx) => {
    if (processes.length <= 1) return;
    const updated = processes
      .filter((_, i) => i !== idx)
      .map((p, i) => ({ ...p, id: `P${i}` }));
    setProcesses(updated);
    if (!updated.some((p) => p.id === reqPid)) {
      setReqPid(updated[0].id);
    }
    resetResults();
  };

  const loadSafePreset = () => {
    setAvailable([3, 3, 2]);
    setProcesses([
      { id: 'P0', alloc: [0, 1, 0], max: [7, 5, 3] },
      { id: 'P1', alloc: [2, 0, 0], max: [3, 2, 2] },
      { id: 'P2', alloc: [3, 0, 2], max: [9, 0, 2] },
      { id: 'P3', alloc: [2, 1, 1], max: [2, 2, 2] },
      { id: 'P4', alloc: [0, 0, 2], max: [4, 3, 3] },
    ]);
    setReqPid('P1');
    setReqVec([1, 0, 2]);
    resetResults();
  };

  const loadDeadlockPreset = () => {
    setAvailable([0, 0, 0]);
    setProcesses([
      { id: 'P0', alloc: [0, 1, 0], max: [7, 5, 3] },
      { id: 'P1', alloc: [2, 0, 0], max: [3, 2, 2] },
      { id: 'P2', alloc: [3, 0, 2], max: [9, 0, 2] },
      { id: 'P3', alloc: [2, 1, 1], max: [4, 2, 2] },
      { id: 'P4', alloc: [0, 0, 2], max: [5, 3, 3] },
    ]);
    resetResults();
  };

  // Pure helper so both main check and resource request can reuse it
  const evaluateSafety = (procList, availVec) => {
    const n = procList.length;
    const m = 3;
    const need = procList.map((p) =>
      p.max.map((maxVal, j) => Math.max(0, maxVal - p.alloc[j]))
    );

    let work = [...availVec];
    const finish = new Array(n).fill(false);
    const safeSequence = [];
    const executionSteps = [];

    let progress = true;
    while (safeSequence.length < n && progress) {
      progress = false;
      for (let i = 0; i < n; i++) {
        if (!finish[i]) {
          const canAllocate = need[i].every((req, j) => req <= work[j]);
          if (canAllocate) {
            const beforeWork = [...work];
            for (let j = 0; j < m; j++) {
              work[j] += procList[i].alloc[j];
            }
            finish[i] = true;
            safeSequence.push(procList[i].id);
            executionSteps.push({
              pid: procList[i].id,
              need: [...need[i]],
              beforeWork,
              afterWork: [...work],
            });
            progress = true;
          }
        }
      }
    }

    const isSafe = safeSequence.length === n;
    const deadlockedProcesses = procList
      .filter((_, idx) => !finish[idx])
      .map((p) => p.id);

    return {
      isSafe,
      safeSequence,
      deadlockedProcesses,
      executionSteps,
      need,
    };
  };

  const runBankersAlgorithm = () => {
    const result = evaluateSafety(processes, available);
    setAnalysis(result);
    setReqResult(null);
    setSaved(false);
  };

  const testResourceRequest = (e) => {
    e.preventDefault();
    const pIdx = processes.findIndex((p) => p.id === reqPid);
    if (pIdx === -1) return;

    const proc = processes[pIdx];
    const need = proc.max.map((m, j) => Math.max(0, m - proc.alloc[j]));

    // Rule 1: Request <= Need
    if (!reqVec.every((r, j) => r <= need[j])) {
      setReqResult({
        granted: false,
        msg: `Denied: ${reqPid} requested [${reqVec.join(', ')}], which exceeds its remaining Need [${need.join(', ')}].`,
      });
      return;
    }

    // Rule 2: Request <= Available
    if (!reqVec.every((r, j) => r <= available[j])) {
      setReqResult({
        granted: false,
        msg: `Wait: ${reqPid} must wait — requested [${reqVec.join(', ')}], but only [${available.join(', ')}] available.`,
      });
      return;
    }

    // Rule 3: Pretend to allocate & run safety check
    const tempAvail = available.map((a, j) => a - reqVec[j]);
    const tempProcs = processes.map((p, idx) =>
      idx === pIdx
        ? { ...p, alloc: p.alloc.map((a, j) => a + reqVec[j]) }
        : p
    );

    const sim = evaluateSafety(tempProcs, tempAvail);
    if (sim.isSafe) {
      setAvailable(tempAvail);
      setProcesses(tempProcs);
      setAnalysis(sim);
      setSaved(false);
      setReqResult({
        granted: true,
        msg: `Granted! Allocated [${reqVec.join(', ')}] to ${reqPid}. New Safe Sequence: ${sim.safeSequence.join(' → ')}`,
      });
    } else {
      setReqResult({
        granted: false,
        msg: `Denied (Unsafe State): Granting [${reqVec.join(', ')}] to ${reqPid} would deadlock [${sim.deadlockedProcesses.join(', ')}].`,
      });
    }
  };

  const handleSaveBenchmark = async () => {
    if (!analysis || saving || saved) return;
    setSaving(true);
    const summary = analysis.isSafe
      ? `SAFE STATE | Sequence: ${analysis.safeSequence.join(' → ')}`
      : `DEADLOCK DETECTED | Blocked: ${analysis.deadlockedProcesses.join(', ')}`;

    const ok = await saveSimulationLog({
      moduleName: 'Deadlock Lab',
      algorithm: "Banker's Algorithm",
      summary,
      metrics: {
        processes: processes.length,
        available: available.join(','),
        isSafe: analysis.isSafe,
        safeSequence: analysis.safeSequence,
        deadlockedProcesses: analysis.deadlockedProcesses,
      },
    });
    setSaving(false);
    if (ok) setSaved(true);
  };

  // Compute live Total & Allocated resource summary
  const allocatedSum = [0, 1, 2].map((rIdx) =>
    processes.reduce((sum, p) => sum + p.alloc[rIdx], 0)
  );
  const totalInstances = [0, 1, 2].map((rIdx) => allocatedSum[rIdx] + available[rIdx]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-60 h-60 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            Deadlock Lab & Banker's Algorithm
          </h2>
          <p className="text-sm text-slate-400 mt-1.5">
            Verify safe execution sequences, simulate resource requests, and prevent circular-wait deadlocks
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5">
          {analysis && (
            <button
              onClick={handleSaveBenchmark}
              disabled={saving || saved}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition cursor-pointer ${
                saved
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                  : 'bg-slate-800/80 hover:bg-slate-700 text-cyan-400 border-cyan-500/30'
              }`}
            >
              {saved ? <Check size={16} /> : <Save size={16} />}
              {saving ? 'Saving...' : saved ? 'Saved to Logs' : 'Save Benchmark'}
            </button>
          )}
          <button
            onClick={loadSafePreset}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-xl text-xs border border-slate-700 transition cursor-pointer"
          >
            <RotateCcw size={14} /> Safe Preset
          </button>
          <button
            onClick={loadDeadlockPreset}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 rounded-xl text-xs border border-rose-500/30 transition cursor-pointer"
          >
            <AlertTriangle size={14} /> Simulate Deadlock
          </button>
          <button
            onClick={runBankersAlgorithm}
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white font-semibold rounded-xl text-sm shadow-lg shadow-cyan-500/20 transition cursor-pointer"
          >
            <Play size={16} fill="currentColor" /> Check Safety State
          </button>
        </div>
      </div>

      {/* System Resource Vector + Live Totals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-panel p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Available Resources (Work Vector)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Unallocated instances of A, B, and C
            </p>
          </div>
          <div className="flex items-center gap-3">
            {['A', 'B', 'C'].map((res, idx) => (
              <div
                key={res}
                className="flex items-center gap-2 bg-slate-950/80 px-3 py-2 rounded-xl border border-slate-800"
              >
                <span className="text-xs font-bold text-cyan-400">{res}:</span>
                <input
                  type="number"
                  min="0"
                  value={available[idx]}
                  onChange={(e) => updateAvailable(idx, e.target.value)}
                  className="w-12 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 glass-panel p-5 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Layers className="text-indigo-400 w-5 h-5" />
            <div>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                System Summary
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Total = Allocated + Available
              </p>
            </div>
          </div>
          <div className="text-right font-mono text-xs space-y-1">
            <div className="text-slate-400">
              Alloc: <span className="text-cyan-300">[{allocatedSum.join(', ')}]</span>
            </div>
            <div className="text-slate-400">
              Total: <span className="text-emerald-400 font-bold">[{totalInstances.join(', ')}]</span>
            </div>
          </div>
        </div>
      </div>

      {/* Allocation, Max, and Calculated Need Matrix Table */}
      <div className="glass-panel p-5 rounded-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
            Resource Matrices (Allocation | Max | Need)
          </h3>
          <button
            onClick={addProcess}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-cyan-400 rounded-xl text-xs border border-cyan-500/30 transition cursor-pointer"
          >
            <Plus size={14} /> Add Process
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 px-3 text-left">Process</th>
                <th className="py-2.5 px-3 border-l border-slate-800/70 text-cyan-400">
                  Allocation (A B C)
                </th>
                <th className="py-2.5 px-3 border-l border-slate-800/70 text-purple-400">
                  Max Claim (A B C)
                </th>
                <th className="py-2.5 px-3 border-l border-slate-800/70 text-amber-400">
                  Need (Max - Alloc)
                </th>
                <th className="py-2.5 px-3 border-l border-slate-800/70 text-slate-300">
                  Status
                </th>
                <th className="py-2.5 px-3 border-l border-slate-800/70 text-right">
                  Remove
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {processes.map((proc, pIdx) => {
                const needRow = proc.max.map((m, j) => Math.max(0, m - proc.alloc[j]));
                const safeIdx = analysis?.safeSequence.indexOf(proc.id) ?? -1;
                const isBlocked = analysis?.deadlockedProcesses.includes(proc.id);

                return (
                  <tr
                    key={proc.id}
                    className={`transition ${
                      isBlocked
                        ? 'bg-rose-500/5'
                        : safeIdx !== -1
                        ? 'bg-emerald-500/5'
                        : 'hover:bg-slate-900/40'
                    }`}
                  >
                    <td className="py-3 px-3 text-left font-mono font-bold text-white">
                      {proc.id}
                    </td>

                    <td className="py-3 px-3 border-l border-slate-800/70">
                      <div className="flex justify-center gap-1.5">
                        {proc.alloc.map((val, rIdx) => (
                          <input
                            key={rIdx}
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) => updateMatrix(pIdx, 'alloc', rIdx, e.target.value)}
                            className="w-12 bg-slate-950 border border-slate-700/80 rounded-lg py-1 text-center font-mono text-xs text-cyan-300 focus:outline-none focus:border-cyan-500"
                          />
                        ))}
                      </div>
                    </td>

                    <td className="py-3 px-3 border-l border-slate-800/70">
                      <div className="flex justify-center gap-1.5">
                        {proc.max.map((val, rIdx) => (
                          <input
                            key={rIdx}
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) => updateMatrix(pIdx, 'max', rIdx, e.target.value)}
                            className="w-12 bg-slate-950 border border-slate-700/80 rounded-lg py-1 text-center font-mono text-xs text-purple-300 focus:outline-none focus:border-purple-500"
                          />
                        ))}
                      </div>
                    </td>

                    <td className="py-3 px-3 border-l border-slate-800/70 font-mono text-xs text-amber-300">
                      [ {needRow.join(' , ')} ]
                    </td>

                    <td className="py-3 px-3 border-l border-slate-800/70">
                      {safeIdx !== -1 ? (
                        <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          SAFE #{safeIdx + 1}
                        </span>
                      ) : isBlocked ? (
                        <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                          BLOCKED
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-500">
                          Pending
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 border-l border-slate-800/70 text-right">
                      <button
                        onClick={() => removeProcess(pIdx)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Resource Request Simulator */}
      <form
        onSubmit={testResourceRequest}
        className="glass-panel p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
            <Send size={14} className="text-cyan-400" /> Resource Request Simulator
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Test whether a dynamic request can be safely granted without causing deadlock
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={reqPid}
            onChange={(e) => setReqPid(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
          >
            {processes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id}
              </option>
            ))}
          </select>

          {['A', 'B', 'C'].map((res, rIdx) => (
            <div
              key={res}
              className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-800"
            >
              <span className="text-[11px] font-bold text-amber-400">{res}:</span>
              <input
                type="number"
                min="0"
                value={reqVec[rIdx]}
                onChange={(e) => {
                  const updated = [...reqVec];
                  updated[rIdx] = Math.max(0, Number(e.target.value) || 0);
                  setReqVec(updated);
                }}
                className="w-10 bg-slate-900 border border-slate-700 rounded text-center text-xs font-mono text-white py-0.5"
              />
            </div>
          ))}

          <button
            type="submit"
            className="px-4 py-2 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Request Resources
          </button>
        </div>

        {reqResult && (
          <div
            className={`w-full px-4 py-2.5 rounded-xl text-xs font-mono border ${
              reqResult.granted
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
            }`}
          >
            {reqResult.msg}
          </div>
        )}
      </form>

      {/* Banker's Algorithm Output Banner & Trace */}
      {analysis && (
        <div className="space-y-4">
          {analysis.isSafe ? (
            <div className="bg-emerald-500/10 border border-emerald-500/40 p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-lg">
                <ShieldCheck size={24} /> SYSTEM IS IN A SAFE STATE (No Deadlock)
              </div>
              <p className="text-xs text-slate-300">
                All processes can finish execution safely using the sequence:
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-sm">
                {analysis.safeSequence.map((pid, idx) => (
                  <React.Fragment key={pid}>
                    <span className="px-3.5 py-1.5 bg-emerald-500 text-slate-950 font-bold rounded-xl shadow-md shadow-emerald-500/20">
                      {pid}
                    </span>
                    {idx < analysis.safeSequence.length - 1 && (
                      <span className="text-emerald-400 font-bold">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-rose-500/10 border border-rose-500/40 p-5 rounded-2xl space-y-2">
              <div className="flex items-center gap-2.5 text-rose-400 font-bold text-lg">
                <ShieldAlert size={24} /> UNSAFE STATE DETECTED — POTENTIAL DEADLOCK!
              </div>
              <p className="text-xs text-slate-300">
                Available resources are insufficient for:{' '}
                <span className="font-mono font-bold text-rose-300">
                  {analysis.deadlockedProcesses.join(', ')}
                </span>
              </p>
            </div>
          )}

          {/* Step-by-Step Work Trace */}
          {analysis.executionSteps.length > 0 && (
            <div className="glass-panel p-5 rounded-2xl">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Step-by-Step Resource Release Trace
              </h4>
              <div className="space-y-2 font-mono text-xs">
                {analysis.executionSteps.map((step, i) => (
                  <div
                    key={i}
                    className="p-3 bg-slate-950/90 rounded-xl border border-slate-800/80 flex flex-wrap justify-between gap-2"
                  >
                    <span className="text-cyan-400 font-bold">
                      Step {i + 1}: Execute {step.pid}
                    </span>
                    <span className="text-slate-400">
                      Need [{step.need.join(', ')}] ≤ Work [{step.beforeWork.join(', ')}]
                    </span>
                    <span className="text-emerald-400">
                      New Work = [{step.afterWork.join(', ')}]
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DeadlockLab;