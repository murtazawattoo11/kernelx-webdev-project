import React, { useState } from 'react';
import { Layers, Play, RotateCcw, Plus, Trash2, CheckCircle2, XCircle, Save, Check } from 'lucide-react';
import { saveSimulationLog } from '../utils/logService';

const MemoryManager = () => {
  const [activeTab, setActiveTab] = useState('paging');

  // --- TAB 1: PAGE REPLACEMENT STATE ---
  const [refStringInput, setRefStringInput] = useState('7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2');
  const [frameCount, setFrameCount] = useState(3);
  const [pageAlgo, setPageAlgo] = useState('LRU');
  const [pagingResult, setPagingResult] = useState(null);
  const [pagingSaving, setPagingSaving] = useState(false);
  const [pagingSaved, setPagingSaved] = useState(false);

  // --- TAB 2: CONTIGUOUS ALLOCATION STATE ---
  const [fitStrategy, setFitStrategy] = useState('FIRST_FIT');
  const [blocks, setBlocks] = useState([
    { id: 'Block 1', size: 100, allocatedTo: null, used: 0 },
    { id: 'Block 2', size: 500, allocatedTo: null, used: 0 },
    { id: 'Block 3', size: 200, allocatedTo: null, used: 0 },
    { id: 'Block 4', size: 300, allocatedTo: null, used: 0 },
    { id: 'Block 5', size: 600, allocatedTo: null, used: 0 },
  ]);
  const [procName, setProcName] = useState('P1');
  const [procSize, setProcSize] = useState(212);
  const [allocMessage, setAllocMessage] = useState('');
  const [contigSaving, setContigSaving] = useState(false);
  const [contigSaved, setContigSaved] = useState(false);

  // --- PAGE REPLACEMENT ENGINE ---
  const runPageReplacement = () => {
    const pages = refStringInput
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter((s) => s !== '' && !isNaN(s))
      .map(Number);

    const capacity = Math.max(1, Math.min(8, Number(frameCount)));
    if (pages.length === 0) return;

    let frames = [];
    let history = [];
    let faults = 0;
    let hits = 0;
    let fifoQueue = [];
    let recentMap = new Map();

    pages.forEach((page, stepIdx) => {
      const isHit = frames.includes(page);
      let status = 'HIT';
      let replaced = null;

      if (isHit) {
        hits++;
        recentMap.set(page, stepIdx);
      } else {
        faults++;
        status = 'FAULT';

        if (frames.length < capacity) {
          frames.push(page);
          fifoQueue.push(page);
          recentMap.set(page, stepIdx);
        } else {
          let victim = null;

          if (pageAlgo === 'FIFO') {
            victim = fifoQueue.shift();
            fifoQueue.push(page);
          } else if (pageAlgo === 'LRU') {
            let oldestUse = Infinity;
            frames.forEach((f) => {
              const lastUsed = recentMap.get(f) ?? -1;
              if (lastUsed < oldestUse) {
                oldestUse = lastUsed;
                victim = f;
              }
            });
          } else if (pageAlgo === 'OPTIMAL') {
            let farthestNextUse = -1;
            frames.forEach((f) => {
              const nextIdx = pages.slice(stepIdx + 1).indexOf(f);
              if (nextIdx === -1) {
                victim = f;
                farthestNextUse = Infinity;
              } else if (farthestNextUse !== Infinity && nextIdx > farthestNextUse) {
                farthestNextUse = nextIdx;
                victim = f;
              }
            });
          }

          replaced = victim;
          const victimIdx = frames.indexOf(victim);
          frames[victimIdx] = page;
          recentMap.set(page, stepIdx);
        }
      }

      const paddedFrames = [...frames];
      while (paddedFrames.length < capacity) paddedFrames.push('-');

      history.push({
        step: stepIdx + 1,
        page,
        frames: paddedFrames,
        status,
        replaced,
      });
    });

    const hitRatio = ((hits / pages.length) * 100).toFixed(1);
    const faultRatio = ((faults / pages.length) * 100).toFixed(1);

    setPagingResult({
      pages,
      capacity,
      history,
      hits,
      faults,
      hitRatio,
      faultRatio,
    });
    setPagingSaved(false);
  };

  const handleSavePagingBenchmark = async () => {
    if (!pagingResult || pagingSaving || pagingSaved) return;
    setPagingSaving(true);
    const ok = await saveSimulationLog({
      moduleName: 'Memory Manager (Paging)',
      algorithm: `${pageAlgo} (${pagingResult.capacity} frames)`,
      summary: `Faults: ${pagingResult.faults} | Hits: ${pagingResult.hits} | Hit Ratio: ${pagingResult.hitRatio}% | Fault Ratio: ${pagingResult.faultRatio}%`,
      metrics: {
        frames: pagingResult.capacity,
        totalRefs: pagingResult.pages.length,
        faults: pagingResult.faults,
        hits: pagingResult.hits,
        hitRatio: pagingResult.hitRatio,
        faultRatio: pagingResult.faultRatio,
      },
    });
    setPagingSaving(false);
    if (ok) setPagingSaved(true);
  };

  // --- CONTIGUOUS ALLOCATION ENGINE ---
  const allocateMemory = (e) => {
    e.preventDefault();
    const size = Number(procSize);
    if (size <= 0 || !procName.trim()) return;

    let chosenIdx = -1;

    if (fitStrategy === 'FIRST_FIT') {
      chosenIdx = blocks.findIndex((b) => !b.allocatedTo && b.size >= size);
    } else if (fitStrategy === 'BEST_FIT') {
      let minDiff = Infinity;
      blocks.forEach((b, idx) => {
        if (!b.allocatedTo && b.size >= size && b.size - size < minDiff) {
          minDiff = b.size - size;
          chosenIdx = idx;
        }
      });
    } else if (fitStrategy === 'WORST_FIT') {
      let maxDiff = -1;
      blocks.forEach((b, idx) => {
        if (!b.allocatedTo && b.size >= size && b.size - size > maxDiff) {
          maxDiff = b.size - size;
          chosenIdx = idx;
        }
      });
    }

    if (chosenIdx === -1) {
      setAllocMessage(`Allocation Failed: No free block large enough for ${procName} (${size} KB) — External Fragmentation!`);
      return;
    }

    const updated = blocks.map((b, idx) =>
      idx === chosenIdx ? { ...b, allocatedTo: procName.trim(), used: size } : b
    );
    setBlocks(updated);
    setAllocMessage(`Allocated ${procName.trim()} (${size} KB) into ${blocks[chosenIdx].id} (${blocks[chosenIdx].size} KB).`);
    const nextNum = parseInt(procName.replace(/\D/g, '') || '1', 10) + 1;
    setProcName(`P${nextNum}`);
    setContigSaved(false);
  };

  const freeBlock = (idx) => {
    const updated = blocks.map((b, i) => (i === idx ? { ...b, allocatedTo: null, used: 0 } : b));
    setBlocks(updated);
    setAllocMessage(`Deallocated ${blocks[idx].id}. Memory freed.`);
    setContigSaved(false);
  };

  const resetBlocks = () => {
    setBlocks([
      { id: 'Block 1', size: 100, allocatedTo: null, used: 0 },
      { id: 'Block 2', size: 500, allocatedTo: null, used: 0 },
      { id: 'Block 3', size: 200, allocatedTo: null, used: 0 },
      { id: 'Block 4', size: 300, allocatedTo: null, used: 0 },
      { id: 'Block 5', size: 600, allocatedTo: null, used: 0 },
    ]);
    setProcName('P1');
    setAllocMessage('');
    setContigSaved(false);
  };

  const totalRam = blocks.reduce((acc, b) => acc + b.size, 0);
  const totalUsed = blocks.reduce((acc, b) => acc + b.used, 0);
  const internalFrag = blocks.reduce((acc, b) => (b.allocatedTo ? acc + (b.size - b.used) : acc), 0);

  const handleSaveContigBenchmark = async () => {
    if (contigSaving || contigSaved) return;
    setContigSaving(true);
    const allocatedCount = blocks.filter((b) => b.allocatedTo).length;
    const ok = await saveSimulationLog({
      moduleName: 'Memory Manager (Contiguous)',
      algorithm: fitStrategy,
      summary: `${allocatedCount}/${blocks.length} blocks used | Used: ${totalUsed}/${totalRam} KB | Frag: ${internalFrag} KB`,
      metrics: {
        totalRam,
        totalUsed,
        internalFrag,
        allocatedBlocks: allocatedCount,
      },
    });
    setContigSaving(false);
    if (ok) setContigSaved(true);
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Layers className="text-purple-400" /> Memory Management Unit (MMU)
          </h2>
          <p className="text-sm text-slate-400">
            Simulate Virtual Memory Page Replacement and Contiguous RAM Partition Allocation
          </p>
        </div>

        <div className="flex bg-[#0f172a] p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab('paging')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
              activeTab === 'paging' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Virtual Paging (FIFO / LRU / Optimal)
          </button>
          <button
            onClick={() => setActiveTab('contiguous')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
              activeTab === 'contiguous' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Contiguous Allocation (Fit Algorithms)
          </button>
        </div>
      </div>

      {/* ================= TAB 1: PAGE REPLACEMENT ================= */}
      {activeTab === 'paging' && (
        <div className="space-y-6">
          <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-400 mb-1.5">Page Reference String (comma or space separated)</label>
              <input
                type="text"
                value={refStringInput}
                onChange={(e) => setRefStringInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Algorithm & Frames</label>
              <div className="flex gap-2">
                <select
                  value={pageAlgo}
                  onChange={(e) => {
                    setPageAlgo(e.target.value);
                    setPagingSaved(false);
                  }}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="FIFO">FIFO</option>
                  <option value="LRU">LRU (Least Recently Used)</option>
                  <option value="OPTIMAL">Optimal</option>
                </select>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={frameCount}
                  onChange={(e) => setFrameCount(e.target.value)}
                  className="w-16 bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-sm text-center text-white"
                  title="Number of RAM Frames"
                />
              </div>
            </div>

            <div>
              <button
                onClick={runPageReplacement}
                className="w-full flex items-center justify-center gap-2 bg-purple-500 hover:bg-purple-400 text-white font-semibold py-2 px-4 rounded-lg text-sm transition cursor-pointer"
              >
                <Play size={16} fill="currentColor" /> Simulate Paging
              </button>
            </div>
          </div>

          {pagingResult && (
            <div className="space-y-6">
              {/* Save Button Bar */}
              <div className="flex justify-end">
                <button
                  onClick={handleSavePagingBenchmark}
                  disabled={pagingSaving || pagingSaved}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition cursor-pointer ${
                    pagingSaved
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-purple-300 border-purple-500/30'
                  }`}
                >
                  {pagingSaved ? <Check size={16} /> : <Save size={16} />}
                  {pagingSaving ? 'Saving...' : pagingSaved ? 'Saved to Logs' : 'Save Benchmark'}
                </button>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#0f172a] p-4 rounded-xl border border-rose-500/30">
                  <p className="text-xs text-slate-400">Total Page Faults</p>
                  <h4 className="text-2xl font-bold text-rose-400 mt-1">{pagingResult.faults}</h4>
                </div>
                <div className="bg-[#0f172a] p-4 rounded-xl border border-emerald-500/30">
                  <p className="text-xs text-slate-400">Total Page Hits</p>
                  <h4 className="text-2xl font-bold text-emerald-400 mt-1">{pagingResult.hits}</h4>
                </div>
                <div className="bg-[#0f172a] p-4 rounded-xl border border-cyan-500/30">
                  <p className="text-xs text-slate-400">Hit Ratio</p>
                  <h4 className="text-2xl font-bold text-cyan-400 mt-1">{pagingResult.hitRatio}%</h4>
                </div>
                <div className="bg-[#0f172a] p-4 rounded-xl border border-amber-500/30">
                  <p className="text-xs text-slate-400">Fault Ratio</p>
                  <h4 className="text-2xl font-bold text-amber-400 mt-1">{pagingResult.faultRatio}%</h4>
                </div>
              </div>

              {/* Visual Frame Table */}
              <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 overflow-x-auto">
                <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
                  RAM Page Frame Allocation Matrix ({pageAlgo})
                </h3>
                <div className="flex gap-3 min-w-max pb-2">
                  {pagingResult.history.map((item) => (
                    <div
                      key={item.step}
                      className={`w-16 rounded-lg border p-2 flex flex-col items-center ${
                        item.status === 'HIT'
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : 'bg-rose-500/10 border-rose-500/40'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400">Ref</span>
                      <span className="text-base font-bold text-white mb-2">{item.page}</span>

                      <div className="w-full space-y-1">
                        {item.frames.map((val, fIdx) => (
                          <div
                            key={fIdx}
                            className={`h-7 rounded flex items-center justify-center font-mono text-xs font-bold ${
                              val === item.page
                                ? 'bg-purple-500 text-white'
                                : 'bg-slate-900 text-slate-300 border border-slate-800'
                            }`}
                          >
                            {val}
                          </div>
                        ))}
                      </div>

                      <div className="mt-2 flex items-center gap-1 text-[10px] font-bold">
                        {item.status === 'HIT' ? (
                          <span className="text-emerald-400 flex items-center gap-0.5">
                            <CheckCircle2 size={11} /> HIT
                          </span>
                        ) : (
                          <span className="text-rose-400 flex items-center gap-0.5">
                            <XCircle size={11} /> FAULT
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: CONTIGUOUS ALLOCATION ================= */}
      {activeTab === 'contiguous' && (
        <div className="space-y-6">
          <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Allocation Strategy</label>
              <select
                value={fitStrategy}
                onChange={(e) => {
                  setFitStrategy(e.target.value);
                  setContigSaved(false);
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="FIRST_FIT">First Fit</option>
                <option value="BEST_FIT">Best Fit</option>
                <option value="WORST_FIT">Worst Fit</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Process ID</label>
              <input
                type="text"
                value={procName}
                onChange={(e) => setProcName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Required RAM (KB)</label>
              <input
                type="number"
                min="1"
                value={procSize}
                onChange={(e) => setProcSize(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <button
                onClick={allocateMemory}
                className="w-full flex items-center justify-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold py-2 rounded-lg text-sm transition cursor-pointer"
              >
                <Plus size={16} /> Allocate
              </button>
            </div>
            <div>
              <button
                onClick={resetBlocks}
                className="w-full flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-lg text-sm border border-slate-700 transition cursor-pointer"
              >
                <RotateCcw size={15} /> Reset RAM
              </button>
            </div>
          </div>

          {allocMessage && (
            <div className="p-3.5 rounded-lg bg-slate-900 border border-purple-500/40 text-xs font-mono text-purple-300">
              {allocMessage}
            </div>
          )}

          {/* Save Button Bar */}
          <div className="flex justify-end">
            <button
              onClick={handleSaveContigBenchmark}
              disabled={contigSaving || contigSaved}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition cursor-pointer ${
                contigSaved
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border-cyan-500/30'
              }`}
            >
              {contigSaved ? <Check size={16} /> : <Save size={16} />}
              {contigSaving ? 'Saving...' : contigSaved ? 'Saved to Logs' : 'Save Snapshot'}
            </button>
          </div>

          {/* RAM Fragmentation Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-[#0f172a] p-4 rounded-xl border border-slate-800">
              <p className="text-xs text-slate-400">Total Physical RAM</p>
              <h4 className="text-xl font-bold text-white mt-1">{totalRam} KB</h4>
            </div>
            <div className="bg-[#0f172a] p-4 rounded-xl border border-cyan-500/30">
              <p className="text-xs text-slate-400">Allocated Memory</p>
              <h4 className="text-xl font-bold text-cyan-400 mt-1">{totalUsed} KB</h4>
            </div>
            <div className="bg-[#0f172a] p-4 rounded-xl border border-amber-500/30">
              <p className="text-xs text-slate-400">Internal Fragmentation (Wasted)</p>
              <h4 className="text-xl font-bold text-amber-400 mt-1">{internalFrag} KB</h4>
            </div>
          </div>

          {/* Visual RAM Partitions */}
          <div className="bg-[#0f172a] p-5 rounded-xl border border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Physical Memory Partitions</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {blocks.map((block, idx) => {
                const usedPercent = block.allocatedTo ? Math.round((block.used / block.size) * 100) : 0;
                return (
                  <div key={block.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-slate-300">{block.id}</span>
                        <span className="text-xs font-mono text-purple-400">{block.size} KB</span>
                      </div>

                      {/* Visual Bar */}
                      <div className="w-full h-24 bg-slate-900 rounded-lg overflow-hidden border border-slate-800 flex flex-col justify-end relative">
                        {block.allocatedTo ? (
                          <div
                            style={{ height: `${usedPercent}%` }}
                            className="bg-purple-500/80 w-full flex flex-col items-center justify-center text-white text-xs font-bold transition-all"
                          >
                            <span>{block.allocatedTo}</span>
                            <span className="text-[10px] font-normal">{block.used} KB</span>
                          </div>
                        ) : (
                          <div className="h-full flex items-center justify-center text-xs text-slate-600 font-mono">
                            FREE
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex justify-between items-center text-[11px]">
                      <span className="text-slate-500">
                        {block.allocatedTo ? `Frag: ${block.size - block.used} KB` : 'Available'}
                      </span>
                      {block.allocatedTo && (
                        <button
                          onClick={() => freeBlock(idx)}
                          className="text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 size={12} /> Free
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemoryManager;