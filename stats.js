const si = require('systeminformation');

const round = (v) => (v == null || Number.isNaN(v) ? null : Math.round(v));

// Real values from the device. Any value the hardware does not report is null,
// and the island shows "—" for it instead of a made-up number.
async function getStats() {
  const [load, mem, gfx, fs, cpu] = await Promise.all([
    si.currentLoad(), si.mem(), si.graphics(), si.fsSize(), si.cpu()
  ]);
  const controllers = gfx.controllers || [];
  const gpu = controllers.find((c) => c.utilizationGpu != null) || controllers[0] || null;
  const sysDrive = (process.env.SystemDrive || 'C:').toUpperCase();
  const disks = fs || [];
  const disk = disks.find((d) => (d.mount || '').toUpperCase().startsWith(sysDrive)) || disks[0] || null;
  const ramUsed = mem.total ? ((mem.total - mem.available) / mem.total) * 100 : null;

  return {
    cpu: round(load.currentLoad),
    ram: round(ramUsed),
    gpu: gpu ? round(gpu.utilizationGpu) : null,
    ssd: disk ? round(disk.use) : null,
    info: {
      cpu: cpu.brand || null,
      gpu: gpu ? gpu.model || null : null,
      ramGB: mem.total ? Math.round(mem.total / 1e9) : null
    }
  };
}

module.exports = { getStats };
