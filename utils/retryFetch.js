import fetch from 'node-fetch';
import { cacheGet, cacheSet } from './cache.js';

export async function retryFetch(url, options = {}, retries = 3, backoff = 1000) {
  if (cacheGet(`block:${url}`)) {
    throw new Error(`Blocked by rate-limit, please retry later: ${url}`);
  }
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await fetch(url, options);
      const rem = res.headers.get('ratelimit-remaining');
      const reset = res.headers.get('ratelimit-reset');
      if (rem === '0' && reset) {
        const ttl = parseInt(reset, 10) * 1000;
        cacheSet(`block:${url}`, true, ttl);
        throw new Error(`Rate limit reached, retry after ${reset}s`);
      }
      if (res.ok) return res;
      if (![502, 403].includes(res.status) || attempt === retries - 1) return res;
      await new Promise(r => setTimeout(r, backoff * Math.pow(2, attempt)));
    } catch (err) {
      if (attempt === retries - 1) throw err;
      await new Promise(r => setTimeout(r, backoff * Math.pow(2, attempt)));
    }
  }
  return fetch(url, options);
}
