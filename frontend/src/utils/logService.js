const API_URL = 'http://localhost:5000/api';

export const saveSimulationLog = async ({ moduleName, algorithm, summary, metrics = {} }) => {
  try {
    const res = await fetch(`${API_URL}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleName, algorithm, summary, metrics }),
    });
    return res.ok;
  } catch {
    return false;
  }
};