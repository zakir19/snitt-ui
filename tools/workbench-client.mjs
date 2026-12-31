import { request as send } from 'node:http';

function ask(path, body) {
  return new Promise((resolve, reject) => {
    const call = send({ host: '127.0.0.1', port: 4871, path, method: 'POST' }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => (text += chunk));
      response.on('error', reject);
      response.on('end', () => {
        const result = JSON.parse(text);
        if (response.statusCode === 200) resolve(result);
        else reject(new Error(result.error));
      });
    });
    call.on('error', reject);
    call.end(JSON.stringify(body));
  });
}

/** The server went away while we waited, which is what a restart looks like from here. */
const GONE = new Set(['ECONNREFUSED', 'ECONNRESET']);

/**
 * Asks the workbench for something and waits, however long the queue is. This
 * is not `fetch`, because that gives up after five minutes without an answer.
 * When the workbench restarts, the question is asked again.
 */
export async function request(path, body = {}) {
  for (let tries = 0; ; tries += 1) {
    try {
      return await ask(path, body);
    } catch (error) {
      if (!GONE.has(error.code)) throw error;
      if (tries >= 15) throw new Error('The workbench is not running. Start it with: pnpm workbench', { cause: error });
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}
