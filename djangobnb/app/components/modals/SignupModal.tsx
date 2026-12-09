'use client';

import { useState } from "react";
import Modal from "./Modal";
import useSignupModal from "@/app/hooks/useSignupModal";
import useLoginModal from "@/app/hooks/useLoginModal";
import CustomButton from "../forms/CustomButton";
import GoogleAuthButton from "../GoogleAuthButton";
import apiService, { clearCachedAccessToken } from "@/app/services/apiService";
import { handleLogin } from "@/app/lib/actions";

interface AuthResponse {
    access?: string;
    refresh?: string;
    user?: { pk: string };
    [key: string]: unknown;
}

const SignupModal = () => {
    const signupModal = useSignupModal();
    const loginModal = useLoginModal();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password1, setPassword1] = useState("");
    const [password2, setPassword2] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleClose = () => {
        setErrors([]);
        setShowPassword(false);
        signupModal.onClose();
    };

    const submitSignup = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (isSubmitting) return;

        if (!email.trim()) {
            setErrors(["Please enter a valid email address."]);
            return;
        }
        if (password1.length < 8) {
            setErrors(["Password must be at least 8 characters long."]);
            return;
        }
        if (password1 !== password2) {
            setErrors(["Passwords do not match."]);
            return;
        }

        setIsSubmitting(true);
        setErrors([]);

        const payload = {
            name: name.trim(),
            email: email.trim(),
            password1,
            password2,
        };

        try {
            const response = await apiService.postWithoutToken<AuthResponse>(
                "/api/auth/register/",
                JSON.stringify(payload)
            );

            if (response.access && response.refresh && response.user?.pk) {
                clearCachedAccessToken();
                await handleLogin(response.user.pk, response.access, response.refresh);
                signupModal.onClose();
                window.location.href = "/";
            } else {
                const nonErrorKeys = ["key", "access", "refresh", "user"];
                const tmpErrors: string[] = Object.entries(response || {})
                    .filter(([key]) => !nonErrorKeys.includes(key))
                    .map(([, error]) => (Array.isArray(error) ? error.join(" ") : String(error)));

                setErrors(tmpErrors.length > 0 ? tmpErrors : ["Registration failed. Please check your details."]);
            }
        } catch {
            setErrors(["Connection error. Please try again."]);
        } finally {
            setIsSubmitting(false);
        }
    };

    const switchToLogin = () => {
        handleClose();
        loginModal.onOpen();
    };

    const content = (
        <form onSubmit={submitSignup} className="space-y-4">
            <div className="mb-2">
                <h3 className="text-xl font-bold text-neutral-900">Create your Airnest account</h3>
                <p className="text-sm text-neutral-500 mt-1">Book unique stays or host travelers worldwide.</p>
            </div>

            <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">Full name</label>
                <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    type="text"
                    autoComplete="name"
                    className="w-full h-12 px-4 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                />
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
                        value={password1}
                        onChange={(e) => setPassword1(e.target.value)}
                        placeholder="At least 8 characters"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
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

            <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">Confirm password</label>
                <input
                    value={password2}
                    onChange={(e) => setPassword2(e.target.value)}
                    placeholder="Repeat password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    className="w-full h-12 px-4 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                />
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
                    label={isSubmitting ? "Creating account..." : "Sign up"}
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
                mode="signup"
                onSuccess={handleClose}
                onError={(msg) => setErrors([msg])}
            />

            <p className="text-center text-sm text-neutral-500 pt-2">
                Already have an account?{" "}
                <button
                    type="button"
                    onClick={switchToLogin}
                    className="font-semibold text-neutral-900 underline underline-offset-2 hover:text-airbnb cursor-pointer"
                >
                    Log in
                </button>
            </p>
        </form>
    );

    return (
        <Modal
            isOpen={signupModal.isOpen}
            close={handleClose}
            label="Sign up"
            size="sm"
            content={content}
        />
    );
};

export default SignupModal;
