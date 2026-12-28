const mongoose = require('mongoose');

const processSchema = new mongoose.Schema(
  {
    pid: { type: Number, required: true, unique: true },
    name: { type: String, required: true },
    ram: { type: Number, required: true },       // MB
    priority: { type: Number, required: true },  // 1-10
    state: {
      type: String,
      enum: ['NEW', 'READY', 'RUNNING', 'WAITING', 'TERMINATED'],
      default: 'NEW',
    },
    pc: { type: String, required: true },        // e.g., 0x004F1A20
    registers: {
      EAX: String,
      EBX: String,
      ESP: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Process', processSchema);