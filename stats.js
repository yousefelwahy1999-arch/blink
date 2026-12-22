// Light readings with Node only: no extra processes, so the PC does not stutter.
const os = require('os');
const fs = require('fs');
let prev = null;

function cpuTimes() {
  return os.cpus().reduce((a, c) => {
    const total = Object.values(c.times).reduce((x, y) => x + y, 0);
    return { idle: a.idle + c.times.idle, total: a.total + total };
  }, { idle: 0, total: 0 });
}

async function getStats() {
  const now = cpuTimes();
  const d = prev ? { idle: now.idle - prev.idle, total: now.total - prev.total } : now;
  prev = now;
  let ssd = null;
  try {
    const st = await fs.promises.statfs((process.env.SystemDrive || 'C:') + '\\');
    ssd = Math.round((1 - st.bavail / st.blocks) * 100);
  } catch (e) {}
  return {
    cpu: d.total ? Math.round((1 - d.idle / d.total) * 100) : null,
    ram: Math.round((1 - os.freemem() / os.totalmem()) * 100),
    gpu: null, // not read in this version
    ssd
  };
}
module.exports = { getStats };
