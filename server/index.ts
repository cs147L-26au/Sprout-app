import { config } from './config.ts';
import { createApp } from './app.ts';
import { createRestaurantService } from './restaurants.ts';

// Keep startup separate so tests can run the routes without loading the real API key.
const server = createApp({
  getRestaurants: createRestaurantService({ apiKey: config.geoapifyApiKey }),
});

server.on('error', (error) => {
  // Log only the error code, never request/config objects containing credentials.
  console.error(`Backend failed to start (${'code' in error ? error.code : 'UNKNOWN'}).`);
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
