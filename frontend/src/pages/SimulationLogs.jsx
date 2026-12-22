import React, { useState, useEffect } from 'react';
import { Database, RefreshCw, Trash2, PlusCircle, CheckCircle2, AlertCircle } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const SimulationLogs = () => {
  const [logs, setLogs] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  const [moduleName, setModuleName] = useState('CPU Scheduling');
  const [algorithm, setAlgorithm] = useState('Round Robin (q=4)');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchLogsAndHealth = async () => {
    setLoading(true);
    try {
      const [healthRes, logsRes] = await Promise.all([
        fetch(`${API_URL}/health`),
        fetch(`${API_URL}/logs`),
      ]);
      if (healthRes.ok) setHealth(await healthRes.json());
      if (logsRes.ok) setLogs(await logsRes.json());
    } catch {
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogsAndHealth();
  }, []);

  const handleSaveLog = async (e) => {
    e.preventDefault();
    if (!summary.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleName,
          algorithm,
          summary: summary.trim(),
          metrics: { recordedBy: 'KernelX User' },
        }),
      });
      if (res.ok) {
        setSummary('');
        fetchLogsAndHealth();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await fetch(`${API_URL}/logs/${id}`, { method: 'DELETE' });
    setLogs((prev) => prev.filter((item) => item._id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Header + Backend Status Pill */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Database className="text-cyan-400" /> KernelX Simulation Logs & Telemetry DB
          </h2>
          <p className="text-sm text-slate-400">
            Persist and review benchmark results from CPU, Memory, Disk, and Deadlock simulations
          </p>
        </div>

        <div className="flex items-center gap-3">
          {health ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-mono">
              <CheckCircle2 size={14} /> Backend Online ({health.database})
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-mono">
              <AlertCircle size={14} /> Backend Offline (Start port 5000)
            </span>
          )}

          <button
            onClick={fetchLogsAndHealth}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 cursor-pointer"
            title="Refresh Logs"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Record New Simulation Result Form */}
      <form
        onSubmit={handleSaveLog}
        className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">OS Module</label>
          <select
            value={moduleName}
            onChange={(e) => setModuleName(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          >
            <option>CPU Scheduling</option>
            <option>Memory Paging</option>
            <option>Disk Scheduling</option>
            <option>Deadlock Lab</option>
            <option>File System</option>
            <option>Synchronization</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Algorithm / Policy</label>
          <input
            type="text"
            value={algorithm}
            onChange={(e) => setAlgorithm(e.target.value)}
            placeholder="e.g. LRU (3 Frames)"
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Benchmark Summary / Observation</label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="e.g. Avg WT = 4.2ms, 0 Deadlocks"
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !health}
          className="flex items-center justify-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold py-2 rounded-lg text-sm transition cursor-pointer disabled:opacity-50"
        >
          <PlusCircle size={16} /> Save to Backend
        </button>
      </form>

      {/* Saved Logs Table */}
      <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800">
        <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
          Saved Simulation Records ({logs.length})
        </h3>

        {loading ? (
          <p className="text-xs text-slate-400 font-mono">Fetching records from Express API...</p>
        ) : logs.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No simulation records saved yet. Use the form above to store your first benchmark!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                  <th className="py-2.5 px-3">Module</th>
                  <th className="py-2.5 px-3">Algorithm</th>
                  <th className="py-2.5 px-3">Result Summary</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-3 font-semibold text-cyan-400">{log.moduleName}</td>
                    <td className="py-3 px-3 font-mono text-xs text-purple-300">{log.algorithm}</td>
                    <td className="py-3 px-3 text-slate-200">{log.summary}</td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleDelete(log._id)}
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
        )}
      </div>
    </div>
  );
};

export default SimulationLogs;