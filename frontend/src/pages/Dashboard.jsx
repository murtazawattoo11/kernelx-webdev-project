import React, { useEffect, useState } from 'react';
import {
  Cpu,
  HardDrive,
  Activity,
  Layers,
  Terminal,
  Database,
  Sparkles,
  Wifi,
  Clock,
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
  const [health, setHealth] = useState({ status: 'checking', database: '...', aiAgent: '...' });
  const [logsCount, setLogsCount] = useState(0);
  const [uptime, setUptime] = useState(862); // seconds

  useEffect(() => {
    fetch('http://localhost:5000/api/health')
      .then((res) => res.json())
      .then((data) => setHealth(data))
      .catch(() => setHealth({ status: 'offline', database: 'Disconnected', aiAgent: 'Offline' }));

    fetch('http://localhost:5000/api/logs')
      .then((res) => res.json())
      .then((data) => setLogsCount(Array.isArray(data) ? data.length : 0))
      .catch(() => setLogsCount(0));

    const timer = setInterval(() => setUptime((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatUptime = (sec) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const isOnline = health.status === 'OK';

  const stats = [
    {
      title: 'CPU Utilization',
      value: '41.2%',
      sub: '4 Virtual Cores Active',
      icon: <Cpu className="w-5 h-5 text-cyan-400" />,
      glow: 'hover:border-cyan-500/50 hover:shadow-cyan-500/10',
      badge: 'bg-cyan-500/10 border-cyan-500/20',
    },
    {
      title: 'RAM Allocation',
      value: '3.4 / 8 GB',
      sub: 'Paging Mode: Enabled',
      icon: <Layers className="w-5 h-5 text-indigo-400" />,
      glow: 'hover:border-indigo-500/50 hover:shadow-indigo-500/10',
      badge: 'bg-indigo-500/10 border-indigo-500/20',
    },
    {
      title: 'Active Processes',
      value: '14',
      sub: '3 Running • 11 Ready',
      icon: <Activity className="w-5 h-5 text-emerald-400" />,
      glow: 'hover:border-emerald-500/50 hover:shadow-emerald-500/10',
      badge: 'bg-emerald-500/10 border-emerald-500/20',
    },
    {
      title: 'Disk I/O Queue',
      value: '2 Requests',
      sub: `Scheduler: SCAN • ${logsCount} Logs`,
      icon: <HardDrive className="w-5 h-5 text-amber-400" />,
      glow: 'hover:border-amber-500/50 hover:shadow-amber-500/10',
      badge: 'bg-amber-500/10 border-amber-500/20',
    },
  ];

  const dmesgLogs = [
    { time: '0.001', msg: 'KernelX Booted Successfully.', color: 'text-emerald-400' },
    { time: '0.142', msg: 'MMU initialized: 8192MB virtual RAM.', color: 'text-slate-400' },
    { time: '1.004', msg: 'Scheduler set to Round Robin (q=4ms).', color: 'text-cyan-400' },
    { time: '2.310', msg: 'PID 101 (init_sys) moved to READY.', color: 'text-slate-400' },
    { time: '4.112', msg: 'Page fault handled at frame 0x04F.', color: 'text-amber-400' },
    { time: '5.890', msg: `AI Co-processor (${health.aiAgent}) ready.`, color: 'text-indigo-400' },
    { time: '6.102', msg: `Database linked: ${health.database}`, color: 'text-emerald-400' },
  ];

  return (
    <div className="space-y-6 pb-6">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-60 h-60 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Kernel <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">Control Center</span>
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Real-time system telemetry and resource simulation overview
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 relative">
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
            {health.database}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-slate-900/80 border border-cyan-500/30 rounded-lg text-cyan-400">
            <Clock className="w-3.5 h-3.5" />
            UPTIME: {formatUptime(uptime)}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div
            key={i}
            className={`glass-panel p-5 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl ${stat.glow}`}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                  {stat.title}
                </p>
                <h3 className="text-2xl font-bold text-white mt-1.5">{stat.value}</h3>
              </div>
              <div className={`p-2.5 rounded-xl border ${stat.badge}`}>
                {stat.icon}
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
              {stat.sub}
            </p>
          </div>
        ))}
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
    </div>
  );
};

export default Dashboard;