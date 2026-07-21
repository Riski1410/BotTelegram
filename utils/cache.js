// Simple in-memory cache with TTL
const cache = new Map();

export function cacheGet(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  const { value, expiresAt } = entry;
  if (Date.now() > expiresAt) {
    cache.delete(key);
    return null;
  }
  return value;
}

export function cacheSet(key, value, ttl = 600000) {
  cache.set(key, { value, expiresAt: Date.now() + ttl });
}
