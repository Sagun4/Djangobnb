import { getAccessToken } from "@/app/lib/actions";

let cachedClientToken: string | null | undefined = undefined;
let cachedClientTokenExpiry = 0;
let pendingTokenPromise: Promise<string | null> | null = null;

function decodeTokenExpMs(token: string): number {
    try {
        const parts = token.split('.');
        if (parts.length === 3) {
            const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            const payload = JSON.parse(atob(base64));
            if (payload.exp) {
                return payload.exp * 1000 - 30_000; // refresh 30s before expiry
            }
        }
    } catch {
        // fallback TTL below
    }
    return Date.now() + 5 * 60_000;
}

export const clearCachedAccessToken = () => {
    cachedClientToken = undefined;
    cachedClientTokenExpiry = 0;
    pendingTokenPromise = null;
};

export const getCachedAccessToken = async (forceRefresh = false): Promise<string | null> => {
    // Never share module-level cache across requests on the server
    if (typeof window === 'undefined') {
        return (await getAccessToken()) ?? null;
    }

    if (!forceRefresh && cachedClientToken !== undefined && Date.now() < cachedClientTokenExpiry) {
        return cachedClientToken;
    }

    if (forceRefresh) {
        clearCachedAccessToken();
    }

    if (!pendingTokenPromise) {
        pendingTokenPromise = getAccessToken()
            .then((token) => {
                const normalized = token || null;
                cachedClientToken = normalized;
                cachedClientTokenExpiry = normalized
                    ? decodeTokenExpMs(normalized)
                    : Date.now() + 30_000;
                return normalized;
            })
            .finally(() => {
                pendingTokenPromise = null;
            });
    }

    return pendingTokenPromise;
};

export const getApiHost = () => {
    const host = (process.env.NEXT_PUBLIC_API_HOST || 'http://127.0.0.1:8000').replace(/\/$/, '');
    if (typeof window === 'undefined') {
        return host;
    }
    if (host.startsWith('http://') && window.location.protocol === 'https:') {
        return '';
    }
    return host;
};

export const getWebSocketHost = () => {
    const host = (process.env.NEXT_PUBLIC_API_HOST || 'http://127.0.0.1:8000').replace(/\/$/, '');
    if (typeof window !== 'undefined' && window.location.protocol === 'https:' && host.startsWith('http://')) {
        return `wss://${window.location.host}`;
    }
    return host.replace(/^http/, 'ws');
};

const optimizeCloudinaryUrl = (url: string, width: number) => {
    if (
        url.includes('res.cloudinary.com') &&
        url.includes('/image/upload/') &&
        !url.includes('/image/upload/f_auto')
    ) {
        return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
    }
    return url;
};

export const formatImageUrl = (url: string | null | undefined, width = 800): string | null => {
    if (!url) return null;
    if (url.startsWith('blob:') || url.startsWith('data:')) {
        return url;
    }
    if (url.startsWith('https://')) {
        return optimizeCloudinaryUrl(url, width);
    }
    if (url.startsWith('http://')) {
        // Use Next.js /media/* rewrite consistently across SSR and Client to avoid hydration mismatches & mixed content
        const mediaMatch = url.match(/^http:\/\/[^/]+(\/media\/.*)$/);
        if (mediaMatch) {
            return mediaMatch[1];
        }
        return url;
    }
    if (url.startsWith('/')) {
        return url;
    }
    return `/${url}`;
};

type ApiResponse = Record<string, unknown>;

async function requestWithAuth<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    url: string,
    data?: BodyInit | null,
    retried = false
): Promise<T> {
    const token = await getCachedAccessToken(retried);
    const headers: Record<string, string> = {
        Accept: 'application/json',
    };

    if (typeof data === 'string') {
        headers['Content-Type'] = 'application/json';
    } else if (method === 'GET' || method === 'DELETE') {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${getApiHost()}${url}`, {
        method,
        body: method === 'GET' ? undefined : (data ?? undefined),
        headers,
    });

    if (response.status === 401 && !retried && typeof window !== 'undefined' && token) {
        clearCachedAccessToken();
        return requestWithAuth<T>(method, url, data, true);
    }

    if (response.status === 204) {
        return { success: true } as T;
    }

    return response.json().catch(() => {
        throw new Error(`API returned invalid JSON (HTTP ${response.status})`);
    }) as Promise<T>;
}

const apiService = {
    get: async function <T = ApiResponse>(url: string): Promise<T> {
        return requestWithAuth<T>('GET', url);
    },

    post: async function <T = ApiResponse>(url: string, data?: BodyInit | null): Promise<T> {
        return requestWithAuth<T>('POST', url, data);
    },

    patch: async function <T = ApiResponse>(url: string, data?: BodyInit | null): Promise<T> {
        return requestWithAuth<T>('PATCH', url, data);
    },

    delete: async function <T = ApiResponse>(url: string): Promise<T> {
        return requestWithAuth<T>('DELETE', url);
    },

    postWithoutToken: async function <T = ApiResponse>(url: string, data: BodyInit): Promise<T> {
        const response = await fetch(`${getApiHost()}${url}`, {
            method: 'POST',
            body: data,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
        });

        return response.json().catch(() => {
            throw new Error(`API returned invalid JSON (HTTP ${response.status})`);
        }) as Promise<T>;
    },
};

export default apiService;
