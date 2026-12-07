'use server';

import { cookies } from 'next/headers';

export async function handleRefresh() {
    const refreshToken = await getRefreshToken();

    if (!refreshToken) {
        return null;
    }

    const cookieStore = await cookies();

    try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_HOST}/api/auth/token/refresh/`, {
            method: 'POST',
            body: JSON.stringify({
                refresh: refreshToken
            }),
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });

        const json = await response.json();

        if (json.access) {
            try {
                cookieStore.set('session_access_token', json.access, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    maxAge: 60 * 60, // 60 minutes
                    path: '/'
                });
            } catch {
                // Cookies cannot be modified during Server Component render
            }

            return json.access;
        } else {
            await resetAuthCookies();
            return null;
        }
    } catch {
        await resetAuthCookies();
        return null;
    }
}

export async function handleLogin(userId: string, accessToken: string, refreshToken: string) {
    const cookieStore = await cookies();

    cookieStore.set('session_userid', userId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 7, // One week
        path: '/'
    });

    cookieStore.set('session_access_token', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60, // 60 minutes
        path: '/'
    });

    cookieStore.set('session_refresh_token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 7, // One week
        path: '/'
    });
}

export async function resetAuthCookies() {
    try {
        const cookieStore = await cookies();

        cookieStore.set('session_userid', '');
        cookieStore.set('session_access_token', '');
        cookieStore.set('session_refresh_token', '');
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
                const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf-8'));
                const exp = payload.exp;
                const now = Math.floor(Date.now() / 1000);
                // If token expires in less than 10 seconds, force a refresh
                if (exp && exp - now < 10) {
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
        accessToken = await handleRefresh();
    }
    return accessToken;
}

export async function getRefreshToken() {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('session_refresh_token')?.value;
    return refreshToken;
}
