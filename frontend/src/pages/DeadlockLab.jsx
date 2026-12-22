import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, Play, RotateCcw, AlertTriangle, Plus, Trash2, Save, Check } from 'lucide-react';
import { saveSimulationLog } from '../utils/logService';

const DeadlockLab = () => {
  // Standard Textbook Safe-State Example (5 Processes, 3 Resource Types: A, B, C)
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
    setAnalysis(null);
    setSaved(false);
  };

  const updateAvailable = (rIdx, value) => {
    const num = Math.max(0, Number(value) || 0);
    const updated = [...available];
    updated[rIdx] = num;
    setAvailable(updated);
    setAnalysis(null);
    setSaved(false);
  };

  const addProcess = () => {
    const nextNum = processes.length;
    setProcesses([
      ...processes,
      { id: `P${nextNum}`, alloc: [0, 0, 0], max: [2, 2, 2] },
    ]);
    setAnalysis(null);
    setSaved(false);
  };

  const removeProcess = (idx) => {
    if (processes.length <= 1) return;
    const updated = processes
      .filter((_, i) => i !== idx)
      .map((p, i) => ({ ...p, id: `P${i}` }));
    setProcesses(updated);
    setAnalysis(null);
    setSaved(false);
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
    setAnalysis(null);
    setSaved(false);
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
    setAnalysis(null);
    setSaved(false);
  };

  const runBankersAlgorithm = () => {
    const n = processes.length;
    const m = 3; // A, B, C
    const need = processes.map((p) =>
      p.max.map((maxVal, j) => Math.max(0, maxVal - p.alloc[j]))
    );

    let work = [...available];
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
              work[j] += processes[i].alloc[j];
            }
            finish[i] = true;
            safeSequence.push(processes[i].id);
            executionSteps.push({
              pid: processes[i].id,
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
    const deadlockedProcesses = processes
      .filter((_, idx) => !finish[idx])
      .map((p) => p.id);

    setAnalysis({
      isSafe,
      safeSequence,
      deadlockedProcesses,
      executionSteps,
      need,
    });
    setSaved(false);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="text-rose-400" /> Deadlock Lab & Banker's Algorithm
          </h2>
          <p className="text-sm text-slate-400">
            Analyze resource allocation matrices to verify system safety and prevent circular-wait deadlocks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {analysis && (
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
            onClick={loadSafePreset}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs border border-slate-700 transition cursor-pointer"
          >
            <RotateCcw size={14} /> Safe Preset
          </button>
          <button
            onClick={loadDeadlockPreset}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 rounded-lg text-xs border border-rose-500/30 transition cursor-pointer"
          >
            <AlertTriangle size={14} /> Simulate Deadlock
          </button>
          <button
            onClick={runBankersAlgorithm}
            className="flex items-center gap-2 px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-lg text-sm shadow-lg shadow-cyan-500/20 transition cursor-pointer"
          >
            <Play size={16} fill="currentColor" /> Check Safety State
          </button>
        </div>
      </div>

      {/* Available Resources Vector */}
      <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
            Available System Resources (Work Vector)
          </h3>
          <p className="text-xs text-slate-400">Currently unallocated instances of Resource A, B, and C</p>
        </div>

        <div className="flex items-center gap-4">
          {['A', 'B', 'C'].map((res, idx) => (
            <div key={res} className="flex items-center gap-2 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800">
              <span className="text-xs font-bold text-cyan-400">Res {res}:</span>
              <input
                type="number"
                min="0"
                value={available[idx]}
                onChange={(e) => updateAvailable(idx, e.target.value)}
                className="w-14 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-center text-sm font-mono text-white"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Allocation, Max, and Calculated Need Matrix Table */}
      <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
            Resource Matrices (Allocation | Max | Need)
          </h3>
          <button
            onClick={addProcess}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-lg text-xs border border-cyan-500/30 transition cursor-pointer"
          >
            <Plus size={14} /> Add Process
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                <th className="py-2.5 px-3 text-left">Process</th>
                <th className="py-2.5 px-3 border-l border-slate-800 text-cyan-400">Allocation (A B C)</th>
                <th className="py-2.5 px-3 border-l border-slate-800 text-purple-400">Max Claim (A B C)</th>
                <th className="py-2.5 px-3 border-l border-slate-800 text-amber-400">Remaining Need (Max - Alloc)</th>
                <th className="py-2.5 px-3 border-l border-slate-800 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {processes.map((proc, pIdx) => {
                const needRow = proc.max.map((m, j) => Math.max(0, m - proc.alloc[j]));
                return (
                  <tr key={proc.id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-3 text-left font-mono font-bold text-white">{proc.id}</td>

                    {/* Allocation Inputs */}
                    <td className="py-3 px-3 border-l border-slate-800">
                      <div className="flex justify-center gap-1.5">
                        {proc.alloc.map((val, rIdx) => (
                          <input
                            key={rIdx}
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) => updateMatrix(pIdx, 'alloc', rIdx, e.target.value)}
                            className="w-12 bg-slate-900 border border-slate-700 rounded py-1 text-center font-mono text-xs text-cyan-300"
                          />
                        ))}
                      </div>
                    </td>

                    {/* Max Inputs */}
                    <td className="py-3 px-3 border-l border-slate-800">
                      <div className="flex justify-center gap-1.5">
                        {proc.max.map((val, rIdx) => (
                          <input
                            key={rIdx}
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) => updateMatrix(pIdx, 'max', rIdx, e.target.value)}
                            className="w-12 bg-slate-900 border border-slate-700 rounded py-1 text-center font-mono text-xs text-purple-300"
                          />
                        ))}
                      </div>
                    </td>

                    {/* Auto-Calculated Need */}
                    <td className="py-3 px-3 border-l border-slate-800 font-mono text-xs text-amber-300">
                      [ {needRow.join(' , ')} ]
                    </td>

                    <td className="py-3 px-3 border-l border-slate-800 text-right">
                      <button
                        onClick={() => removeProcess(pIdx)}
                        className="text-slate-500 hover:text-rose-400 transition cursor-pointer"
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

      {/* Banker's Algorithm Output Banner & Trace */}
      {analysis && (
        <div className="space-y-4">
          {analysis.isSafe ? (
            <div className="bg-emerald-500/10 border border-emerald-500/40 p-5 rounded-xl space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-lg">
                <ShieldCheck size={24} /> SYSTEM IS IN A SAFE STATE (No Deadlock)
              </div>
              <p className="text-xs text-slate-300">
                All processes can finish execution without circular resource starvation using the following Safe Sequence:
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-sm">
                {analysis.safeSequence.map((pid, idx) => (
                  <React.Fragment key={pid}>
                    <span className="px-3 py-1.5 bg-emerald-500 text-slate-950 font-bold rounded-lg">
                      {pid}
                    </span>
                    {idx < analysis.safeSequence.length - 1 && <span className="text-emerald-400">→</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-rose-500/10 border border-rose-500/40 p-5 rounded-xl space-y-2">
              <div className="flex items-center gap-2.5 text-rose-400 font-bold text-lg">
                <ShieldAlert size={24} /> UNSAFE STATE DETECTED — POTENTIAL DEADLOCK!
              </div>
              <p className="text-xs text-slate-300">
                Available resources are insufficient to satisfy the remaining needs of:{' '}
                <span className="font-mono font-bold text-rose-300">
                  {analysis.deadlockedProcesses.join(', ')}
                </span>
              </p>
            </div>
          )}

          {/* Step-by-Step Work Trace */}
          {analysis.executionSteps.length > 0 && (
            <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Step-by-Step Resource Release Trace
              </h4>
              <div className="space-y-2 font-mono text-xs">
                {analysis.executionSteps.map((step, i) => (
                  <div key={i} className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 flex flex-wrap justify-between gap-2">
                    <span className="text-cyan-400 font-bold">Step {i + 1}: Execute {step.pid}</span>
                    <span className="text-slate-400">Need [{step.need.join(', ')}] ≤ Work [{step.beforeWork.join(', ')}]</span>
                    <span className="text-emerald-400">New Work = [{step.afterWork.join(', ')}]</span>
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