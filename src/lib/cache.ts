/**
 * Caching utilities for API responses
 * Uses localStorage for fast access with optional Firestore fallback
 */

// Cache configuration
const CACHE_VERSION = '1.0';
const CACHE_EXPIRY_DAYS = 7; // Cache expires after 7 days
const MAX_CACHE_SIZE = 50; // Maximum number of cached items

interface CacheItem<T> {
  data: T;
  timestamp: number;
  version: string;
}

/**
 * Generate cache key from ingredients/query
 */
export function generateCacheKey(prefix: string, data: string): string {
  // Simple hash function for cache key
  let hash = 0;
  const str = `${prefix}-${data}`;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return `cache-${prefix}-${Math.abs(hash)}`;
}

/**
 * Get cached data (works on both client and server)
 * On server, returns null (server-side caching would need different implementation)
 */
export function getCachedData<T>(key: string): T | null {
  // Server-side: return null (can't use localStorage on server)
  if (typeof window === 'undefined') return null;
  
  try {
    const cached = localStorage.getItem(key);
    if (!cached) return null;
    
    const item: CacheItem<T> = JSON.parse(cached);
    
    // Check version
    if (item.version !== CACHE_VERSION) {
      localStorage.removeItem(key);
      return null;
    }
    
    // Check expiry
    const ageInDays = (Date.now() - item.timestamp) / (1000 * 60 * 60 * 24);
    if (ageInDays > CACHE_EXPIRY_DAYS) {
      localStorage.removeItem(key);
      return null;
    }
    
    return item.data;
  } catch (error) {
    console.error('Error reading cache:', error);
    return null;
  }
}

/**
 * Set cached data
 */
export function setCachedData<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  
  try {
    // Clean old cache if needed
    cleanOldCache();
    
    const item: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      version: CACHE_VERSION,
    };
    
    localStorage.setItem(key, JSON.stringify(item));
  } catch (error) {
    console.error('Error writing cache:', error);
    // If storage is full, try to clean and retry
    try {
      cleanOldCache(true);
      localStorage.setItem(key, JSON.stringify({
        data,
        timestamp: Date.now(),
        version: CACHE_VERSION,
      }));
    } catch (retryError) {
      console.error('Cache write failed after cleanup:', retryError);
    }
  }
}

/**
 * Clean old cache entries
 */
function cleanOldCache(aggressive = false): void {
  if (typeof window === 'undefined') return;
  
  try {
    const keys: Array<{ key: string; timestamp: number }> = [];
    
    // Collect all cache keys
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('cache-')) {
        try {
          const item = JSON.parse(localStorage.getItem(key) || '{}');
          if (item.timestamp) {
            keys.push({ key, timestamp: item.timestamp });
          }
        } catch {
          // Invalid cache entry, remove it
          localStorage.removeItem(key);
        }
      }
    }
    
    // Sort by timestamp (oldest first)
    keys.sort((a, b) => a.timestamp - b.timestamp);
    
    // Remove oldest entries if over limit
    if (keys.length > MAX_CACHE_SIZE || aggressive) {
      const toRemove = aggressive 
        ? keys.length - Math.floor(MAX_CACHE_SIZE * 0.5) // Remove 50% if aggressive
        : keys.length - MAX_CACHE_SIZE;
      
      for (let i = 0; i < toRemove; i++) {
        localStorage.removeItem(keys[i].key);
      }
    }
    
    // Also remove expired entries
    const now = Date.now();
    keys.forEach(({ key, timestamp }) => {
      const ageInDays = (now - timestamp) / (1000 * 60 * 60 * 24);
      if (ageInDays > CACHE_EXPIRY_DAYS) {
        localStorage.removeItem(key);
      }
    });
  } catch (error) {
    console.error('Error cleaning cache:', error);
  }
}

/**
 * Clear all cache
 */
export function clearCache(): void {
  if (typeof window === 'undefined') return;
  
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('cache-')) {
      keys.push(key);
    }
  }
  keys.forEach(key => localStorage.removeItem(key));
}

