export const N8N_URL_STORAGE_KEY = 'careeros_n8n_url';
export const N8N_MODE_STORAGE_KEY = 'careeros_n8n_mode';
export const N8N_CONNECTED_STORAGE_KEY = 'careeros_n8n_connected';

export type BackendMode = 'demo' | 'live';
export type ConnectionStatus = 'idle' | 'connected' | 'error';

export type N8nEventType =
  | 'PING'
  | 'DISCOVER_DIAGNOSTIC'
  | 'SHIP_PROJECT'
  | 'AUDIT_REPO'
  | 'SYNC_OPPORTUNITIES'
  | 'AGENT_CHAT';

export interface N8nResponse {
  ok: boolean;
  status: number;
  statusText: string;
  data: Record<string, unknown>;
  error?: string;
}

export function loadN8nConfig(): {
  url: string;
  mode: BackendMode;
  status: ConnectionStatus;
} {
  try {
    const url = localStorage.getItem(N8N_URL_STORAGE_KEY) || '';
    const savedMode = localStorage.getItem(N8N_MODE_STORAGE_KEY);
    const mode: BackendMode = savedMode === 'live' ? 'live' : 'demo';
    const wasConnected = localStorage.getItem(N8N_CONNECTED_STORAGE_KEY) === 'true';
    const status: ConnectionStatus =
      mode === 'live' && url.trim() && wasConnected ? 'connected' : 'idle';
    return { url, mode, status };
  } catch {
    return { url: '', mode: 'demo', status: 'idle' };
  }
}

export function saveN8nConfig(url: string, mode: BackendMode, connected?: boolean) {
  try {
    localStorage.setItem(N8N_URL_STORAGE_KEY, url.trim());
    localStorage.setItem(N8N_MODE_STORAGE_KEY, mode);
    if (typeof connected === 'boolean') {
      localStorage.setItem(N8N_CONNECTED_STORAGE_KEY, String(connected));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeJsonBody(rawText: string): Record<string, unknown> {
  if (!rawText) return {};
  try {
    const parsed = JSON.parse(rawText);
    if (Array.isArray(parsed)) {
      return { items: parsed };
    }
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, unknown>;
    }
    return { value: parsed };
  } catch {
    return { message: rawText };
  }
}

export async function postToN8nWebhook(
  webhookUrl: string,
  eventType: N8nEventType,
  payload: Record<string, unknown> = {}
): Promise<N8nResponse> {
  const cleanUrl = webhookUrl.trim();
  if (!cleanUrl) {
    return {
      ok: false,
      status: 0,
      statusText: 'Missing URL',
      data: {},
      error: 'No n8n Production Webhook URL is configured.',
    };
  }

  const body = {
    event_type: eventType,
    timestamp: new Date().toISOString(),
    ...payload,
  };

  // Attempt direct browser POST first; fall back to Express proxy if blocked by browser CORS
  try {
    const directRes = await fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });

    const rawText = await directRes.text();
    const data = normalizeJsonBody(rawText);

    return {
      ok: directRes.ok,
      status: directRes.status,
      statusText: directRes.statusText || (directRes.ok ? 'OK' : 'Error'),
      data,
      error: directRes.ok
        ? undefined
        : (typeof data.message === 'string' && data.message) ||
          `HTTP ${directRes.status} ${directRes.statusText}`,
    };
  } catch {
    // Direct fetch failed (likely CORS or network); relay through /api/n8n/proxy
    try {
      const proxyRes = await fetch('/api/n8n/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleanUrl, payload: body }),
      });

      const proxyJson = (await proxyRes.json()) as {
        ok?: boolean;
        status?: number;
        statusText?: string;
        data?: unknown;
        error?: string;
      };

      if (!proxyRes.ok) {
        return {
          ok: false,
          status: proxyRes.status,
          statusText: 'Proxy Error',
          data: {},
          error: proxyJson.error || `Request failed (${proxyRes.status})`,
        };
      }

      const ok = Boolean(proxyJson.ok);
      const status = proxyJson.status ?? (ok ? 200 : 500);
      const statusText = proxyJson.statusText || (ok ? 'OK' : 'Error');
      const data =
        proxyJson.data && typeof proxyJson.data === 'object' && !Array.isArray(proxyJson.data)
          ? (proxyJson.data as Record<string, unknown>)
          : Array.isArray(proxyJson.data)
          ? { items: proxyJson.data }
          : {};

      return {
        ok,
        status,
        statusText,
        data,
        error: ok
          ? undefined
          : (typeof data.message === 'string' && data.message) ||
            `HTTP ${status} ${statusText}`,
      };
    } catch (err: unknown) {
      return {
        ok: false,
        status: 0,
        statusText: 'Network Error',
        data: {},
        error: err instanceof Error ? err.message : 'Unable to reach n8n webhook.',
      };
    }
  }
}
