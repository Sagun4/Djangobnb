'use client';

import { useEffect, useRef, useState } from "react";
import { handleLogin } from "@/app/lib/actions";
import apiService, { clearCachedAccessToken, getApiHost } from "@/app/services/apiService";

interface GoogleCredentialResponse {
    credential?: string;
}

interface GoogleAccountsId {
    initialize: (config: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
        context?: "signin" | "signup" | "use";
        ux_mode?: "popup" | "redirect";
    }) => void;
    renderButton: (
        parent: HTMLElement,
        options: {
            type?: "standard" | "icon";
            theme?: "outline" | "filled_blue" | "filled_black";
            size?: "large" | "medium" | "small";
            text?: "signin_with" | "signup_with" | "continue_with" | "signin";
            shape?: "rectangular" | "pill" | "circle" | "square";
            logo_alignment?: "left" | "center";
            width?: number;
            locale?: string;
        }
    ) => void;
}

declare global {
    interface Window {
        google?: {
            accounts?: {
                id?: GoogleAccountsId;
            };
        };
    }
}

interface GoogleAuthResponse {
    access?: string;
    refresh?: string;
    user?: { pk: string };
    error?: string;
}

interface GoogleConfigResponse {
    client_id?: string;
    configured?: boolean;
}

interface GoogleAuthButtonProps {
    mode: "login" | "signup";
    onSuccess: () => void;
    onError: (message: string) => void;
}

let gsiScriptPromise: Promise<void> | null = null;
let cachedBackendClientId: string | null | undefined = undefined;
let pendingConfigPromise: Promise<string | null> | null = null;

function loadGsiScript(): Promise<void> {
    if (typeof window === "undefined") {
        return Promise.resolve();
    }
    if (window.google?.accounts?.id) {
        return Promise.resolve();
    }
    if (!gsiScriptPromise) {
        gsiScriptPromise = new Promise((resolve, reject) => {
            const scriptUrl = "https://accounts.google.com/gsi/client?hl=en";
            const existing = document.querySelector<HTMLScriptElement>(
                'script[src^="https://accounts.google.com/gsi/client"]'
            );
            if (existing) {
                existing.addEventListener("load", () => resolve(), { once: true });
                existing.addEventListener("error", () => reject(new Error("Failed to load Google script")), { once: true });
                return;
            }
            const script = document.createElement("script");
            script.src = scriptUrl;
            script.async = true;
            script.defer = true;
            script.onload = () => resolve();
            script.onerror = () => {
                gsiScriptPromise = null;
                reject(new Error("Failed to load Google Identity Services"));
            };
            document.head.appendChild(script);
        });
    }
    return gsiScriptPromise;
}

async function resolveGoogleClientId(): Promise<string | null> {
    const envClientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();
    if (envClientId) {
        return envClientId;
    }

    if (cachedBackendClientId !== undefined) {
        return cachedBackendClientId;
    }

    if (!pendingConfigPromise) {
        pendingConfigPromise = fetch(`${getApiHost()}/api/auth/google/`, {
            method: "GET",
            headers: { Accept: "application/json" },
        })
            .then(async (res) => {
                if (!res.ok) return null;
                const data = (await res.json()) as GoogleConfigResponse;
                const id = (data.client_id || "").trim();
                cachedBackendClientId = id || null;
                return cachedBackendClientId;
            })
            .catch(() => null)
            .finally(() => {
                pendingConfigPromise = null;
            });
    }

    return pendingConfigPromise;
}

const GoogleIcon = () => (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
            fill="#4285F4"
            d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
        />
        <path
            fill="#34A853"
            d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24Z"
        />
        <path
            fill="#FBBC05"
            d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09Z"
        />
        <path
            fill="#EA4335"
            d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
        />
    </svg>
);

