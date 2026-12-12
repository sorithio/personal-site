// Set BOOKS_SHEET_ID and BOOKS_TAB in the Apps Script project properties.
function doGet() {
  const properties = PropertiesService.getScriptProperties();
  const sheet = SpreadsheetApp.openById(properties.getProperty('BOOKS_SHEET_ID'))
    .getSheetByName(properties.getProperty('BOOKS_TAB'));
  const lastRow = sheet.getLastRow();
  const rows = lastRow ? sheet.getRange(1, 1, lastRow, 6).getDisplayValues() : [];
  const expected = ['title', 'author', 'started', 'finished', 'rating', 'review'];
  const headers = rows.shift() || [];
  if (!expected.every((name, index) => String(headers[index]).trim().toLowerCase() === name)) {
    throw new Error('Unexpected reading sheet headers');
  }

  const books = rows.flatMap(([title, author, started, finished, rating, review]) => {
    if (!title) return [];
    return [{
      title: String(title).trim(),
      author: String(author).trim(),
      started: bookDate_(started),
      finished: bookDate_(finished),
      rating: String(rating).trim(),
      review: String(review).trim()
    }];
  });

  return ContentService.createTextOutput(JSON.stringify({ books }))
    .setMimeType(ContentService.MimeType.JSON);
}

function bookDate_(value) {
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (!match) return '';
  const [, month, day, year] = match;
  return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
}
