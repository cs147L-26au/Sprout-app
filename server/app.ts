import { createServer } from 'node:http';
import { parseRestaurantFilters, filterRestaurants, InvalidRestaurantQuery } from './restaurantFilters.ts';
import { RestaurantProviderError, type RestaurantList } from './restaurants.ts';

// Routes only: restaurant fetching and caching live in restaurants.ts.
export function createApp({ getRestaurants }: { getRestaurants: () => Promise<RestaurantList> }) {
  return createServer(async (request, response) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    const send = (status: number, body: unknown) => {
      response.writeHead(status);
      response.end(JSON.stringify(body));
    };
    const path = request.url?.split('?')[0];

    //error case handling for invalid url linkes
    if (path !== '/health' && path !== '/restaurants') {
      send(404, { error: 'Not found' });
      return;
    }

    //error case handling for non-get methods
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET');
      send(405, { error: 'Method not allowed' });
      return;
    }
    if (path === '/health') {
      send(200, { status: 'ok' });
      return;
    }
    try {
      const params = new URLSearchParams(request.url?.split('?').slice(1).join('?') ?? '');
      const filters = parseRestaurantFilters(params);
      send(200, filterRestaurants(await getRestaurants(), filters));
    } catch (error) {
      if (error instanceof InvalidRestaurantQuery) {
        send(400, { error: error.message });
      } else if (error instanceof RestaurantProviderError) {
        send(502, { error: error.message });
      } else {
        send(500, { error: 'Unable to load restaurants.' });
      }
    }
  });
}
