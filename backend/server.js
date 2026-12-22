const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Gemini AI Agent (using new @google/genai SDK)
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// MongoDB Connection (Reads from .env, fallback to Atlas URI without brackets)
const MONGO_URI =
  process.env.MONGO_URI ||
  'mongodb+srv://mmurtazawattoo071_db_user:gmwattoo071@cluster0.pfdylna.mongodb.net/kernelx_os?retryWrites=true&w=majority';

let isMongoConnected = false;
let memoryLogs = []; // Fallback store if MongoDB is unavailable

mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    isMongoConnected = true;
    console.log('✅ MongoDB Connected to KernelX Database');
  })
  .catch((err) => {
    isMongoConnected = false;
    console.log('❌ MongoDB Connection Error:', err.message);
    console.log('ℹ️ Running with KernelX In-Memory Storage');
  });

// Simulation Log Schema
const simulationSchema = new mongoose.Schema({
  moduleName: { type: String, required: true },
  algorithm: { type: String, required: true },
  summary: { type: String, required: true },
  metrics: { type: Object, default: {} },
  createdAt: { type: Date, default: Date.now },
});

const SimulationLog = mongoose.model('SimulationLog', simulationSchema);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    kernel: 'KernelX Backend v1.0',
    database: isMongoConnected ? 'MongoDB Connected' : 'In-Memory Store',
    aiAgent: process.env.GEMINI_API_KEY ? 'Configured' : 'Missing GEMINI_API_KEY',
  });
});

// Save a Simulation Log
app.post('/api/logs', async (req, res) => {
  try {
    if (isMongoConnected) {
      const newLog = new SimulationLog(req.body);
      await newLog.save();
      return res.status(201).json(newLog);
    }
    const localLog = {
      _id: Date.now().toString(),
      ...req.body,
      createdAt: new Date().toISOString(),
    };
    memoryLogs.unshift(localLog);
    res.status(201).json(localLog);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get All Saved Logs
app.get('/api/logs', async (req, res) => {
  try {
    if (isMongoConnected) {
      const logs = await SimulationLog.find().sort({ createdAt: -1 }).limit(50);
      return res.json(logs);
    }
    res.json(memoryLogs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a Log
app.delete('/api/logs/:id', async (req, res) => {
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

// Complete AI Agent Endpoint (Reads MongoDB Logs + Answers Queries)
app.post('/api/ai/agent', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is missing in backend .env file' });
    }

    // Agent Step 1: Fetch recent simulation logs from DB / In-Memory
    let recentLogs = [];
    if (isMongoConnected) {
      recentLogs = await SimulationLog.find().sort({ createdAt: -1 }).limit(15);
    } else {
      recentLogs = memoryLogs.slice(0, 15);
    }

    // Agent Step 2: Build live context for the AI Agent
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
`;

    // Agent Step 3: Call Gemini Model (using new @google/genai SDK)
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `${systemInstruction}\n\nUser Query: ${prompt}`,
    });
    const reply = response.text;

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

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 KernelX Backend Server running on http://localhost:${PORT}`);
});