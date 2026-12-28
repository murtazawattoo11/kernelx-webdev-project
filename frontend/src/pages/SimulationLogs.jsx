import React, { useState, useEffect, useMemo } from 'react';
import {
  Database,
  RefreshCw,
  Trash2,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Search,
  Download,
  Filter,
  ScrollText,
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const MODULES = [
  'ALL',
  'CPU Scheduling',
  'Memory Manager',
  'Disk Scheduling',
  'Deadlock Lab',
  'File System',
];

const SimulationLogs = () => {
  const [logs, setLogs] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  const [moduleName, setModuleName] = useState('CPU Scheduling');
  const [algorithm, setAlgorithm] = useState('Round Robin (q=4)');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModule, setSelectedModule] = useState('ALL');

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
    try {
      await fetch(`${API_URL}/logs/${id}`, { method: 'DELETE' });
      setLogs((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesModule =
        selectedModule === 'ALL' ||
        (log.moduleName || '').toLowerCase().includes(selectedModule.toLowerCase());
      const q = searchQuery.toLowerCase();
      const matchesQuery =
        !q ||
        (log.moduleName || '').toLowerCase().includes(q) ||
        (log.algorithm || '').toLowerCase().includes(q) ||
        (log.summary || '').toLowerCase().includes(q);
      return matchesModule && matchesQuery;
    });
  }, [logs, selectedModule, searchQuery]);

  const exportCSV = () => {
    if (!filteredLogs.length) return;
    const headers = ['Module', 'Algorithm', 'Summary', 'Metrics', 'Timestamp'];
    const rows = filteredLogs.map((l) => [
      `"${(l.moduleName || '').replace(/"/g, '""')}"`,
      `"${(l.algorithm || '').replace(/"/g, '""')}"`,
      `"${(l.summary || '').replace(/"/g, '""')}"`,
      `"${JSON.stringify(l.metrics || {}).replace(/"/g, '""')}"`,
      `"${new Date(l.createdAt).toLocaleString()}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kernelx_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJSON = () => {
    if (!filteredLogs.length) return;
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kernelx_logs_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getModuleBadgeStyle = (name = '') => {
    const n = name.toLowerCase();
    if (n.includes('cpu')) return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    if (n.includes('deadlock')) return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    if (n.includes('memory')) return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    if (n.includes('disk')) return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    if (n.includes('file')) return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-60 h-60 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <ScrollText className="w-5 h-5 text-white" />
            </div>
            Simulation Logs & Telemetry DB
          </h2>
          <p className="text-sm text-slate-400 mt-1.5">
            Search, filter, export, and review benchmark results stored in MongoDB Atlas
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5">
          {health ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
              <CheckCircle2 size={14} /> {health.database}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono">
              <AlertCircle size={14} /> Backend Offline
            </span>
          )}

          <button
            onClick={exportCSV}
            disabled={!filteredLogs.length}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs border border-cyan-500/25 transition cursor-pointer disabled:opacity-40"
          >
            <Download size={14} /> CSV
          </button>

          <button
            onClick={exportJSON}
            disabled={!filteredLogs.length}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-indigo-300 rounded-xl text-xs border border-indigo-500/25 transition cursor-pointer disabled:opacity-40"
          >
            <Download size={14} /> JSON
          </button>

          <button
            onClick={fetchLogsAndHealth}
            className="p-2 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition cursor-pointer"
            title="Refresh Logs"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin text-cyan-400' : ''} />
          </button>
        </div>
      </div>

      {/* Record New Simulation Result Form */}
      <form
        onSubmit={handleSaveLog}
        className="glass-panel p-5 rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
            OS Module
          </label>
          <select
            value={moduleName}
            onChange={(e) => setModuleName(e.target.value)}
            className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/60"
          >
            <option>CPU Scheduling</option>
            <option>Memory Manager</option>
            <option>Disk Scheduling</option>
            <option>Deadlock Lab</option>
            <option>File System</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
            Algorithm / Policy
          </label>
          <input
            type="text"
            value={algorithm}
            onChange={(e) => setAlgorithm(e.target.value)}
            placeholder="e.g. LRU (3 Frames)"
            className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
        </div>

        <div>
          <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
            Benchmark Summary
          </label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="e.g. Avg WT = 4.2ms, 0 Deadlocks"
            className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !health}
          className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white font-semibold py-2 rounded-xl text-sm shadow-md shadow-cyan-500/20 transition cursor-pointer disabled:opacity-50"
        >
          <PlusCircle size={16} /> {saving ? 'Saving...' : 'Save to DB'}
        </button>
      </form>

      {/* Search & Filter Bar */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400 flex items-center gap-1 mr-1">
            <Filter size={13} className="text-cyan-400" /> Filter:
          </span>
          {MODULES.map((mod) => (
            <button
              key={mod}
              onClick={() => setSelectedModule(mod)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition cursor-pointer ${
                selectedModule === mod
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-semibold'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {mod}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search algorithm or summary..."
            className="w-full bg-slate-950/80 border border-slate-700/70 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
        </div>
      </div>

      {/* Saved Logs Table */}
      <div className="glass-panel p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
            <Database size={15} className="text-cyan-400" />
            Saved Simulation Records ({filteredLogs.length} / {logs.length})
          </h3>
        </div>

        {loading ? (
          <p className="text-xs text-slate-400 font-mono py-6 text-center">
            Fetching records from MongoDB Atlas...
          </p>
        ) : filteredLogs.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center font-mono bg-slate-950/50 rounded-xl border border-slate-800/60">
            No simulation records match your filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Module</th>
                  <th className="py-2.5 px-3">Algorithm</th>
                  <th className="py-2.5 px-3">Summary & Metrics</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredLogs.map((log) => {
                  const metricEntries =
                    log.metrics && typeof log.metrics === 'object'
                      ? Object.entries(log.metrics).slice(0, 4)
                      : [];
                  return (
                    <tr key={log._id} className="hover:bg-slate-900/40 transition">
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border ${getModuleBadgeStyle(
                            log.moduleName
                          )}`}
                        >
                          {log.moduleName}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-purple-300 whitespace-nowrap">
                        {log.algorithm}
                      </td>
                      <td className="py-3.5 px-3 space-y-1.5">
                        <div className="text-xs text-slate-200">{log.summary}</div>
                        {metricEntries.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {metricEntries.map(([k, v]) => (
                              <span
                                key={k}
                                className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400"
                              >
                                <span className="text-cyan-400">{k}:</span>{' '}
                                {Array.isArray(v) ? v.join('→') : String(v)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          onClick={() => handleDelete(log._id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                          title="Delete Log"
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
        )}
      </div>
    </div>
  );
};

export default SimulationLogs;