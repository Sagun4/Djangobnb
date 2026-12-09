'use server';

import { cookies } from 'next/headers';

const API_HOST = process.env.NEXT_PUBLIC_API_HOST || 'http://127.0.0.1:8000';

const cookieBaseOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
};

export async function handleRefresh() {
    const refreshToken = await getRefreshToken();

    if (!refreshToken) {
        return null;
    }

    const cookieStore = await cookies();

    try {
        const response = await fetch(`${API_HOST}/api/auth/token/refresh/`, {
            method: 'POST',
            body: JSON.stringify({
                refresh: refreshToken,
            }),
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
        });

        if (response.status === 401 || response.status === 400) {
            await resetAuthCookies();
            return null;
        }

        if (!response.ok) {
            return null;
        }

        const json = await response.json();

        if (json.access) {
            try {
                cookieStore.set('session_access_token', json.access, {
                    ...cookieBaseOptions,
                    maxAge: 60 * 60, // 60 minutes
                });
            } catch {
                // Cookies cannot be modified during Server Component render
            }

            return json.access as string;
        }

        await resetAuthCookies();
        return null;
    } catch {
        // Do not wipe valid cookies on transient network failure
        return null;
    }
}

export async function handleLogin(userId: string, accessToken: string, refreshToken: string) {
    const cookieStore = await cookies();

    cookieStore.set('session_userid', userId, {
        ...cookieBaseOptions,
        maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    cookieStore.set('session_access_token', accessToken, {
        ...cookieBaseOptions,
        maxAge: 60 * 60, // 60 minutes
    });

    cookieStore.set('session_refresh_token', refreshToken, {
        ...cookieBaseOptions,
        maxAge: 60 * 60 * 24 * 7, // 7 days
    });
}

export async function resetAuthCookies() {
    try {
        const cookieStore = await cookies();

        for (const name of ['session_userid', 'session_access_token', 'session_refresh_token']) {
            cookieStore.set(name, '', {
                ...cookieBaseOptions,
                maxAge: 0,
            });
        }
    } catch {
        // Cookies cannot be modified during Server Component render
    }
}

export async function getUserId() {
    const cookieStore = await cookies();
    const userId = cookieStore.get('session_userid')?.value;
    return userId ? userId : null;
}

export async function getAccessToken() {
    const cookieStore = await cookies();
    let accessToken = cookieStore.get('session_access_token')?.value;

    if (accessToken) {
        try {
            const parts = accessToken.split('.');
            if (parts.length === 3) {
                const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8'));
                const exp = payload.exp;
                const now = Math.floor(Date.now() / 1000);
                // If token expires in less than 15 seconds, refresh proactively
                if (exp && exp - now < 15) {
                    accessToken = undefined;
                }
            } else {
                accessToken = undefined;
            }
        } catch {
            accessToken = undefined;
        }
    }

    if (!accessToken) {
        accessToken = (await handleRefresh()) ?? undefined;
    }
    return accessToken ?? null;
}

export async function getRefreshToken() {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('session_refresh_token')?.value;
    return refreshToken || null;
}
