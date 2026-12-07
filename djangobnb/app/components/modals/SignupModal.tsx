'use client';

import Modal from "./Modal";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSignupModal from "@/app/hooks/useSignupModal";
import CustomButton from "../forms/CustomButton";
import apiService from "@/app/services/apiService";
import { handleLogin } from "@/app/lib/actions";

const SignupModal = () => {
    //
    // Variables

    const router = useRouter();
    const signupModal = useSignupModal();
    const [email, setEmail] = useState('');
    const [password1, setPassword1] = useState('');
    const [password2, setPassword2] = useState('');
    const [errors, setErrors] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    //
    // Submit functionality

    const submitSignup = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setErrors([]);

        const formData = {
            email: email,
            password1: password1,
            password2: password2
        }

        try {
            const response = await apiService.postWithoutToken('/api/auth/register/', JSON.stringify(formData));

            if (response.access) {
                await handleLogin(response.user.pk, response.access, response.refresh);

                signupModal.onClose();

                window.location.href = '/';
            } else {
                const nonErrorKeys = ['key', 'access', 'refresh', 'user'];
                const tmpErrors: string[] = Object.entries(response || {})
                    .filter(([key]) => !nonErrorKeys.includes(key))
                    .map(([, error]: [string, any]) => {
                        if (Array.isArray(error)) {
                            return error.join(' ');
                        }
                        return String(error);
                    });

                if (tmpErrors.length > 0) {
                    setErrors(tmpErrors);
                } else {
                    setErrors(['Registration failed. Please try again.']);
                }
            }
        } catch (e) {
            setErrors(['Connection error. Please try again.']);
        } finally {
            setIsSubmitting(false);
        }
    }

    const content = (
        <>
            <form 
                action={submitSignup}
                className="space-y-4"
            >
                <input onChange={(e) => setEmail(e.target.value)} placeholder="Your e-mail address" type="email" className="w-full h-13.5 px-4 border border-gray-300 rounded-xl" />

                <input onChange={(e) => setPassword1(e.target.value)} placeholder="Your password" type="password" className="w-full h-13.5 px-4 border border-gray-300 rounded-xl" />

                <input onChange={(e) => setPassword2(e.target.value)} placeholder="Repeat password" type="password" className="w-full h-13.5 px-4 border border-gray-300 rounded-xl" />
            
                {errors.map((error, index) => {
                    return (
                        <div 
                            key={`error_${index}`}
                            className="p-5 bg-airbnb text-white rounded-xl opacity-80"
                        >
                            {error}
                        </div>
                    )
                })}

                <CustomButton
                    label={isSubmitting ? "Submitting..." : "Submit"}
                    onClick={submitSignup}
                />
            </form>
        </>
    )

    return (
        <Modal
            isOpen={signupModal.isOpen}
            close={signupModal.onClose}
            label="Sign up"
            content={content}
        />
    )
}

export default SignupModal;