const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({
    mode,
    onSuccess,
    onError,
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonHostRef = useRef<HTMLDivElement>(null);
    const onSuccessRef = useRef(onSuccess);
    const onErrorRef = useRef(onError);
    const [isVerifying, setIsVerifying] = useState(false);
    const [status, setStatus] = useState<"loading" | "ready" | "unconfigured">("loading");

    useEffect(() => {
        onSuccessRef.current = onSuccess;
        onErrorRef.current = onError;
    }, [onSuccess, onError]);

    useEffect(() => {
        let active = true;

        const initGoogleButton = async () => {
            try {
                const clientId = await resolveGoogleClientId();
                if (!active) return;

                if (!clientId) {
                    setStatus("unconfigured");
                    return;
                }

                await loadGsiScript();
                if (!active || !window.google?.accounts?.id || !buttonHostRef.current) return;

                window.google.accounts.id.initialize({
                    client_id: clientId,
                    context: mode === "signup" ? "signup" : "signin",
                    ux_mode: "popup",
                    callback: async (response: GoogleCredentialResponse) => {
                        if (!response.credential) {
                            onErrorRef.current("Google sign-in did not return a credential.");
                            return;
                        }

                        setIsVerifying(true);
                        try {
                            const authRes = await apiService.postWithoutToken<GoogleAuthResponse>(
                                "/api/auth/google/",
                                JSON.stringify({ credential: response.credential })
                            );

                            if (authRes.access && authRes.refresh && authRes.user?.pk) {
                                clearCachedAccessToken();
                                await handleLogin(authRes.user.pk, authRes.access, authRes.refresh);
                                onSuccessRef.current();
                                window.location.href = "/";
                            } else {
                                onErrorRef.current(
                                    authRes.error || "Google sign-in failed. Please try again."
                                );
                            }
                        } catch {
                            onErrorRef.current("Connection error while signing in with Google.");
                        } finally {
                            setIsVerifying(false);
                        }
                    },
                });

                const host = buttonHostRef.current;
                host.innerHTML = "";
                const availableWidth = containerRef.current?.offsetWidth || host.offsetWidth || 360;
                const measuredWidth = Math.min(400, Math.max(220, availableWidth));
                window.google.accounts.id.renderButton(host, {
                    type: "standard",
                    theme: "outline",
                    size: "large",
                    text: mode === "signup" ? "signup_with" : "continue_with",
                    shape: "rectangular",
                    logo_alignment: "center",
                    width: measuredWidth,
                    locale: "en",
                });
                setStatus("ready");
            } catch {
                if (active) {
                    setStatus("unconfigured");
                    onErrorRef.current("Could not load Google Sign-In. Please check your connection.");
                }
            }
        };

        void initGoogleButton();

        return () => {
            active = false;
        };
    }, [mode]);

    if (status === "unconfigured") {
        return (
            <button
                type="button"
                onClick={() =>
                    onError(
                        "Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID on Render (and optionally NEXT_PUBLIC_GOOGLE_CLIENT_ID on Vercel) and redeploy."
                    )
                }
                className="w-full h-11 px-4 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer"
            >
                <GoogleIcon />
                <span>{mode === "signup" ? "Sign up with Google" : "Continue with Google"}</span>
            </button>
        );
    }

    return (
        <div ref={containerRef} className="relative w-full">
            <div
                ref={buttonHostRef}
                className={`w-full flex justify-center min-h-[44px] ${
                    isVerifying ? "opacity-50 pointer-events-none" : ""
                } ${status !== "ready" ? "hidden" : ""}`}
            />
            {status === "loading" && !isVerifying && (
                <div className="w-full h-11 rounded-xl border border-neutral-200 bg-neutral-50 animate-pulse flex items-center justify-center text-xs text-neutral-400">
                    Loading Google Sign-In...
                </div>
            )}
            {isVerifying && (
                <div className="mt-2 text-center text-xs font-medium text-neutral-600">
                    Verifying your Google account...
                </div>
            )}
        </div>
    );
};

export default GoogleAuthButton;
