const WORKER_URL = 'https://intervals-stats.kobelcher1992.workers.dev';

async function readStats(path) {
  const response = await fetch(WORKER_URL + path);
  if (!response.ok) throw new Error('Mileage feed request failed');
  const stats = await response.json();
  if (stats.ytd == null || stats.weekly == null ||
      !Number.isFinite(Number(stats.ytd)) || !Number.isFinite(Number(stats.weekly))) {
    throw new Error('Invalid mileage feed');
  }
  return {
    ytd: Number(stats.ytd),
    weekly: Number(stats.weekly),
    lastDate: /^\d{4}-\d{2}-\d{2}$/.test(stats.lastDate) ? stats.lastDate : null,
    lastMiles: Number.isFinite(Number(stats.lastMiles)) ? Number(stats.lastMiles) : null,
    source: stats.source,
    baselineApplied: stats.baselineApplied === true
  };
}

export async function onRequestGet() {
  try {
    const stats = await readStats('/reconciled');
    if (stats.source !== 'intervals-reconciled') throw new Error('Corrected feed is not deployed');
    return Response.json(stats, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch {
    try {
      return Response.json({ ...await readStats('/'), legacy: true }, {
        headers: { 'Cache-Control': 'no-store' }
      });
    } catch {
      return Response.json({ error: 'Running stats unavailable' }, { status: 503 });
    }
  }
}
