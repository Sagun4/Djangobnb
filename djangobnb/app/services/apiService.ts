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

export const getCachedAccessToken = async (): Promise<string | null> => {
    // Never share module-level cache across requests on the server
    if (typeof window === 'undefined') {
        return (await getAccessToken()) ?? null;
    }

    if (cachedClientToken !== undefined && Date.now() < cachedClientTokenExpiry) {
        return cachedClientToken;
    }

    if (!pendingTokenPromise) {
        pendingTokenPromise = getAccessToken()
            .then((token) => {
                const normalized = token || null;
                cachedClientToken = normalized;
                cachedClientTokenExpiry = normalized
                    ? decodeTokenExpMs(normalized)
                    : Date.now() + 60_000;
                return normalized;
            })
            .finally(() => {
                pendingTokenPromise = null;
            });
    }

    return pendingTokenPromise;
};

export const getApiHost = () => {
    const host = process.env.NEXT_PUBLIC_API_HOST || 'http://127.0.0.1:8000';
    if (typeof window === 'undefined') {
        return host;
    }
    if (host.startsWith('http://') && window.location.protocol === 'https:') {
        return '';
    }
    return host;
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

export const formatImageUrl = (url: string | null | undefined, width = 800) => {
    if (!url) return null;
    if (url.startsWith('https://')) {
        return optimizeCloudinaryUrl(url, width);
    }
    if (url.startsWith('http://')) {
        if (typeof window === 'undefined' || window.location.protocol === 'https:') {
            return url.replace(/^http:\/\/[^\/]+/, '');
        }
        return url;
    }
    const host = process.env.NEXT_PUBLIC_API_HOST || 'http://127.0.0.1:8000';
    if (typeof window !== 'undefined' && host.startsWith('http://') && window.location.protocol === 'https:') {
        return url;
    }
    return `${host}${url}`;
};

type ApiResponse = Record<string, unknown>;

const apiService = {
    get: async function <T = ApiResponse>(url: string): Promise<T> {
        const token = await getCachedAccessToken();
        const headers: Record<string, string> = {
            "Accept": "application/json",
            "Content-Type": "application/json",
        };
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(`${getApiHost()}${url}`, {
            method: "GET",
            headers,
        });

        return response.json().catch(() => {
            throw new Error('API returned invalid JSON');
        }) as Promise<T>;
    },

    post: async function <T = ApiResponse>(url: string, data?: BodyInit | null): Promise<T> {
        const token = await getCachedAccessToken();
        const headers: Record<string, string> = {};
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(`${getApiHost()}${url}`, {
            method: "POST",
            body: data ?? undefined,
            headers,
        });

        return response.json().catch(() => {
            throw new Error('API returned invalid JSON');
        }) as Promise<T>;
    },

    postWithoutToken: async function <T = ApiResponse>(url: string, data: BodyInit): Promise<T> {
        const response = await fetch(`${getApiHost()}${url}`, {
            method: "POST",
            body: data,
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json",
            },
        });

        return response.json().catch(() => {
            throw new Error('API returned invalid JSON');
        }) as Promise<T>;
    }
};

export default apiService;
