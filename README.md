# KernelX

KernelX is a MERN-stack web application for learning and exploring operating-system concepts through interactive simulations.

## Stack

- MongoDB with Mongoose for data storage
- Express.js and Node.js for the REST API
- React and Vite for the frontend

## Features

- User registration and login
- Interactive process, CPU scheduling, memory, file-system, and disk simulations
- Deadlock and synchronization labs
- Simulation logs and dashboards
- Optional AI assistant for questions about operating systems and saved simulation logs

## Run locally

Requirements: Node.js and npm. MongoDB is optional for local development; without a configured database, the backend uses in-memory storage.

1. Install backend and frontend dependencies:

   ```bash
   npm ci --prefix backend
   npm ci --prefix frontend
   ```

2. Create a `.env` file in the repository root. Configure MongoDB and a JWT secret; add a Gemini API key to enable the AI assistant:

   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/kernelx
   JWT_SECRET=replace-with-a-long-random-value
   GEMINI_API_KEY=your-gemini-api-key
   ```

   `MONGO_URI` and `GEMINI_API_KEY` are optional. Without `MONGO_URI`, data is kept in memory and is not retained when the backend restarts.

3. Start the backend from the repository root:

   ```bash
   node backend/server.js
   ```

4. In another terminal, start the frontend:

   ```bash
   npm run dev --prefix frontend
   ```

   Open the local URL printed by Vite. The frontend expects the API at `http://localhost:5000`.
