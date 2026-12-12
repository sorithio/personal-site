function unavailable(reason) {
  return Response.json({ error: 'Reading log unavailable', reason }, {
    status: 503,
    headers: { 'Cache-Control': 'no-store' }
  });
}

export async function onRequestGet({ env }) {
  const setting = env.BOOKS_FEED_URL?.trim();
  if (!setting) return unavailable('missing-feed-url');

  let url;
  try {
    url = new URL(setting);
  } catch {
    return unavailable('invalid-feed-url');
  }
  if (url.origin !== 'https://script.google.com' || !/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname)) {
    return unavailable('invalid-feed-url');
  }

  let upstream;
  try {
    upstream = await fetch(url);
  } catch {
    return unavailable('feed-request-failed');
  }
  if (!upstream.ok) return unavailable(`feed-http-${upstream.status}`);

  try {
    const { books } = await upstream.json();
    if (!Array.isArray(books)) return unavailable('invalid-feed-response');
    const publicBooks = books
      .filter(book => typeof book?.title === 'string' && book.title.trim())
      .map(({ title, author, started, finished, rating, review }) => ({
        title, author, started, finished, rating, review
      }))
      .filter(book => book.started || book.finished);
    return Response.json({ books: publicBooks }, {
      headers: { 'Cache-Control': 'public, max-age=300' }
    });
  } catch {
    return unavailable('invalid-feed-response');
  }
}
