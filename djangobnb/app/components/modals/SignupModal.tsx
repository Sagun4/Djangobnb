'use client';

import { useState } from "react";
import Modal from "./Modal";
import useSignupModal from "@/app/hooks/useSignupModal";
import CustomButton from "../forms/CustomButton";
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
    const [email, setEmail] = useState('');
    const [password1, setPassword1] = useState('');
    const [password2, setPassword2] = useState('');
    const [errors, setErrors] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submitSignup = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setErrors([]);

        const formData = { email, password1, password2 };

        try {
            const response = await apiService.postWithoutToken<AuthResponse>('/api/auth/register/', JSON.stringify(formData));

            if (response.access && response.refresh && response.user?.pk) {
                clearCachedAccessToken();
                await handleLogin(response.user.pk, response.access, response.refresh);

                signupModal.onClose();
                window.location.href = '/';
            } else {
                const nonErrorKeys = ['key', 'access', 'refresh', 'user'];
                const tmpErrors: string[] = Object.entries(response || {})
                    .filter(([key]) => !nonErrorKeys.includes(key))
                    .map(([, error]) => {
                        if (Array.isArray(error)) {
                            return error.join(' ');
                        }
                        return String(error);
                    });

                setErrors(tmpErrors.length > 0 ? tmpErrors : ['Registration failed. Please try again.']);
            }
        } catch {
            setErrors(['Connection error. Please try again.']);
        } finally {
            setIsSubmitting(false);
        }
    };

    const content = (
        <form action={submitSignup} className="space-y-4">
            <input
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your e-mail address"
                type="email"
                className="w-full h-13.5 px-4 border border-gray-300 rounded-xl"
            />

            <input
                onChange={(e) => setPassword1(e.target.value)}
                placeholder="Your password"
                type="password"
                className="w-full h-13.5 px-4 border border-gray-300 rounded-xl"
            />

            <input
                onChange={(e) => setPassword2(e.target.value)}
                placeholder="Repeat password"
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
                onClick={submitSignup}
            />
        </form>
    );

    return (
        <Modal
            isOpen={signupModal.isOpen}
            close={signupModal.onClose}
            label="Sign up"
            content={content}
        />
    );
};

export default SignupModal;
