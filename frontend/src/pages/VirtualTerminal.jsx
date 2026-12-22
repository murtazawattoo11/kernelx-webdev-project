import React, { useState, useRef, useEffect } from 'react';
import { Terminal as TerminalIcon, RotateCcw } from 'lucide-react';

const VirtualTerminal = () => {
  const [cwd, setCwd] = useState('/home/student');
  const [fs, setFs] = useState({
    '/': ['boot', 'etc', 'home', 'var'],
    '/boot': ['kernel.sys', 'grub.cfg'],
    '/etc': ['passwd', 'hosts', 'os-release'],
    '/home': ['student'],
    '/home/student': ['readme.txt', 'os_notes.md', 'scheduler.c'],
    '/var': ['log'],
    '/var/log': ['syslog', 'kern.log'],
  });

  const [fileContents, setFileContents] = useState({
    '/home/student/readme.txt': 'Welcome to KernelX Virtual Shell (kxsh v1.0)!\nType "help" to explore supported kernel commands.',
    '/home/student/os_notes.md': '# OS Kernel Notes\n- Round Robin avoids starvation.\n- Banker\'s Algorithm prevents deadlocks.',
    '/home/student/scheduler.c': '#include <stdio.h>\nint main() {\n  printf("KernelX Scheduler Active\\n");\n  return 0;\n}',
    '/etc/os-release': 'NAME="KernelX OS"\nVERSION="1.0.0-virtual (x86_64)"\nID=kernelx',
    '/etc/passwd': 'root:x:0:0:root:/root:/bin/kxsh\nstudent:x:1000:1000:KernelX User:/home/student:/bin/kxsh',
    '/var/log/kern.log': '[0.0001] KernelX microkernel initialized\n[0.0142] MMU Paging enabled (4KB frames)',
  });

  const [procs, setProcs] = useState([
    { pid: 1, tty: '?', time: '00:00:02', cmd: 'systemd_init' },
    { pid: 412, tty: 'pts/0', time: '00:00:01', cmd: 'kxsh' },
    { pid: 809, tty: '?', time: '00:00:05', cmd: 'sched_daemon' },
    { pid: 1024, tty: '?', time: '00:00:00', cmd: 'mmu_watcher' },
  ]);

  const [history, setHistory] = useState([
    { type: 'system', text: 'KernelX Virtual Shell [kxsh v1.0.0-x86_64]' },
    { type: 'system', text: 'Type "help" for a list of built-in OS commands.\n' },
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const resolvePath = (target) => {
    if (!target || target === '~') return '/home/student';
    if (target === '/') return '/';
    if (target === '..') {
      if (cwd === '/') return '/';
      const parts = cwd.split('/').filter(Boolean);
      parts.pop();
      return '/' + parts.join('/');
    }
    if (target.startsWith('/')) return target.replace(/\/+$/, '') || '/';
    return cwd === '/' ? `/${target}` : `${cwd}/${target}`;
  };

  const executeCommand = (e) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;

    const newHist = [...history, { type: 'cmd', cwd, text: raw }];
    const parts = raw.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts[1];

    let output = '';

    switch (cmd) {
      case 'help':
        output = [
          'Available KernelX Shell Commands:',
          '  ls              - List directory contents',
          '  cd <dir>        - Change working directory (supports .. and ~)',
          '  pwd             - Print current working directory',
          '  mkdir <name>    - Create a new directory',
          '  touch <file>    - Create a new empty file',
          '  cat <file>      - Display file contents',
          '  rm <file>       - Remove a file',
          '  ps              - List active kernel processes',
          '  kill <pid>      - Terminate a process by PID',
          '  free -h         - Display RAM & Swap memory usage',
          '  uname -a        - Print kernel & system architecture info',
          '  neofetch        - Display system summary banner',
          '  whoami          - Print current effective user',
          '  clear           - Clear terminal screen',
        ].join('\n');
        break;

      case 'pwd':
        output = cwd;
        break;

      case 'whoami':
        output = 'student@kernelx';
        break;

      case 'uname':
        output = 'KernelX 1.0.0-sim #1 SMP x86_64 GNU/KernelX';
        break;

      case 'neofetch':
        output = [
          '   _  __                    _ __  __   OS: KernelX Virtual OS x86_64',
          '  | |/ /___ _ __ _ __   ___| |\\ \\/ /   Kernel: 6.8.0-kx-sim',
          '  | \' // _ \\ \'__| \'_ \\ / _ \\ | \\  /    Shell: kxsh 1.0',
          '  | . \\  __/ |  | | | |  __/ | /  \\    CPU: 4x Virtual Cores @ 3.2GHz',
          '  |_|\\_\\___|_|  |_| |_|\\___|_|/_/\\_\\   Memory: 3480MiB / 8192MiB',
        ].join('\n');
        break;

      case 'free':
        output = [
          '              total        used        free      shared  buff/cache   available',
          'Mem:          8.0Gi       3.4Gi       3.1Gi       128Mi       1.5Gi       4.3Gi',
          'Swap:         2.0Gi       0.0Bi       2.0Gi',
        ].join('\n');
        break;

      case 'ls': {
        const targetDir = arg ? resolvePath(arg) : cwd;
        if (fs[targetDir]) {
          output = fs[targetDir].length > 0 ? fs[targetDir].join('    ') : '(empty directory)';
        } else {
          output = `ls: cannot access '${arg}': No such file or directory`;
        }
        break;
      }

      case 'cd': {
        const nextDir = resolvePath(arg);
        if (fs[nextDir]) {
          setCwd(nextDir);
        } else {
          output = `kxsh: cd: ${arg}: No such directory`;
        }
        break;
      }

      case 'mkdir': {
        if (!arg) {
          output = 'mkdir: missing operand';
        } else {
          const fullPath = resolvePath(arg);
          if (fs[fullPath]) {
            output = `mkdir: cannot create directory '${arg}': File exists`;
          } else {
            setFs({
              ...fs,
              [cwd]: [...(fs[cwd] || []), arg],
              [fullPath]: [],
            });
            output = `Directory '${arg}' created.`;
          }
        }
        break;
      }

      case 'touch': {
        if (!arg) {
          output = 'touch: missing file operand';
        } else {
          const fullPath = resolvePath(arg);
          if (!fs[cwd]?.includes(arg)) {
            setFs({ ...fs, [cwd]: [...(fs[cwd] || []), arg] });
          }
          if (!fileContents[fullPath]) {
            setFileContents({ ...fileContents, [fullPath]: `# Created via kxsh touch at ${new Date().toLocaleTimeString()}` });
          }
          output = `File '${arg}' updated.`;
        }
        break;
      }

      case 'cat': {
        if (!arg) {
          output = 'cat: missing file operand';
        } else {
          const fullPath = resolvePath(arg);
          if (fileContents[fullPath] !== undefined) {
            output = fileContents[fullPath];
          } else if (fs[fullPath]) {
            output = `cat: ${arg}: Is a directory`;
          } else {
            output = `cat: ${arg}: No such file or directory`;
          }
        }
        break;
      }

      case 'rm': {
        if (!arg) {
          output = 'rm: missing operand';
        } else {
          const fullPath = resolvePath(arg);
          if (fs[cwd]?.includes(arg) && !fs[fullPath]) {
            setFs({ ...fs, [cwd]: fs[cwd].filter((item) => item !== arg) });
            const copy = { ...fileContents };
            delete copy[fullPath];
            setFileContents(copy);
            output = `Removed '${arg}'.`;
          } else {
            output = `rm: cannot remove '${arg}': No such file (or is a directory)`;
          }
        }
        break;
      }

      case 'ps':
        output = [
          '  PID TTY          TIME CMD',
          ...procs.map((p) => `${String(p.pid).padStart(5, ' ')} ${p.tty.padEnd(8, ' ')} ${p.time} ${p.cmd}`),
        ].join('\n');
        break;

      case 'kill': {
        const pid = Number(arg);
        if (!pid) {
          output = 'kill: usage: kill <pid>';
        } else if (pid === 1 || pid === 412) {
          output = `kill: (${pid}) - Operation not permitted (Protected Kernel Process)`;
        } else if (procs.some((p) => p.pid === pid)) {
          setProcs(procs.filter((p) => p.pid !== pid));
          output = `[SIGKILL] Process ${pid} terminated.`;
        } else {
          output = `kxsh: kill: (${pid}) - No such process`;
        }
        break;
      }

      case 'clear':
        setHistory([]);
        setInput('');
        return;

      default:
        output = `kxsh: command not found: ${cmd}. Type 'help' for available commands.`;
    }

    if (output) {
      newHist.push({ type: 'out', text: output });
    }
    setHistory(newHist);
    setInput('');
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <TerminalIcon className="text-emerald-400" /> KernelX Virtual Terminal (kxsh)
          </h2>
          <p className="text-sm text-slate-400">
            Interactive POSIX-inspired shell connected to the virtual file system and kernel process table
          </p>
        </div>

        <button
          onClick={() => setHistory([{ type: 'system', text: 'Terminal cleared. Type "help" for commands.' }])}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs border border-slate-700 cursor-pointer"
        >
          <RotateCcw size={14} /> Clear Screen
        </button>
      </div>

      {/* Terminal Window */}
      <div className="bg-[#05080f] border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
        {/* Window Title Bar */}
        <div className="bg-slate-900/90 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500"></span>
            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            <span className="ml-2 font-mono text-xs text-slate-400">student@kernelx: {cwd}</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-400">TTY: pts/0</span>
        </div>

        {/* Output Buffer */}
        <div className="p-5 font-mono text-xs sm:text-sm h-[460px] overflow-y-auto space-y-2">
          {history.map((line, i) => (
            <div key={i}>
              {line.type === 'cmd' && (
                <div className="flex items-center gap-2 text-white">
                  <span className="text-emerald-400 font-bold">student@kernelx</span>
                  <span className="text-slate-500">:</span>
                  <span className="text-cyan-400">{line.cwd}</span>
                  <span className="text-slate-400">$</span>
                  <span>{line.text}</span>
                </div>
              )}
              {line.type === 'out' && (
                <pre className="text-slate-300 whitespace-pre-wrap leading-relaxed pl-2 border-l-2 border-slate-800 mt-1">
                  {line.text}
                </pre>
              )}
              {line.type === 'system' && (
                <div className="text-cyan-400/90 whitespace-pre-wrap">{line.text}</div>
              )}
            </div>
          ))}

          {/* Active Prompt Input */}
          <form onSubmit={executeCommand} className="flex items-center gap-2 pt-1">
            <span className="text-emerald-400 font-bold shrink-0">student@kernelx</span>
            <span className="text-slate-500">:</span>
            <span className="text-cyan-400 shrink-0">{cwd}</span>
            <span className="text-slate-400">$</span>
            <input
              type="text"
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a command (e.g. help, ls, neofetch, ps)..."
              className="flex-1 bg-transparent text-white focus:outline-none caret-emerald-400"
            />
          </form>
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
};

export default VirtualTerminal;