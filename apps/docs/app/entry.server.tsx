import { renderToReadableStream } from 'react-dom/server';
import { ServerRouter, type EntryContext } from 'react-router';

/**
 * Pages are only ever rendered at build time, so wait until everything is
 * there. That puts the examples into the page itself, for people without
 * JavaScript and for search engines.
 */
export default async function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  context: EntryContext,
): Promise<Response> {
  let code = status;
  const stream = await renderToReadableStream(<ServerRouter context={context} url={request.url} />, {
    // Otherwise React moves large parts to the end, where only a script can put them in their place.
    progressiveChunkSize: Number.POSITIVE_INFINITY,
    onError(error) {
      code = 500;
      console.error(error);
    },
  });
  await stream.allReady;
  headers.set('Content-Type', 'text/html; charset=utf-8');
  return new Response(stream, { status: code, headers });
}
