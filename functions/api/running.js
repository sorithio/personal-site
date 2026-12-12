const RUN_TYPES = new Set(['run', 'trailrun', 'virtualrun']);
const METERS_PER_MILE = 1609.344;
const LOCAL_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});
const LEGACY_URL = 'https://intervals-stats.kobelcher1992.workers.dev';

export function dateBounds(now) {
  const date = Object.fromEntries(LOCAL_DATE.formatToParts(now).map(({ type, value }) => [type, value]));
  const today = `${date.year}-${date.month}-${date.day}`;
  const yearStart = `${date.year}-01-01`;
  const monday = new Date(`${today}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const weekStart = monday.toISOString().slice(0, 10);
  return { today, yearStart, weekStart, oldest: yearStart < weekStart ? yearStart : weekStart };
}

export function parseBaseline(value, { today, yearStart }) {
  if (!value) return null;
  const { through, meters } = JSON.parse(value);
  if (typeof through !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(through) ||
      !Number.isFinite(meters) || meters < 0) {
    throw new Error('Invalid running baseline');
  }
  if (through < yearStart) return null;
  if (through >= today) throw new Error('Running baseline must end on a past day');
  return { through, meters };
}

export function summarizeRuns(activities, { today, yearStart, weekStart }, baseline = null) {
  let yearMeters = baseline?.meters ?? 0;
  let weekMeters = 0;
  let last = null;
  const counted = new Set();

  for (const { id, type, distance, start_date_local: started } of activities) {
    if (!RUN_TYPES.has(type?.toLowerCase()) || !Number.isFinite(distance) || distance <= 0 ||
        typeof started !== 'string' || (id && counted.has(id))) continue;
    const day = started.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today) continue;
    if (id) counted.add(id);
    if (day >= yearStart && (!baseline || day > baseline.through)) yearMeters += distance;
    if (day >= weekStart) weekMeters += distance;
    if (!last || started > last.started) last = { started, distance };
  }
  return {
    ytd: yearMeters / METERS_PER_MILE,
    weekly: weekMeters / METERS_PER_MILE,
    lastDate: last?.started.slice(0, 10) ?? null,
    lastMiles: last ? last.distance / METERS_PER_MILE : null
  };
}

export async function onRequestGet({ env }) {
  try {
    if (!env.INTERVALS_API_KEY) {
      const response = await fetch(LEGACY_URL);
      if (!response.ok) throw new Error('Existing mileage feed failed');
      const { ytd, weekly, lastDate, lastMiles } = await response.json();
      if (ytd == null || weekly == null || !Number.isFinite(Number(ytd)) || !Number.isFinite(Number(weekly))) {
        throw new Error('Invalid existing mileage feed');
      }
      return Response.json({
        ytd, weekly, lastDate: /^\d{4}-\d{2}-\d{2}$/.test(lastDate) ? lastDate : null, lastMiles, legacy: true
      }, { headers: { 'Cache-Control': 'public, max-age=300' } });
    }

    const bounds = dateBounds(new Date());
    const baseline = parseBaseline(env.RUNNING_BASELINE, bounds);
    const url = new URL('https://intervals.icu/api/v1/athlete/0/activities');
    url.search = new URLSearchParams({
      oldest: bounds.oldest,
      newest: `${bounds.today}T23:59:59`,
      fields: 'id,type,distance,start_date_local'
    });
    const response = await fetch(url, {
      headers: { Authorization: `Basic ${btoa(`API_KEY:${env.INTERVALS_API_KEY}`)}` }
    });
    if (!response.ok) throw new Error('Activity request failed');
    const activities = await response.json();
    if (!Array.isArray(activities)) throw new Error('Invalid activity response');
    return Response.json(summarizeRuns(activities, bounds, baseline), {
      headers: { 'Cache-Control': 'public, max-age=300' }
    });
  } catch {
    return Response.json({ error: 'Running stats unavailable' }, { status: 503 });
  }
}
