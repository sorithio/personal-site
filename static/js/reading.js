const readingLog = document.querySelector('[data-reading-log]');
const readingStatus = document.getElementById('reading-status');
const current = document.getElementById('reading-current');
const finished = document.getElementById('reading-finished');
const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC'
});

function addBookDate(row, date) {
  const cell = row.insertCell();
  if (!date) return;
  const time = document.createElement('time');
  time.dateTime = date;
  time.textContent = dateFormat.format(new Date(`${date}T00:00:00Z`));
  cell.append(time);
}

function renderBook(table, book, index, showFinished) {
  const row = table.insertRow();
  const title = document.createElement('th');
  title.scope = 'row';
  title.className = 'reading-title';
  const name = document.createElement('strong');
  name.textContent = book.title;
  title.append(name);
  if (book.author) {
    const author = document.createElement('small');
    author.className = 'reading-author';
    author.textContent = book.author;
    title.append(author);
  }
  row.append(title);

  addBookDate(row, book.started);
  if (showFinished) addBookDate(row, book.finished);
  row.insertCell().textContent = book.rating ? `${book.rating}/5` : '';
  const reviewCell = row.insertCell();
  if (!book.review) return;

  const reviewRow = table.insertRow();
  reviewRow.id = `${table.id}-review-${index}`;
  reviewRow.hidden = true;
  const reviewText = reviewRow.insertCell();
  reviewText.colSpan = row.cells.length;
  reviewText.className = 'reading-review';
  reviewText.textContent = book.review;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'reading-review-button';
  button.setAttribute('aria-controls', reviewRow.id);
  const updateReviewButton = () => {
    const action = reviewRow.hidden ? 'Read review' : 'Hide review';
    button.textContent = action;
    button.setAttribute('aria-label', `${action} for ${book.title}`);
    button.setAttribute('aria-expanded', String(!reviewRow.hidden));
  };
  updateReviewButton();
  button.addEventListener('click', () => {
    reviewRow.hidden = !reviewRow.hidden;
    updateReviewButton();
  });
  reviewCell.append(button);
}

fetch(readingLog.dataset.readingLog)
  .then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.reason || 'feed-unavailable');
    return data;
  })
  .then(({ books }) => {
    for (const [table, entries, date] of [
      [current, books.filter(book => book.started && !book.finished), 'started'],
      [finished, books.filter(book => book.finished), 'finished']
    ]) {
      entries.sort((a, b) => b[date].localeCompare(a[date]));
      entries.forEach((book, index) => renderBook(table, book, index, date === 'finished'));
      table.closest('section').hidden = entries.length === 0;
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
