import React, { useState, useEffect } from 'react';
import {
  FolderTree,
  FileText,
  FolderPlus,
  FilePlus,
  Trash2,
  Edit3,
  Save,
  HardDrive,
  Shield,
  Database,
  X,
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/files';

const BLOCK_COLORS = [
  'bg-cyan-500/90 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.35)]',
  'bg-indigo-500/90 text-white shadow-[0_0_12px_rgba(99,102,241,0.35)]',
  'bg-emerald-500/90 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.35)]',
  'bg-amber-500/90 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.35)]',
  'bg-rose-500/90 text-white shadow-[0_0_12px_rgba(244,63,94,0.35)]',
  'bg-purple-500/90 text-white shadow-[0_0_12px_rgba(168,85,247,0.35)]',
];

const DEFAULT_FILES = [
  {
    inode: 101,
    name: 'kernel.sys',
    folder: '/boot',
    size: 4,
    permissions: '-rwxr-xr-x',
    allocation: 'Contiguous',
    blocks: [0, 1, 2, 3],
    color: BLOCK_COLORS[0],
    content: 'KERNELX_BOOT_IMAGE_V1.0\nARCH=x86_64\nMMU=ENABLED',
  },
  {
    inode: 102,
    name: 'passwd.cfg',
    folder: '/etc',
    size: 2,
    permissions: '-rw-r--r--',
    allocation: 'Linked',
    blocks: [5, 11],
    color: BLOCK_COLORS[1],
    content:
      'root:x:0:0:System Administrator:/root:/bin/kxsh\nstudent:x:1000:1000::/home/student:/bin/kxsh',
  },
  {
    inode: 103,
    name: 'scheduler.log',
    folder: '/var/log',
    size: 3,
    permissions: '-rw-rw-r--',
    allocation: 'Indexed',
    blocks: [8, 14, 21],
    color: BLOCK_COLORS[2],
    content:
      '[INFO] Round Robin quantum initialized at 4ms.\n[INFO] 0 deadlocks detected.',
  },
];

const FileSystem = () => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState('ALL');
  const [selectedInode, setSelectedInode] = useState(null);
  const [newName, setNewName] = useState('');
  const [newFolder, setNewFolder] = useState('/home');
  const [newSize, setNewSize] = useState(2);
  const [newAlloc, setNewAlloc] = useState('Contiguous');
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Load files from MongoDB on mount
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error('Failed to load files from backend');
        const data = await res.json();

        if (Array.isArray(data) && data.length > 0) {
          setFiles(data);
          setSelectedInode(data[0].inode);
        } else {
          // Seed default OS files into MongoDB on first run
          const seeded = [];
          for (const df of DEFAULT_FILES) {
            const r = await fetch(API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(df),
            });
            if (r.ok) seeded.push(await r.json());
          }
          setFiles(seeded);
          setSelectedInode(seeded[0]?.inode || null);
        }
      } catch (err) {
        console.error('FileSystem load error:', err.message);
        setFiles([]);
        setStatusMsg(`Backend Error: ${err.message} (Make sure port 5000 is running)`);
      } finally {
        setLoading(false);
      }
    };

    fetchFiles();
  }, []);

  const TOTAL_BLOCKS = 32;
  const usedBlocksMap = {};
  files.forEach((f) => {
    (f.blocks || []).forEach((b) => {
      usedBlocksMap[b] = f;
    });
  });

  const usedCount = Object.keys(usedBlocksMap).length;
  const usagePercent = Math.round((usedCount / TOTAL_BLOCKS) * 100);

  const folders = [
    'ALL',
    ...Array.from(
      new Set(['/boot', '/etc', '/home', '/var/log', ...files.map((f) => f.folder)])
    ),
  ];

  const createFile = async (e) => {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;

    const reqBlocks = Math.max(1, Math.min(8, Number(newSize)));
    const freeBlocks = [];
    for (let i = 0; i < TOTAL_BLOCKS; i++) {
      if (!usedBlocksMap[i]) freeBlocks.push(i);
    }

    if (freeBlocks.length < reqBlocks) {
      setStatusMsg(
        `Disk Full Error: Only ${freeBlocks.length} free blocks available, needed ${reqBlocks}.`
      );
      return;
    }

    let allocatedBlocks = [];
    if (newAlloc === 'Contiguous') {
      let foundStart = -1;
      for (let i = 0; i <= TOTAL_BLOCKS - reqBlocks; i++) {
        let ok = true;
        for (let j = 0; j < reqBlocks; j++) {
          if (usedBlocksMap[i + j]) {
            ok = false;
            break;
          }
        }
        if (ok) {
          foundStart = i;
          break;
        }
      }
      if (foundStart === -1) {
        setStatusMsg(
          'Contiguous Allocation Failed: External fragmentation! Try Linked or Indexed allocation.'
        );
        return;
      }
      for (let j = 0; j < reqBlocks; j++) allocatedBlocks.push(foundStart + j);
    } else {
      allocatedBlocks = freeBlocks.slice(0, reqBlocks);
    }

    const nextInode =
      files.length > 0 ? Math.max(...files.map((f) => f.inode)) + 1 : 101;
    const payload = {
      inode: nextInode,
      name: cleanName,
      folder: newFolder,
      size: reqBlocks,
      permissions: '-rw-r--r--',
      allocation: newAlloc,
      blocks: allocatedBlocks,
      color: BLOCK_COLORS[files.length % BLOCK_COLORS.length],
      content: `# File: ${newFolder}/${cleanName}\nCreated inside KernelX Virtual File System.`,
    };

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setStatusMsg(`DB Save Failed: ${errData.error || res.statusText}`);
        return;
      }

      const created = await res.json();
      setFiles((prev) => [...prev, created]);
      setSelectedInode(created.inode);
      setNewName('');
      setStatusMsg(
        `Saved ${newFolder}/${cleanName} (Inode #${created.inode}) to MongoDB Atlas.`
      );
    } catch (err) {
      setStatusMsg(`Network Error: ${err.message}`);
    }
  };

  const deleteFile = async (file) => {
    try {
      if (file._id) {
        const res = await fetch(`${API_URL}/${file._id}`, { method: 'DELETE' });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setStatusMsg(`Delete Failed: ${errData.error || res.statusText}`);
          return;
        }
      }
      const updated = files.filter((f) => f.inode !== file.inode);
      setFiles(updated);
      if (selectedInode === file.inode) {
        setSelectedInode(updated[0]?.inode || null);
      }
      setStatusMsg(`Unlinked Inode #${file.inode} from MongoDB and freed its sectors.`);
    } catch (err) {
      setStatusMsg(`Delete Error: ${err.message}`);
    }
  };

  const selectedFile = files.find((f) => f.inode === selectedInode) || files[0];

  const startEdit = () => {
    if (!selectedFile) return;
    setEditContent(selectedFile.content);
    setIsEditing(true);
  };

  const saveEdit = async () => {
    try {
      if (selectedFile._id) {
        const res = await fetch(`${API_URL}/${selectedFile._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: editContent }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setStatusMsg(`Update Failed: ${errData.error || res.statusText}`);
          return;
        }
      }
      setFiles((prev) =>
        prev.map((f) =>
          f.inode === selectedFile.inode ? { ...f, content: editContent } : f
        )
      );
      setIsEditing(false);
      setStatusMsg(
        `Saved changes to ${selectedFile.name} (Inode #${selectedFile.inode}) in MongoDB.`
      );
    } catch (err) {
      setStatusMsg(`Update Error: ${err.message}`);
    }
  };

  const visibleFiles =
    selectedFolder === 'ALL'
      ? files
      : files.filter((f) => f.folder === selectedFolder);

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <FolderTree className="w-5 h-5 text-white" />
            </div>
            Virtual File System (VFS) & Inode Manager
          </h2>
          <p className="text-sm text-slate-400 mt-1.5">
            Create, read, modify, and unlink virtual files with live MongoDB Atlas persistence
          </p>
        </div>

        <div className="relative flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-lg bg-slate-900/80 border border-slate-700/70 text-emerald-300">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            FILES: {files.length}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-lg bg-slate-900/80 border border-slate-700/70 text-cyan-300">
            <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
            DISK: {usagePercent}%
          </span>
        </div>
      </div>

      {/* Create File Bar */}
      <form
        onSubmit={createFile}
        className="glass-panel p-5 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
            File Name
          </label>
          <input
            type="text"
            placeholder="e.g. notes.txt"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/60 transition"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
            Directory Path
          </label>
          <select
            value={newFolder}
            onChange={(e) => setNewFolder(e.target.value)}
            className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/60 transition"
          >
            <option value="/home">/home</option>
            <option value="/etc">/etc</option>
            <option value="/boot">/boot</option>
            <option value="/var/log">/var/log</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
            Size (Blocks / KB)
          </label>
          <input
            type="number"
            min="1"
            max="8"
            value={newSize}
            onChange={(e) => setNewSize(e.target.value)}
            className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/60 transition"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1.5 font-medium">
            Allocation Method
          </label>
          <select
            value={newAlloc}
            onChange={(e) => setNewAlloc(e.target.value)}
            className="w-full bg-slate-950/70 border border-slate-700/70 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/60 transition"
          >
            <option value="Contiguous">Contiguous</option>
            <option value="Linked">Linked List</option>
            <option value="Indexed">Indexed (Inode)</option>
          </select>
        </div>
        <div>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-white font-semibold py-2 rounded-xl text-sm shadow-md shadow-emerald-500/20 transition cursor-pointer"
          >
            <FilePlus size={16} /> Create File
          </button>
        </div>
      </form>

      {statusMsg && (
        <div className="glass-panel px-4 py-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 flex items-center justify-between gap-3">
          <span className="font-mono text-xs text-emerald-300">{statusMsg}</span>
          <button
            onClick={() => setStatusMsg('')}
            className="text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main 3-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Directory Filter */}
        <div className="lg:col-span-3 glass-panel p-4 rounded-2xl space-y-2">
          <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5 px-1">
            <FolderPlus size={14} className="text-emerald-400" /> Mount Directories
          </h3>
          {folders.map((dir) => (
            <button
              key={dir}
              onClick={() => setSelectedFolder(dir)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-mono transition-all duration-150 cursor-pointer border ${
                selectedFolder === dir
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 font-semibold'
                  : 'text-slate-400 border-transparent hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              {dir === 'ALL' ? '/ (All Mounted Files)' : dir}
            </button>
          ))}
        </div>

        {/* File Table */}
        <div className="lg:col-span-5 glass-panel p-4 rounded-2xl space-y-3">
          <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest px-1">
            Directory Entries ({visibleFiles.length})
          </h3>
          {loading ? (
            <div className="text-center text-xs font-mono text-slate-400 py-8">
              Loading VFS from MongoDB Atlas...
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleFiles.map((file) => {
                const isSelected = selectedFile?.inode === file.inode;
                return (
                  <div
                    key={file._id || file.inode}
                    onClick={() => {
                      setSelectedInode(file.inode);
                      setIsEditing(false);
                    }}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all duration-150 flex items-center justify-between ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm shadow-emerald-500/10'
                        : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                        <FileText size={17} className="text-emerald-400" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {file.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {file.folder} • #{file.inode} •{' '}
                          <span className="text-cyan-400">{file.allocation}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteFile(file);
                      }}
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                      title="Delete File (rm)"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Inode Inspector & File Viewer/Editor */}
        <div className="lg:col-span-4 glass-panel p-5 rounded-2xl flex flex-col justify-between space-y-4">
          {selectedFile ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800/70 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Inode #{selectedFile.inode} Metadata
                </span>
                <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1 bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-800">
                  <Shield size={11} className="text-cyan-400" />{' '}
                  {selectedFile.permissions}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono bg-slate-950/90 p-3.5 rounded-xl border border-slate-800/80">
                <div className="text-slate-500">Path:</div>
                <div className="text-white text-right truncate">
                  {selectedFile.folder}/{selectedFile.name}
                </div>
                <div className="text-slate-500">Size:</div>
                <div className="text-cyan-400 text-right">
                  {selectedFile.size} KB ({selectedFile.size} blk)
                </div>
                <div className="text-slate-500">Blocks Map:</div>
                <div className="text-amber-400 text-right">
                  [{(selectedFile.blocks || []).join(', ')}]
                </div>
              </div>

              <div className="flex justify-between items-center pt-1">
                <span className="text-xs font-semibold text-slate-300">
                  File Data Buffer
                </span>
                {!isEditing ? (
                  <button
                    onClick={startEdit}
                    className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
                  >
                    <Edit3 size={13} /> Edit Content
                  </button>
                ) : (
                  <button
                    onClick={saveEdit}
                    className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 font-bold transition cursor-pointer"
                  >
                    <Save size={13} /> Save Buffer
                  </button>
                )}
              </div>

              {isEditing ? (
                <textarea
                  rows="5"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full bg-slate-950/90 border border-emerald-500/50 rounded-xl p-3.5 font-mono text-xs text-white focus:outline-none focus:border-emerald-400 transition"
                />
              ) : (
                <pre className="bg-slate-950/90 border border-slate-800/80 rounded-xl p-3.5 font-mono text-xs text-slate-300 whitespace-pre-wrap min-h-[120px]">
                  {selectedFile.content}
                </pre>
              )}
            </div>
          ) : (
            <div className="text-center text-xs text-slate-500 py-12">
              No file selected
            </div>
          )}
        </div>
      </div>

      {/* Physical Disk Sectors Map (32 Blocks) */}
      <div className="glass-panel p-5 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
            <HardDrive size={16} className="text-emerald-400" /> Virtual Disk Block Allocation Map (32 Sectors)
          </h3>
          <span className="text-xs font-mono text-slate-400">
            Used:{' '}
            <span className="text-emerald-400 font-semibold">{usedCount}</span> /{' '}
            {TOTAL_BLOCKS} Blocks ({usagePercent}%)
          </span>
        </div>

        {/* Mini Usage Progress Bar */}
        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-300"
            style={{ width: `${usagePercent}%` }}
          />
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-8 gap-2.5">
          {Array.from({ length: TOTAL_BLOCKS }).map((_, blockIdx) => {
            const owner = usedBlocksMap[blockIdx];
            const isHighlighted = owner && selectedFile?.inode === owner.inode;
            return (
              <div
                key={blockIdx}
                onClick={() => owner && setSelectedInode(owner.inode)}
                title={
                  owner
                    ? `Sector ${blockIdx}: ${owner.name} (Inode #${owner.inode})`
                    : `Sector ${blockIdx}: FREE`
                }
                className={`h-14 rounded-xl border flex flex-col items-center justify-center font-mono text-[10px] transition-all duration-200 ${
                  owner
                    ? `${owner.color || BLOCK_COLORS[0]} border-transparent font-bold cursor-pointer hover:scale-105 ${
                        isHighlighted ? 'ring-2 ring-white/70 scale-[1.03]' : ''
                      }`
                    : 'bg-slate-950/70 border-slate-800/80 text-slate-600'
                }`}
              >
                <span>#{blockIdx}</span>
                <span className="truncate max-w-[90%] text-[9px] mt-0.5">
                  {owner ? owner.name : 'FREE'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FileSystem;