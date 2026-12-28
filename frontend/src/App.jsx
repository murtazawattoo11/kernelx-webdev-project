import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Layout & Auth Components
import Sidebar from './components/Sidebar';
import AuthPage from './components/AuthPage';
import AiAgent from './components/AiAgent';

// Pages
import Dashboard from './pages/Dashboard';
import ProcessManager from './pages/ProcessManager';
import CpuScheduling from './pages/CpuScheduling';
import MemoryManager from './pages/MemoryManager';
import FileSystem from './pages/FileSystem';
import DiskScheduling from './pages/DiskScheduling';
import DeadlockLab from './pages/DeadlockLab';
import Synchronization from './pages/Synchronization';
import VirtualTerminal from './pages/VirtualTerminal';
import SimulationLogs from './pages/SimulationLogs';

// ==========================================
// 1. ROUTE CONFIGURATION
// ==========================================
const APP_ROUTES = [
  { path: '/', element: <Dashboard /> },
  { path: '/processes', element: <ProcessManager /> },
  { path: '/cpu', element: <CpuScheduling /> },
  { path: '/memory', element: <MemoryManager /> },
  { path: '/files', element: <FileSystem /> },
  { path: '/disk', element: <DiskScheduling /> },
  { path: '/deadlock', element: <DeadlockLab /> },
  { path: '/sync', element: <Synchronization /> },
  { path: '/terminal', element: <VirtualTerminal /> },
  { path: '/ai', element: <AiAgent /> },
  { path: '/logs', element: <SimulationLogs /> },
];

// ==========================================
// 2. MAIN APP COMPONENT
// ==========================================
function App() {
  const [user, setUser] = useState(null);

  // Restore session safely on page reload
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('kernelx_user');
      const savedToken = localStorage.getItem('kernelx_token');
      if (savedUser && savedToken) {
        setUser(JSON.parse(savedUser));
      }
    } catch {
      localStorage.removeItem('kernelx_user');
      localStorage.removeItem('kernelx_token');
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('kernelx_token');
    localStorage.removeItem('kernelx_user');
    setUser(null);
  };

  // Show Login / Signup if unauthenticated
  if (!user) {
    return <AuthPage onAuthSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return (
    <Router>
      <div className="flex min-h-screen bg-[#090d16] text-slate-200">
        <Sidebar />

        <main className="flex-1 p-6 overflow-y-auto">
          {/* Top User Bar */}
          <header className="flex items-center justify-end gap-4 mb-6 pb-3 border-b border-slate-800/80">
            <span className="text-sm text-slate-400">
              Logged in as <strong className="text-cyan-400">{user.name}</strong>
            </span>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 text-xs font-medium bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg transition cursor-pointer"
            >
              Logout
            </button>
          </header>

          {/* Dynamic App Routes */}
          <Routes>
            {APP_ROUTES.map(({ path, element }) => (
              <Route key={path} path={path} element={element} />
            ))}
            {/* Fallback: unknown URL redirects to Dashboard */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;