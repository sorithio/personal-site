const METERS_PER_MILE = 1609.344;
const BASELINE = { through: "2026-11-26", meters: 2285674.6 };
const RUN_TYPES = new Set(["Run", "TrailRun", "VirtualRun"]);
const LOCAL_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" });
const HEADERS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const reconciled = path === "/reconciled";

    try {
      const now = new Date();
      const today = reconciled ? LOCAL_DATE.format(now) : now.toISOString().slice(0, 10);
      const yearStart = `${today.slice(0, 4)}-01-01`;
      const weekStart = new Date(`${today}T00:00:00Z`);
      const daysSinceMonday = (weekStart.getUTCDay() + 6) % 7;
      weekStart.setUTCDate(weekStart.getUTCDate() - (reconciled ? daysSinceMonday : weekStart.getUTCDay() - 1));
      const weekStartStr = weekStart.toISOString().slice(0, 10);
      const oldest = reconciled && weekStartStr < yearStart ? weekStartStr : yearStart;

      const auth = "Basic " + btoa(`API_KEY:${env.INTERVALS_API_KEY}`);
      const url = `https://intervals.icu/api/v1/athlete/${env.INTERVALS_ATHLETE_ID}/activities?oldest=${oldest}&newest=${today}&fields=type,distance,start_date_local`;
      const res = await fetch(url, { headers: { Authorization: auth } });
      if (!res.ok) return Response.json({ error: "Activity request failed", status: res.status }, { status: 502, headers: HEADERS });
      const activities = await res.json();
      const runs = activities.filter(a =>
        (reconciled ? RUN_TYPES.has(a?.type) : a?.type === "Run") &&
        typeof a.start_date_local === "string" && Number.isFinite(a.distance)
      );
      const baselineApplied = reconciled && BASELINE.through >= yearStart && BASELINE.through < today;
      const cutoff = baselineApplied ? BASELINE.through : null;
      const yearMeters = runs
        .filter(a => a.start_date_local.slice(0, 10) >= yearStart && (!cutoff || a.start_date_local.slice(0, 10) > cutoff))
        .reduce((sum, a) => sum + a.distance, baselineApplied ? BASELINE.meters : 0);
      const weekMeters = runs
        .filter(a => a.start_date_local.slice(0, 10) >= weekStartStr)
        .reduce((sum, a) => sum + a.distance, 0);
      runs.sort((a, b) => b.start_date_local.localeCompare(a.start_date_local));
      const last = runs[0];

      return Response.json({
        ytd: (yearMeters / METERS_PER_MILE).toFixed(1),
        weekly: (weekMeters / METERS_PER_MILE).toFixed(1),
        lastDate: last ? last.start_date_local.slice(0, 10) : "n/a",
        lastMiles: last ? (last.distance / METERS_PER_MILE).toFixed(2) : "n/a",
        ...(reconciled ? { baselineApplied, source: "intervals-reconciled" } : {})
      }, { headers: HEADERS });
    } catch {
      return Response.json({ error: "Running stats unavailable" }, { status: 503, headers: HEADERS });
    }
  }
};
