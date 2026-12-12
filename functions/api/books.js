export async function onRequestGet({ env }) {
  try {
    const url = new URL(env.BOOKS_FEED_URL);
    if (url.origin !== 'https://script.google.com' || !/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname)) {
      throw new Error('Invalid reading feed URL');
    }
    const upstream = await fetch(url);
    if (!upstream.ok) throw new Error('Reading feed failed');
    const { books } = await upstream.json();
    if (!Array.isArray(books)) throw new Error('Invalid reading feed');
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
    return Response.json({ error: 'Reading log unavailable' }, { status: 503 });
  }
}
