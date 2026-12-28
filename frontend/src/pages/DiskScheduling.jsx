import React, { useState, useEffect } from 'react';
import {
  HardDrive,
  Play,
  RotateCcw,
  ArrowRightLeft,
  Save,
  Check,
  History,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { saveSimulationLog } from '../utils/logService';

const LOGS_API = 'http://localhost:5000/api/logs';

const DiskScheduling = () => {
  const [queueInput, setQueueInput] = useState('98, 183, 37, 122, 14, 124, 65, 67');
  const [headStart, setHeadStart] = useState(53);
  const [diskSize, setDiskSize] = useState(200);
  const [algorithm, setAlgorithm] = useState('SCAN');
  const [direction, setDirection] = useState('right');
  const [result, setResult] = useState(null);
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
      setHistory(data.filter((log) => log.moduleName === 'Disk Scheduling'));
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

  const runDiskSimulation = () => {
    const maxTrack = Math.max(10, Number(diskSize) - 1);
    const start = Math.max(0, Math.min(maxTrack, Number(headStart)));
    const requests = queueInput
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter((s) => s !== '' && !isNaN(s))
      .map((n) => Math.max(0, Math.min(maxTrack, Number(n))));

    if (requests.length === 0) return;

    let sequence = [start];
    let totalSeek = 0;

    if (algorithm === 'FCFS') {
      let curr = start;
      requests.forEach((req) => {
        totalSeek += Math.abs(req - curr);
        curr = req;
        sequence.push(curr);
      });
    } else if (algorithm === 'SSTF') {
      let pending = [...requests];
      let curr = start;
      while (pending.length > 0) {
        let closestIdx = 0;
        let minDist = Math.abs(pending[0] - curr);
        for (let i = 1; i < pending.length; i++) {
          const dist = Math.abs(pending[i] - curr);
          if (dist < minDist) {
            minDist = dist;
            closestIdx = i;
          }
        }
        totalSeek += minDist;
        curr = pending[closestIdx];
        sequence.push(curr);
        pending.splice(closestIdx, 1);
      }
    } else if (algorithm === 'SCAN') {
      const left = requests.filter((r) => r < start).sort((a, b) => b - a);
      const right = requests.filter((r) => r >= start).sort((a, b) => a - b);
      let curr = start;

      if (direction === 'right') {
        right.forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
        if (left.length > 0 && curr !== maxTrack) {
          totalSeek += Math.abs(maxTrack - curr);
          curr = maxTrack;
          sequence.push(curr);
        }
        left.forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
      } else {
        left.forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
        if (right.length > 0 && curr !== 0) {
          totalSeek += Math.abs(0 - curr);
          curr = 0;
          sequence.push(curr);
        }
        right.forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
      }
    } else if (algorithm === 'C-SCAN') {
      const left = requests.filter((r) => r < start).sort((a, b) => a - b);
      const right = requests.filter((r) => r >= start).sort((a, b) => a - b);
      let curr = start;

      if (direction === 'right') {
        right.forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
        if (left.length > 0) {
          if (curr !== maxTrack) {
            totalSeek += Math.abs(maxTrack - curr);
            curr = maxTrack;
            sequence.push(curr);
          }
          totalSeek += Math.abs(0 - curr);
          curr = 0;
          sequence.push(curr);
          left.forEach((r) => {
            totalSeek += Math.abs(r - curr);
            curr = r;
            sequence.push(curr);
          });
        }
      } else {
        const leftDesc = [...left].reverse();
        const rightDesc = [...right].reverse();
        leftDesc.forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
        if (rightDesc.length > 0) {
          if (curr !== 0) {
            totalSeek += Math.abs(0 - curr);
            curr = 0;
            sequence.push(curr);
          }
          totalSeek += Math.abs(maxTrack - curr);
          curr = maxTrack;
          sequence.push(curr);
          rightDesc.forEach((r) => {
            totalSeek += Math.abs(r - curr);
            curr = r;
            sequence.push(curr);
          });
        }
      }
    } else if (algorithm === 'LOOK') {
      const left = requests.filter((r) => r < start).sort((a, b) => b - a);
      const right = requests.filter((r) => r >= start).sort((a, b) => a - b);
      let curr = start;

      if (direction === 'right') {
        [...right, ...left].forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
      } else {
        [...left, ...right].forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
      }
    } else if (algorithm === 'C-LOOK') {
      const left = requests.filter((r) => r < start).sort((a, b) => a - b);
      const right = requests.filter((r) => r >= start).sort((a, b) => a - b);
      let curr = start;

      if (direction === 'right') {
        [...right, ...left].forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
      } else {
        [...left.reverse(), ...right.reverse()].forEach((r) => {
          totalSeek += Math.abs(r - curr);
          curr = r;
          sequence.push(curr);
        });
      }
    }

    const chartData = sequence.map((track, idx) => ({
      step: idx === 0 ? 'Start' : `S${idx}`,
      cylinder: track,
    }));

    setResult({
      sequence,
      chartData,
      totalSeek,
      avgSeek: (totalSeek / requests.length).toFixed(2),
      maxTrack,
    });
    setSaved(false);
  };

  const handleSaveBenchmark = async () => {
    if (!result || saving || saved) return;
    setSaving(true);
    const algoLabel =
      algorithm === 'FCFS' || algorithm === 'SSTF'
        ? algorithm
        : `${algorithm} (${direction})`;

    const ok = await saveSimulationLog({
      moduleName: 'Disk Scheduling',
      algorithm: algoLabel,
      summary: `Total Seek: ${result.totalSeek} cyl | Avg Seek: ${result.avgSeek} cyl/req | Start: ${headStart}`,
      metrics: {
        totalSeek: result.totalSeek,
        avgSeek: result.avgSeek,
        headStart: Number(headStart),
        diskSize: Number(diskSize),
        sequence: result.sequence,
      },
    });
    setSaving(false);
    if (ok) {
      setSaved(true);
      await fetchHistory();
    }
  };

  const resetDefaults = () => {
    setQueueInput('98, 183, 37, 122, 14, 124, 65, 67');
    setHeadStart(53);
    setDiskSize(200);
    setAlgorithm('SCAN');
    setDirection('right');
    setResult(null);
    setSaved(false);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <HardDrive className="text-amber-400" /> Disk I/O Scheduling Engine
          </h2>
          <p className="text-sm text-slate-400">
            Optimize hard disk read/write arm movement and minimize total cylinder seek time
          </p>
        </div>

        <div className="flex items-center gap-3">
          {result && (
            <button
              onClick={handleSaveBenchmark}
              disabled={saving || saved}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition cursor-pointer ${
                saved
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border-amber-500/30'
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
            onClick={runDiskSimulation}
            className="flex items-center gap-2 px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-lg text-sm shadow-lg shadow-amber-500/20 transition cursor-pointer"
          >
            <Play size={16} fill="currentColor" /> Run Disk Scheduler
          </button>
        </div>
      </div>

      {/* Controls Form */}
      <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2">
          <label className="block text-xs text-slate-400 mb-1.5">I/O Cylinder Request Queue</label>
          <input
            type="text"
            value={queueInput}
            onChange={(e) => {
              setQueueInput(e.target.value);
              setSaved(false);
            }}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Algorithm</label>
          <select
            value={algorithm}
            onChange={(e) => {
              setAlgorithm(e.target.value);
              setSaved(false);
            }}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="FCFS">FCFS</option>
            <option value="SSTF">SSTF (Shortest Seek)</option>
            <option value="SCAN">SCAN (Elevator)</option>
            <option value="C-SCAN">C-SCAN (Circular)</option>
            <option value="LOOK">LOOK</option>
            <option value="C-LOOK">C-LOOK</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Initial Head / Disk Size</label>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              value={headStart}
              onChange={(e) => {
                setHeadStart(e.target.value);
                setSaved(false);
              }}
              className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white"
              title="Initial Head Position"
            />
            <input
              type="number"
              min="20"
              value={diskSize}
              onChange={(e) => {
                setDiskSize(e.target.value);
                setSaved(false);
              }}
              className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white"
              title="Total Cylinders"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Initial Direction</label>
          <select
            value={direction}
            onChange={(e) => {
              setDirection(e.target.value);
              setSaved(false);
            }}
            disabled={algorithm === 'FCFS' || algorithm === 'SSTF'}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white disabled:opacity-40"
          >
            <option value="right">Right (Towards Max)</option>
            <option value="left">Left (Towards 0)</option>
          </select>
        </div>
      </div>

      {/* Results & Chart */}
      {result && (
        <div className="space-y-6">
          {/* Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0f172a] p-4 rounded-xl border border-amber-500/30">
              <p className="text-xs text-slate-400 flex items-center gap-1.5">
                <ArrowRightLeft size={14} className="text-amber-400" /> Total Head Movement
              </p>
              <h4 className="text-2xl font-bold text-amber-400 mt-1">
                {result.totalSeek} <span className="text-xs font-normal text-slate-400">cylinders</span>
              </h4>
            </div>
            <div className="bg-[#0f172a] p-4 rounded-xl border border-cyan-500/30">
              <p className="text-xs text-slate-400">Average Seek Distance</p>
              <h4 className="text-2xl font-bold text-cyan-400 mt-1">
                {result.avgSeek} <span className="text-xs font-normal text-slate-400">cylinders/req</span>
              </h4>
            </div>
            <div className="bg-[#0f172a] p-4 rounded-xl border border-emerald-500/30">
              <p className="text-xs text-slate-400">Active Policy</p>
              <h4 className="text-2xl font-bold text-emerald-400 mt-1">{algorithm}</h4>
            </div>
          </div>

          {/* Head Movement Trajectory Chart */}
          <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
              Disk Read/Write Head Trajectory
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="step" stroke="#64748b" fontSize={12} />
                  <YAxis domain={[0, result.maxTrack]} stroke="#64748b" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                  <Line
                    type="monotone"
                    dataKey="cylinder"
                    stroke="#f59e0b"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#f59e0b', stroke: '#090d16', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Sequence Pill Trail */}
            <div className="pt-2 border-t border-slate-800">
              <p className="text-xs text-slate-400 mb-2">Seek Sequence Order:</p>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                {result.sequence.map((track, idx) => (
                  <React.Fragment key={idx}>
                    <span
                      className={`px-2.5 py-1 rounded-md border ${
                        idx === 0
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold'
                          : 'bg-slate-900 border-slate-700 text-slate-200'
                      }`}
                    >
                      {track}
                    </span>
                    {idx < result.sequence.length - 1 && <span className="text-slate-600">→</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Saved Disk Simulation History (MongoDB Atlas) */}
      <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
            <History size={16} className="text-amber-400" /> Saved Disk Simulation History (MongoDB Atlas)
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
            No Disk benchmarks saved yet. Run a disk scheduler and click &quot;Save Benchmark&quot; to persist it to MongoDB!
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
                    <td className="py-2.5 px-3 font-mono font-bold text-amber-400">{item.algorithm}</td>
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

export default DiskScheduling;