import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import ProcessManager from './pages/ProcessManager';
import CpuScheduling from './pages/CpuScheduling';
import MemoryManager from './pages/MemoryManager';
import FileSystem from './pages/FileSystem';
import DiskScheduling from './pages/DiskScheduling';
import DeadlockLab from './pages/DeadlockLab';
import Synchronization from './pages/Synchronization';
import VirtualTerminal from './pages/VirtualTerminal';
import AiAgent from './components/AiAgent';
import SimulationLogs from './pages/SimulationLogs';

function App() {
  return (
    <Router>
      <div className="flex min-h-screen bg-[#090d16] text-slate-200">
        <Sidebar />
        <main className="flex-1 p-6 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/processes" element={<ProcessManager />} />
            <Route path="/cpu" element={<CpuScheduling />} />
            <Route path="/memory" element={<MemoryManager />} />
            <Route path="/files" element={<FileSystem />} />
            <Route path="/disk" element={<DiskScheduling />} />
            <Route path="/deadlock" element={<DeadlockLab />} />
            <Route path="/sync" element={<Synchronization />} />
            <Route path="/terminal" element={<VirtualTerminal />} />
            <Route path="/ai" element={<AiAgent />} />
            <Route path="/logs" element={<SimulationLogs />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;