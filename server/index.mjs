import { createServer } from 'node:http';
import { config } from './config.mjs';

const server = createServer((request, response) => {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');

  if (request.url?.split('?')[0] === '/health') {
    if (request.method !== 'GET') {
      response.writeHead(405, { Allow: 'GET' });
      response.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }
    response.writeHead(200);
    response.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  response.writeHead(404);
  response.end(JSON.stringify({ error: 'Not found' }));
});

server.on('error', (error) => {
  // Log only the error code, never request/config objects containing credentials.
  console.error(`Backend failed to start (${error.code ?? 'UNKNOWN'}).`);
  process.exitCode = 1;
});

server.listen(config.port, config.host, () => {
  console.log(`Sprout backend listening on http://${config.host}:${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close();
    server.closeAllConnections();
  });
}
