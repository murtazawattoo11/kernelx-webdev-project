const express = require('express');
const router = express.Router();
const Process = require('../models/Process');

// READ — Saare processes MongoDB se fetch karo
router.get('/', async (req, res) => {
  try {
    const processes = await Process.find().sort({ pid: 1 });
    res.json(processes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE — Naya process spawn kar ke DB mein save karo
router.post('/', async (req, res) => {
  try {
    const last = await Process.findOne().sort({ pid: -1 });
    const nextPid = last ? last.pid + 1 : 1001;

    const hex = () =>
      '0x' +
      Math.floor(Math.random() * 0xffffffff)
        .toString(16)
        .toUpperCase()
        .padStart(8, '0');

    const newProc = await Process.create({
      pid: nextPid,
      name: req.body.name,
      ram: Number(req.body.ram),
      priority: Number(req.body.priority),
      state: 'NEW',
      pc: hex(),
      registers: { EAX: hex(), EBX: hex(), ESP: hex() },
    });

    res.status(201).json(newProc);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// UPDATE — Process ki state change karo (single-core preemption rule ke sath)
router.patch('/:id/state', async (req, res) => {
  try {
    const { state } = req.body;

    // Agar naya process RUNNING mein ja raha hai to pehle wala READY kar do
    if (state === 'RUNNING') {
      await Process.updateMany({ state: 'RUNNING' }, { state: 'READY' });
    }

    const updated = await Process.findByIdAndUpdate(
      req.params.id,
      { state },
      { new: true }
    );

    if (!updated) return res.status(404).json({ error: 'Process not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE — Process terminate / remove karo DB se
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Process.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Process not found' });
    res.json({ message: 'Process deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;