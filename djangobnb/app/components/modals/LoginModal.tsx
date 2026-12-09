'use client';

import { useState } from "react";
import Modal from "./Modal";
import useLoginModal from "@/app/hooks/useLoginModal";
import useSignupModal from "@/app/hooks/useSignupModal";
import CustomButton from "../forms/CustomButton";
import GoogleAuthButton from "../GoogleAuthButton";
import { handleLogin } from "@/app/lib/actions";
import apiService, { clearCachedAccessToken } from "@/app/services/apiService";

interface AuthResponse {
    access?: string;
    refresh?: string;
    user?: { pk: string };
    [key: string]: unknown;
}

const LoginModal = () => {
    const loginModal = useLoginModal();
    const signupModal = useSignupModal();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleClose = () => {
        setErrors([]);
        setShowPassword(false);
        loginModal.onClose();
    };

    const submitLogin = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (isSubmitting) return;

        if (!email.trim() || !password) {
            setErrors(["Please enter both your email address and password."]);
            return;
        }

        setIsSubmitting(true);
        setErrors([]);

        try {
            const response = await apiService.postWithoutToken<AuthResponse>(
                "/api/auth/login/",
                JSON.stringify({ email: email.trim(), password })
            );

            if (response.access && response.refresh && response.user?.pk) {
                clearCachedAccessToken();
                await handleLogin(response.user.pk, response.access, response.refresh);
                loginModal.onClose();
                window.location.href = "/";
            } else {
                const nonErrorKeys = ["key", "access", "refresh", "user"];
                const tempErrors: string[] = Object.entries(response || {})
                    .filter(([key]) => !nonErrorKeys.includes(key))
                    .map(([, error]) => (Array.isArray(error) ? error.join(" ") : String(error)));

                setErrors(tempErrors.length > 0 ? tempErrors : ["Invalid email or password. Please try again."]);
            }
        } catch {
            setErrors(["Connection error. Please try again."]);
        } finally {
            setIsSubmitting(false);
        }
    };

    const switchToSignup = () => {
        handleClose();
        signupModal.onOpen();
    };

    const content = (
        <form onSubmit={submitLogin} className="space-y-4">
            <div className="mb-2">
                <h3 className="text-xl font-bold text-neutral-900">Welcome back to Airnest</h3>
                <p className="text-sm text-neutral-500 mt-1">Sign in to manage bookings, favorites, and messages.</p>
            </div>

            <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">Email</label>
                <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    type="email"
                    autoComplete="email"
                    required
                    className="w-full h-12 px-4 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                />
            </div>

            <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">Password</label>
                <div className="relative">
                    <input
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        className="w-full h-12 pl-4 pr-16 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-500 hover:text-neutral-900 px-2 py-1 cursor-pointer"
                    >
                        {showPassword ? "Hide" : "Show"}
                    </button>
                </div>
            </div>

            {errors.length > 0 && (
                <div className="space-y-2">
                    {errors.map((error, index) => (
                        <div
                            key={`error_${index}`}
                            className="px-4 py-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm font-medium"
                        >
                            {error}
                        </div>
                    ))}
                </div>
            )}

            <div className="pt-1">
                <CustomButton
                    type="submit"
                    disabled={isSubmitting}
                    label={isSubmitting ? "Logging in..." : "Log in"}
                />
            </div>

            <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-neutral-200" />
                <span className="shrink mx-3 text-xs font-medium uppercase tracking-wider text-neutral-400">
                    or
                </span>
                <div className="flex-grow border-t border-neutral-200" />
            </div>

            <GoogleAuthButton
                mode="login"
                onSuccess={handleClose}
                onError={(msg) => setErrors([msg])}
            />

            <p className="text-center text-sm text-neutral-500 pt-2">
                New to Airnest?{" "}
                <button
                    type="button"
                    onClick={switchToSignup}
                    className="font-semibold text-neutral-900 underline underline-offset-2 hover:text-airbnb cursor-pointer"
                >
                    Create an account
                </button>
            </p>
        </form>
    );

    return (
        <Modal
            isOpen={loginModal.isOpen}
            close={handleClose}
            label="Log in"
            size="sm"
            content={content}
        />
    );
};

export default LoginModal;
