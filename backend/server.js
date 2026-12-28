const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');
const authMiddleware = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

// ==========================================
// 1. CONFIGURATION & INITIALIZATION
// ==========================================
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'kernelx_super_secret_key_2026';
const MONGO_URI = process.env.MONGO_URI;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

let isMongoConnected = false;

// In-Memory Fallback Stores (Active if MongoDB is unreachable)
let memoryUsers = [];
let memoryLogs = [];
let memoryProcesses = [];
let memoryChats = [];
let memoryFiles = [];

const connectDB = async () => {
  if (!MONGO_URI) {
    console.log('⚠️ MONGO_URI missing in .env — running in In-Memory Mode');
    return;
  }
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    isMongoConnected = true;
    console.log('✅ MongoDB Connected to KernelX Database');
  } catch (err) {
    isMongoConnected = false;
    console.log('❌ MongoDB Connection Error:', err.message);
    console.log('ℹ️ Running with KernelX In-Memory Storage');
  }
};
connectDB();

// ==========================================
// 2. MONGOOSE SCHEMAS & MODELS
// ==========================================
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const simulationSchema = new mongoose.Schema({
  moduleName: { type: String, required: true },
  algorithm: { type: String, required: true },
  summary: { type: String, required: true },
  metrics: { type: Object, default: {} },
  createdAt: { type: Date, default: Date.now },
});

const processSchema = new mongoose.Schema(
  {
    pid: { type: Number, required: true, unique: true },
    name: { type: String, required: true },
    ram: { type: Number, required: true },
    priority: { type: Number, required: true },
    state: {
      type: String,
      enum: ['NEW', 'READY', 'RUNNING', 'WAITING', 'TERMINATED'],
      default: 'NEW',
    },
    pc: { type: String, required: true },
    registers: { EAX: String, EBX: String, ESP: String },
  },
  { timestamps: true }
);

const chatSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  logsAnalyzed: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

