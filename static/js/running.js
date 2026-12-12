const runningStats = document.querySelector('[data-running-stats]');
const runningStatus = document.getElementById('running-status');
const miles = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const runDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC'
});

fetch(runningStats.dataset.runningStats)
  .then(response => {
    if (!response.ok) throw new Error('Running stats unavailable');
    return response.json();
  })
  .then(stats => {
    document.getElementById('ytd').textContent = `${miles.format(stats.ytd)} mi`;
    document.getElementById('weekly').textContent = `${miles.format(stats.weekly)} mi`;
    document.getElementById('last-run').textContent = stats.lastDate
      ? `${runDate.format(new Date(`${stats.lastDate}T00:00:00Z`))}, ${miles.format(stats.lastMiles)} mi`
      : 'No runs logged';
    document.getElementById('running-totals').hidden = false;
    if (stats.legacy) runningStatus.textContent = 'Mileage from the existing feed.';
    else runningStatus.hidden = true;
  })
  .catch(() => {
    runningStatus.textContent = 'Running stats are temporarily unavailable.';
  });
