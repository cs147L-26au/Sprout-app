import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

// Resolve relative to this module, independent of the shell's working directory.
try {
  loadEnvFile(fileURLToPath(new URL('./.env', import.meta.url)));
} catch (error) {
  if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') throw error;
}

const geoapifyApiKey = process.env.GEOAPIFY_API_KEY?.trim();
if (!geoapifyApiKey) {
  throw new Error('Set GEOAPIFY_API_KEY in server/.env or the server environment.');
}

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

// Server modules only: never import this config into src/ or serialize it.
export const config = Object.freeze({
  geoapifyApiKey,
  port,
  host: process.env.HOST?.trim() || '127.0.0.1',
});
