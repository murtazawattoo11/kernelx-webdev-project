import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  HardDrive,
  Activity,
  Terminal,
  Database,
  Sparkles,
  Wifi,
  Clock,
  FolderTree,
  MessageSquare,
  RefreshCw,
  Layers,
  ShieldAlert,
  ScrollText,
  ArrowUpRight,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

const dummyCpuData = [
  { time: '00s', load: 18 },
  { time: '05s', load: 35 },
  { time: '10s', load: 62 },
  { time: '15s', load: 45 },
  { time: '20s', load: 78 },
  { time: '25s', load: 52 },
  { time: '30s', load: 41 },
];

const Dashboard = () => {
  const navigate = useNavigate();

  const [health, setHealth] = useState({
    status: 'checking',
    database: '...',
    aiAgent: '...',
  });
  const [dbStats, setDbStats] = useState({
    totalLogs: 0,
    totalProcesses: 0,
    totalFiles: 0,
    totalChats: 0,
    recentLogs: [],
    database: 'Checking...',
    connected: false,
  });
  const [allLogs, setAllLogs] = useState([]);
  const [uptime, setUptime] = useState(862);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchLiveDashboard = async () => {
    setIsRefreshing(true);
    try {
      const [healthRes, statsRes, logsRes] = await Promise.all([
        fetch('http://localhost:5000/api/health'),
        fetch('http://localhost:5000/api/dashboard/stats'),
        fetch('http://localhost:5000/api/logs'),
      ]);

      if (healthRes.ok) {
        setHealth(await healthRes.json());
      } else {
        setHealth({ status: 'offline', database: 'Disconnected', aiAgent: 'Offline' });
      }

      if (statsRes.ok) {
        setDbStats(await statsRes.json());
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setAllLogs(Array.isArray(logsData) ? logsData : []);
      }
    } catch {
      setHealth({ status: 'offline', database: 'Disconnected', aiAgent: 'Offline' });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLiveDashboard();
    const poll = setInterval(fetchLiveDashboard, 5000);
    const timer = setInterval(() => setUptime((prev) => prev + 1), 1000);

    return () => {
      clearInterval(poll);
      clearInterval(timer);
    };
  }, []);

  const formatUptime = (sec) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const formatTime = (iso) => {
    if (!iso) return 'Just now';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  // Count saved logs per module name (case-insensitive partial match)
  const countByModule = (keyword) =>
    allLogs.filter((l) =>
      (l.moduleName || '').toLowerCase().includes(keyword.toLowerCase())
    ).length;

  const isOnline = health.status === 'OK';

  // 8 Core KernelX Modules (Synchronization & Virtual Terminal removed)
  const modules = [
    {
      name: 'Process Manager',
      path: '/processes',
      metric: `${dbStats.totalProcesses} PCBs`,
      sub: 'Live MongoDB Sync',
      icon: <Layers className="w-5 h-5 text-emerald-400" />,
      badge: 'bg-emerald-500/10 border-emerald-500/20',
      glow: 'hover:border-emerald-500/50',
    },
    {
      name: 'CPU Scheduling',
      path: '/cpu',
      metric: `${countByModule('cpu')} Runs`,
      sub: 'FCFS • SJF • RR • Priority',
      icon: <Cpu className="w-5 h-5 text-cyan-400" />,
      badge: 'bg-cyan-500/10 border-cyan-500/20',
      glow: 'hover:border-cyan-500/50',
    },
    {
      name: 'Memory Manager',
      path: '/memory',
      metric: `${countByModule('memory')} Runs`,
      sub: 'Paging • LRU • FIFO',
      icon: <HardDrive className="w-5 h-5 text-indigo-400" />,
      badge: 'bg-indigo-500/10 border-indigo-500/20',
      glow: 'hover:border-indigo-500/50',
    },
    {
      name: 'File System',
      path: '/files',
      metric: `${dbStats.totalFiles} Files`,
      sub: 'Inodes & 32-Block Map',
      icon: <FolderTree className="w-5 h-5 text-emerald-400" />,
      badge: 'bg-emerald-500/10 border-emerald-500/20',
      glow: 'hover:border-emerald-500/50',
    },
    {
      name: 'Disk Scheduling',
      path: '/disk',
      metric: `${countByModule('disk')} Runs`,
      sub: 'SCAN • C-SCAN • SSTF',
      icon: <Activity className="w-5 h-5 text-amber-400" />,
      badge: 'bg-amber-500/10 border-amber-500/20',
      glow: 'hover:border-amber-500/50',
    },
    {
      name: 'Deadlock Lab',
      path: '/deadlock',
      metric: `${countByModule('deadlock')} Runs`,
      sub: "Banker's Algorithm",
      icon: <ShieldAlert className="w-5 h-5 text-rose-400" />,
      badge: 'bg-rose-500/10 border-rose-500/20',
      glow: 'hover:border-rose-500/50',
    },
    {
      name: 'AI Agent',
      path: '/ai',
      metric: `${dbStats.totalChats} Msgs`,
      sub: `Gemini: ${health.aiAgent}`,
      icon: <MessageSquare className="w-5 h-5 text-indigo-400" />,
      badge: 'bg-indigo-500/10 border-indigo-500/20',
      glow: 'hover:border-indigo-500/50',
    },
    {
      name: 'Simulation Logs',
      path: '/logs',
      metric: `${dbStats.totalLogs} Total`,
      sub: 'MongoDB Atlas History',
      icon: <ScrollText className="w-5 h-5 text-cyan-400" />,
      badge: 'bg-cyan-500/10 border-cyan-500/20',
      glow: 'hover:border-cyan-500/50',
    },
  ];

  const dmesgLogs = [
    { time: '0.001', msg: 'KernelX Booted Successfully.', color: 'text-emerald-400' },
    { time: '0.142', msg: `Backend API: ${isOnline ? 'Online (Port 5000)' : 'Offline'}`, color: isOnline ? 'text-cyan-400' : 'text-rose-400' },
    { time: '1.004', msg: `Database: ${dbStats.database}`, color: dbStats.connected ? 'text-emerald-400' : 'text-amber-400' },
    { time: '2.310', msg: `Mounted ${dbStats.totalFiles} VirtualFile inode(s).`, color: 'text-slate-300' },
    { time: '4.112', msg: `Loaded ${dbStats.totalProcesses} Process PCB record(s).`, color: 'text-slate-300' },
    { time: '5.890', msg: `AI Co-processor (${health.aiAgent}) ready.`, color: 'text-indigo-400' },
    { time: '6.102', msg: `Tracking ${dbStats.totalLogs} simulation log(s).`, color: 'text-cyan-400' },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-60 h-60 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Kernel{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">
              Control Center
            </span>
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Live overview of all 8 core KernelX OS modules synced with MongoDB Atlas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 relative">
          <button
            onClick={fetchLiveDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900/80 border border-slate-700/70 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
            Sync
          </button>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border ${
              isOnline
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/25'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            {isOnline ? 'Backend Online' : 'Offline'}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900/80 border border-slate-700/70 text-slate-300">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            {dbStats.database}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-slate-900/80 border border-cyan-500/30 rounded-lg text-cyan-400">
            <Clock className="w-3.5 h-3.5" />
            UPTIME: {formatUptime(uptime)}
          </span>
        </div>
      </div>

      {/* 8 KernelX Modules Live Grid (4x2) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            System Modules Overview (Live MongoDB Telemetry)
          </h3>
          <span className="text-[11px] font-mono text-slate-500">
            Click any module to open
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {modules.map((mod) => (
            <button
              key={mod.name}
              onClick={() => navigate(mod.path)}
              className={`text-left glass-panel p-4 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer group ${mod.glow}`}
            >
              <div className="flex items-start justify-between">
                <div className={`p-2 rounded-xl border ${mod.badge}`}>
                  {mod.icon}
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 transition" />
              </div>

              <div className="mt-3">
                <p className="text-xs font-semibold text-white">{mod.name}</p>
                <p className="text-xl font-bold font-mono text-cyan-300 mt-1">
                  {mod.metric}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 truncate">
                  {mod.sub}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chart + Kernel Ring Buffer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-white">CPU Execution Load (%)</h3>
              <p className="text-xs text-slate-500 mt-0.5">Live core activity telemetry</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Live
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dummyCpuData}>
                <defs>
                  <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b1120',
                    borderColor: '#1e293b',
                    borderRadius: '12px',
                    color: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="load"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fill="url(#cpuGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* dmesg Terminal */}
        <div className="glass-panel p-5 rounded-2xl flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Terminal size={16} className="text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">Kernel Ring Buffer (dmesg)</h3>
            </div>
            <Sparkles size={14} className="text-indigo-400" />
          </div>
          <div className="flex-1 bg-slate-950/90 p-3.5 rounded-xl font-mono text-xs space-y-2.5 overflow-y-auto border border-slate-800/80 max-h-64">
            {dmesgLogs.map((log, idx) => (
              <p key={idx} className={`${log.color} leading-relaxed`}>
                <span className="text-slate-600 mr-1.5">[{log.time}]</span>
                {log.msg}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Live Recent Activity Feed from MongoDB */}
      <div className="glass-panel p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <HardDrive size={16} className="text-cyan-400" />
            Recent Simulation Activity (MongoDB Atlas)
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            Auto-syncs every 5s
          </span>
        </div>

        {dbStats.recentLogs && dbStats.recentLogs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {dbStats.recentLogs.map((item) => (
              <div
                key={item._id}
                className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-cyan-500/30 transition space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                    {item.moduleName}
                  </span>
                  <span className="text-slate-500">{formatTime(item.createdAt)}</span>
                </div>
                <div className="text-xs font-semibold text-white">{item.algorithm}</div>
                <div className="text-[11px] text-slate-400 truncate" title={item.summary}>
                  {item.summary}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-slate-500 font-mono bg-slate-950/50 rounded-xl border border-slate-800/60">
            No simulation logs saved yet. Run a benchmark in any module to see live updates here.
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;