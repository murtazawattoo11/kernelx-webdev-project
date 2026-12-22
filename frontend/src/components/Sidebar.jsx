import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  Layers,
  HardDrive,
  FolderTree,
  Disc,
  Lock,
  GitBranch,
  Terminal,
  Sparkles,
  ScrollText,
  Activity,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/processes', label: 'Process Manager', icon: Layers },
  { to: '/cpu', label: 'CPU Scheduling', icon: Cpu },
  { to: '/memory', label: 'Memory Manager', icon: HardDrive },
  { to: '/files', label: 'File System', icon: FolderTree },
  { to: '/disk', label: 'Disk Scheduling', icon: Disc },
  { to: '/deadlock', label: 'Deadlock Lab', icon: Lock },
  { to: '/sync', label: 'Synchronization', icon: GitBranch },
  { to: '/terminal', label: 'Virtual Terminal', icon: Terminal },
  { to: '/ai', label: 'AI Agent', icon: Sparkles, highlight: true },
  { to: '/logs', label: 'Simulation Logs', icon: ScrollText },
];

export default function Sidebar() {
  const [health, setHealth] = useState({ status: 'checking', database: '...' });

  useEffect(() => {
    fetch('http://localhost:5000/api/health')
      .then((res) => res.json())
      .then((data) => setHealth(data))
      .catch(() => setHealth({ status: 'offline', database: 'Disconnected' }));
  }, []);

  const isOnline = health.status === 'OK';

  return (
    <aside className="w-64 shrink-0 h-screen sticky top-0 flex flex-col glass-panel border-r border-slate-800/70">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/60 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
          <Cpu className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-white">
            Kernel<span className="text-cyan-400">X</span>
          </h1>
          <p className="text-[11px] text-slate-400 uppercase tracking-widest">
            OS Simulator v1.0
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map(({ to, label, icon: Icon, highlight }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/10 text-cyan-300 border border-cyan-500/30 shadow-sm shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${
                    isActive
                      ? 'text-cyan-400'
                      : highlight
                      ? 'text-indigo-400'
                      : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span className="flex-1">{label}</span>
                {highlight && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold">
                    AI
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Live System Status Footer */}
      <div className="p-4 border-t border-slate-800/60">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Activity className="w-3.5 h-3.5" />
              Backend
            </span>
            <span
              className={`flex items-center gap-1.5 font-medium ${
                isOnline ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                }`}
              />
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Database</span>
            <span className="text-slate-300 truncate max-w-[120px]">
              {health.database}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}