const readingLog = document.querySelector('[data-reading-log]');
const readingStatus = document.getElementById('reading-status');
const current = document.getElementById('reading-current');
const finished = document.getElementById('reading-finished');
const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC'
});

function formatBookDate(date) {
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}

function renderBook(book) {
  const item = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = book.title;
  item.append(title);
  if (book.author) item.append(` by ${book.author}`);

  const metadata = [];
  if (book.finished) metadata.push(`Finished ${formatBookDate(book.finished)}`);
  else if (book.started) metadata.push(`Started ${formatBookDate(book.started)}`);
  if (book.rating !== '') metadata.push(`${book.rating}/5`);
  if (metadata.length) {
    const line = document.createElement('small');
    line.textContent = metadata.join(' · ');
    item.append(document.createElement('br'), line);
  }

  if (book.review) {
    const review = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = 'Review';
    const body = document.createElement('p');
    body.style.whiteSpace = 'pre-wrap';
    body.textContent = book.review;
    review.append(label, body);
    item.append(review);
  }
  return item;
}

fetch(readingLog.dataset.readingLog)
  .then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.reason || 'feed-unavailable');
    return data;
  })
  .then(({ books }) => {
    for (const [list, entries] of [
      [current, books.filter(book => book.started && !book.finished)],
      [finished, books.filter(book => book.finished)]
    ]) {
      const date = list === current ? 'started' : 'finished';
      entries.sort((a, b) => b[date].localeCompare(a[date]));
      list.append(...entries.map(renderBook));
      list.closest('section').hidden = entries.length === 0;
    }
    if (current.childElementCount || finished.childElementCount) readingStatus.hidden = true;
    else readingStatus.textContent = 'No books logged yet.';
  })
  .catch(error => {
    readingStatus.textContent = 'The reading log is temporarily unavailable.';
    if (location.hostname.endsWith('.pages.dev') && /^[a-z-]+(?:-\d{3})?$/.test(error.message)) {
      readingStatus.append(` (${error.message})`);
    }
  });