const fileSystemSchema = new mongoose.Schema({
  inode: { type: Number, required: true },
  name: { type: String, required: true },
  folder: { type: String, default: '/home' },
  size: { type: Number, default: 1 },
  permissions: { type: String, default: '-rw-r--r--' },
  allocation: { type: String, default: 'Contiguous' },
  blocks: { type: [Number], default: [] },
  color: { type: String, default: '' },
  content: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', userSchema);
const SimulationLog = mongoose.model('SimulationLog', simulationSchema);
const Process = mongoose.model('Process', processSchema);
const ChatMessage = mongoose.model('ChatMessage', chatSchema);
const VirtualFile = mongoose.model('VirtualFile', fileSystemSchema);

// ==========================================
// 3. HELPERS
// ==========================================
const signToken = (user) =>
  jwt.sign(
    { id: user._id || user.id, name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

const randomHex = () =>
  '0x' + Math.floor(Math.random() * 0xffffffff).toString(16).toUpperCase().padStart(8, '0');

// ==========================================
// 4. AUTH ROUTES (Public except /me)
// ==========================================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const hashedPassword = await bcrypt.hash(password, 10);

    if (isMongoConnected) {
      if (await User.findOne({ email: cleanEmail })) {
        return res.status(400).json({ error: 'Email already registered.' });
      }
      const user = await User.create({ name: name.trim(), email: cleanEmail, password: hashedPassword });
      return res.status(201).json({
        token: signToken(user),
        user: { id: user._id, name: user.name, email: user.email },
      });
    }

    if (memoryUsers.find((u) => u.email === cleanEmail)) {
      return res.status(400).json({ error: 'Email already registered.' });
    }
    const localUser = { id: Date.now().toString(), name: name.trim(), email: cleanEmail, password: hashedPassword };
    memoryUsers.push(localUser);
    res.status(201).json({
      token: signToken(localUser),
      user: { id: localUser.id, name: localUser.name, email: localUser.email },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = isMongoConnected
      ? await User.findOne({ email: cleanEmail })
      : memoryUsers.find((u) => u.email === cleanEmail);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    res.json({
      token: signToken(user),
      user: { id: user._id || user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// ==========================================
// 5. HEALTH & DASHBOARD ROUTES
// ==========================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    kernel: 'KernelX Backend v1.0',
    database: isMongoConnected ? 'MongoDB Connected' : 'In-Memory Store',
    aiAgent: process.env.GEMINI_API_KEY ? 'Configured' : 'Missing GEMINI_API_KEY',
  });
});

app.get('/api/dashboard/stats', authMiddleware, async (req, res) => {
  try {
    if (isMongoConnected) {
      const [totalLogs, totalProcesses, totalFiles, totalChats, recentLogs] = await Promise.all([
        SimulationLog.countDocuments(),
        Process.countDocuments(),
        VirtualFile.countDocuments(),
        ChatMessage.countDocuments(),
        SimulationLog.find().sort({ createdAt: -1 }).limit(6),
      ]);
      return res.json({
        totalLogs,
        totalProcesses,
        totalFiles,
        totalChats,
        recentLogs,
        database: 'MongoDB Atlas',
        connected: true,
      });
    }

    res.json({
      totalLogs: memoryLogs.length,
      totalProcesses: memoryProcesses.length,
      totalFiles: memoryFiles.length,
      totalChats: memoryChats.length,
      recentLogs: memoryLogs.slice(0, 6),
      database: 'In-Memory Store',
      connected: false,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. SIMULATION LOGS ROUTES (Protected)
// ==========================================
app.post('/api/logs', authMiddleware, async (req, res) => {
  try {
    if (isMongoConnected) {
      const newLog = await SimulationLog.create(req.body);
      return res.status(201).json(newLog);
    }
    const localLog = { _id: Date.now().toString(), ...req.body, createdAt: new Date().toISOString() };
    memoryLogs.unshift(localLog);
    res.status(201).json(localLog);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/logs', authMiddleware, async (req, res) => {
  try {
    const logs = isMongoConnected
      ? await SimulationLog.find().sort({ createdAt: -1 }).limit(50)
      : memoryLogs;
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/logs/:id', authMiddleware, async (req, res) => {
  try {
    if (isMongoConnected) {
      await SimulationLog.findByIdAndDelete(req.params.id);
    } else {
      memoryLogs = memoryLogs.filter((l) => l._id !== req.params.id);
    }
    res.json({ message: 'Log deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. PROCESS MANAGER CRUD ROUTES (Protected)
// ==========================================
app.get('/api/processes', authMiddleware, async (req, res) => {
  try {
    const processes = isMongoConnected
      ? await Process.find().sort({ pid: 1 })
      : memoryProcesses;
    res.json(processes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/processes', authMiddleware, async (req, res) => {
  try {
    const payload = {
      name: req.body.name,
      ram: Number(req.body.ram),
      priority: Number(req.body.priority),
      state: 'NEW',
      pc: randomHex(),
      registers: { EAX: randomHex(), EBX: randomHex(), ESP: randomHex() },
    };

    if (isMongoConnected) {
      const last = await Process.findOne().sort({ pid: -1 });
      const newProc = await Process.create({ ...payload, pid: last ? last.pid + 1 : 1001 });
      return res.status(201).json(newProc);
    }

    const nextPid = memoryProcesses.length
      ? memoryProcesses[memoryProcesses.length - 1].pid + 1
      : 1001;
    const localProc = { _id: Date.now().toString(), pid: nextPid, ...payload };
    memoryProcesses.push(localProc);
    res.status(201).json(localProc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/processes/:id/state', authMiddleware, async (req, res) => {
  try {
    const { state } = req.body;

    if (isMongoConnected) {
      if (state === 'RUNNING') {
        await Process.updateMany({ state: 'RUNNING' }, { state: 'READY' });
      }
      const updated = await Process.findByIdAndUpdate(req.params.id, { state }, { new: true });
      if (!updated) return res.status(404).json({ error: 'Process not found' });
      return res.json(updated);
    }

    if (state === 'RUNNING') {
      memoryProcesses = memoryProcesses.map((p) => (p.state === 'RUNNING' ? { ...p, state: 'READY' } : p));
    }
    const idx = memoryProcesses.findIndex((p) => p._id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Process not found' });
    memoryProcesses[idx].state = state;
    res.json(memoryProcesses[idx]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/processes/:id', authMiddleware, async (req, res) => {
  try {
    if (isMongoConnected) {
      const deleted = await Process.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Process not found' });
      return res.json({ message: 'Process deleted', id: req.params.id });
    }
    memoryProcesses = memoryProcesses.filter((p) => p._id !== req.params.id);
    res.json({ message: 'Process deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 8. VIRTUAL FILE SYSTEM (VFS) CRUD ROUTES (Protected)
// ==========================================
app.get('/api/files', authMiddleware, async (req, res) => {
  try {
    const files = isMongoConnected
      ? await VirtualFile.find().sort({ inode: 1 })
      : memoryFiles;
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/files', authMiddleware, async (req, res) => {
  try {
    if (isMongoConnected) {
      let inode = Number(req.body.inode);
      if (!inode || Number.isNaN(inode)) {
        const last = await VirtualFile.findOne().sort({ inode: -1 });
        inode = last ? last.inode + 1 : 101;
      }
      const newItem = await VirtualFile.create({
        ...req.body,
        inode,
        size: Number(req.body.size) || 1,
      });
      return res.status(201).json(newItem);
    }

    const nextInode = memoryFiles.length
      ? Math.max(...memoryFiles.map((f) => Number(f.inode) || 100)) + 1
      : 101;
    const localItem = {
      _id: Date.now().toString(),
      ...req.body,
      inode: Number(req.body.inode) || nextInode,
      size: Number(req.body.size) || 1,
      createdAt: new Date().toISOString(),
    };
    memoryFiles.push(localItem);
    res.status(201).json(localItem);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/files/:id', authMiddleware, async (req, res) => {
  try {
    if (isMongoConnected) {
      const updated = await VirtualFile.findByIdAndUpdate(
        req.params.id,
        { content: req.body.content },
        { new: true }
      );
      if (!updated) return res.status(404).json({ error: 'File not found' });
      return res.json(updated);
    }
    const idx = memoryFiles.findIndex((f) => f._id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'File not found' });
    memoryFiles[idx].content = req.body.content;
    res.json(memoryFiles[idx]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/files/:id', authMiddleware, async (req, res) => {
  try {
    if (isMongoConnected) {
      const deleted = await VirtualFile.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'File not found' });
      return res.json({ success: true, id: req.params.id });
    }
    memoryFiles = memoryFiles.filter((f) => f._id !== req.params.id);
    res.json({ success: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 9. AI AGENT & CHAT HISTORY ROUTES (Protected)
// ==========================================
app.get('/api/ai/history', authMiddleware, async (req, res) => {
  try {
    const chats = isMongoConnected
      ? await ChatMessage.find().sort({ createdAt: 1 }).limit(100)
      : memoryChats;
    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/ai/history', authMiddleware, async (req, res) => {
  try {
    if (isMongoConnected) {
      await ChatMessage.deleteMany({});
    } else {
      memoryChats = [];
    }
    res.json({ message: 'Chat history cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/agent', authMiddleware, async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is missing in backend .env file' });
    }

    const recentLogs = isMongoConnected
      ? await SimulationLog.find().sort({ createdAt: -1 }).limit(15)
      : memoryLogs.slice(0, 15);

    const logsContext = recentLogs.length
      ? recentLogs
          .map(
            (l, i) =>
              `${i + 1}. [${l.moduleName}] ${l.algorithm} — ${l.summary} (Metrics: ${JSON.stringify(l.metrics)})`
          )
          .join('\n')
      : 'No simulation logs saved yet.';

    const systemInstruction = `
You are KernelX AI Agent, an expert Operating Systems Engineer and Performance Analyst integrated into the KernelX OS Simulator.
You have real-time access to the user's saved MongoDB simulation logs below:

=== RECENT KERNELX SIMULATION LOGS ===
${logsContext}
======================================

Your job:
- Analyze the user's actual simulation logs whenever asked about performance, comparisons, bottlenecks, or recommendations.
- Answer OS theory questions clearly (CPU Scheduling, Memory Management, Disk Scheduling, Synchronization, Deadlock).
- Keep answers concise, structured with bullet points, and directly actionable.
- Reply in the same language the user asks in (English, Urdu, or Roman Urdu).
- Do NOT use Markdown formatting like **, *, or ###. Use clean plain text with simple bullet points (•).
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `${systemInstruction}\n\nUser Query: ${prompt}`,
    });
    const reply = response.text;

    if (isMongoConnected) {
      await ChatMessage.insertMany([
        { role: 'user', content: prompt },
        { role: 'assistant', content: reply, logsAnalyzed: recentLogs.length },
      ]);
    } else {
      memoryChats.push(
        { _id: `${Date.now()}_u`, role: 'user', content: prompt, createdAt: new Date().toISOString() },
        {
          _id: `${Date.now()}_a`,
          role: 'assistant',
          content: reply,
          logsAnalyzed: recentLogs.length,
          createdAt: new Date().toISOString(),
        }
      );
    }

    res.json({
      reply,
      logsAnalyzed: recentLogs.length,
      source: isMongoConnected ? 'MongoDB Atlas' : 'In-Memory Store',
    });
  } catch (err) {
    console.error('❌ AI Agent Error:', err.message);
    res.status(500).json({ error: `AI Agent Error: ${err.message}` });
  }
});

// ==========================================
// 10. START SERVER
// ==========================================
app.listen(PORT, () => {
  console.log(`🚀 KernelX Backend Server running on http://localhost:${PORT}`);
});