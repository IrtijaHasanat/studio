// This is a server-side in-memory store.
// DO NOT import or use this on the client.

export type ApiKey = {
  key: string;
  masked: string;
  healthy: boolean;
  lastError: string | null;
  lastChecked: Date;
};

// Use a global symbol to store keys, preventing them from being cleared on hot reloads in dev
const globalForKeys = global as unknown as { apiKeys: ApiKey[] | undefined };

if (!globalForKeys.apiKeys) {
    globalForKeys.apiKeys = [];
}

const keys: ApiKey[] = globalForKeys.apiKeys;

const HEALTH_CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

function maskKey(key: string): string {
  if (key.length <= 8) {
    return '...';
  }
  return `${key.substring(0, 4)}...${key.substring(key.length - 4)}`;
}

async function checkHealth(key: string): Promise<{ healthy: boolean; error: string | null }> {
  try {
    // This is a lightweight call to check if the key is valid.
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
    
    if (response.status === 400) {
        return { healthy: false, error: 'Invalid key format.' };
    }
    if (response.status === 403) {
        return { healthy: false, error: 'Permission denied.' };
    }
    if (response.status === 429) {
        return { healthy: false, error: 'Rate limited.' };
    }
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return { healthy: false, error: errorData.error?.message || `HTTP ${response.status}` };
    }
    
    return { healthy: true, error: null };
  } catch (e: any) {
    return { healthy: false, error: 'Network error' };
  }
}

export async function addApiKey(key: string): Promise<{success: boolean, message: string}> {
  if (!key) {
    return { success: false, message: 'API key is empty.' };
  }
  if (keys.some(k => k.key === key)) {
    return { success: false, message: 'API key already exists.' };
  }
  const { healthy, error } = await checkHealth(key);
  if (!healthy) {
    return { success: false, message: `Invalid key: ${error}` };
  }
  keys.push({
    key,
    masked: maskKey(key),
    healthy,
    lastError: error,
    lastChecked: new Date(),
  });
  return { success: true, message: 'API key added successfully.' };
}

export async function getApiKeys(): Promise<Omit<ApiKey, 'key' | 'lastChecked'> & { lastChecked: string }[]> {
  const now = new Date();
  // check keys that haven't been checked recently
  for (const k of keys) {
    if (now.getTime() - k.lastChecked.getTime() > HEALTH_CHECK_INTERVAL_MS) {
      const { healthy, error } = await checkHealth(k.key);
      k.healthy = healthy;
      k.lastError = error;
      k.lastChecked = now;
    }
  }
  return keys.map(({ key, ...rest }) => ({...rest, lastChecked: rest.lastChecked.toISOString()}));
}

export function getHealthyKeys(): string[] {
    return keys.filter(k => k.healthy).map(k => k.key);
}

export async function testAllKeys(): Promise<void> {
    const now = new Date();
    for (const k of keys) {
        const { healthy, error } = await checkHealth(k.key);
        k.healthy = healthy;
        k.lastError = error;
        k.lastChecked = now;
    }
}
