'use client';

import { useState } from "react";
import Modal from "./Modal";
import useLoginModal from "@/app/hooks/useLoginModal";
import CustomButton from "../forms/CustomButton";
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
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submitLogin = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setErrors([]);

        const formData = { email, password };

        try {
            const response = await apiService.postWithoutToken<AuthResponse>('/api/auth/login/', JSON.stringify(formData));

            if (response.access && response.refresh && response.user?.pk) {
                clearCachedAccessToken();
                await handleLogin(response.user.pk, response.access, response.refresh);

                loginModal.onClose();
                window.location.href = '/';
            } else {
                const nonErrorKeys = ['key', 'access', 'refresh', 'user'];
                const tempErrors: string[] = Object.entries(response || {})
                    .filter(([key]) => !nonErrorKeys.includes(key))
                    .map(([, error]) => {
                        if (Array.isArray(error)) {
                            return error.join(' ');
                        }
                        return String(error);
                    });

                setErrors(tempErrors.length > 0 ? tempErrors : ['Login failed. Please try again.']);
            }
        } catch {
            setErrors(['Connection error. Please try again.']);
        } finally {
            setIsSubmitting(false);
        }
    };

    const content = (
        <form action={submitLogin} className="space-y-4">
            <input
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your e-mail address"
                type="email"
                className="w-full h-13.5 px-4 border border-gray-300 rounded-xl"
            />

            <input
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                type="password"
                className="w-full h-13.5 px-4 border border-gray-300 rounded-xl"
            />

            {errors.map((error, index) => (
                <div
                    key={`error_${index}`}
                    className="p-5 bg-airbnb text-white rounded-xl opacity-80"
                >
                    {error}
                </div>
            ))}

            <CustomButton
                label={isSubmitting ? "Submitting..." : "Submit"}
                onClick={submitLogin}
            />
        </form>
    );

    return (
        <Modal
            isOpen={loginModal.isOpen}
            close={loginModal.onClose}
            label="Log in"
            content={content}
        />
    );
};

export default LoginModal;
