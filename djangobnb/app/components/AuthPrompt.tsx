'use client';

import useLoginModal from "@/app/hooks/useLoginModal";
import useSignupModal from "@/app/hooks/useSignupModal";

interface AuthPromptProps {
    title: string;
    description: string;
}

const AuthPrompt: React.FC<AuthPromptProps> = ({ title, description }) => {
    const loginModal = useLoginModal();
    const signupModal = useSignupModal();

    return (
        <div className="max-w-lg mx-auto my-8 p-8 text-center rounded-3xl border border-neutral-200 bg-white shadow-sm">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-rose-50 text-airbnb flex items-center justify-center">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                </svg>
            </div>
            <h1 className="text-xl font-bold text-neutral-900">{title}</h1>
            <p className="mt-2 text-sm text-neutral-500 leading-relaxed">{description}</p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                    type="button"
                    onClick={() => loginModal.onOpen()}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-[#ff385c] to-[#e61e4d] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
                >
                    Log in
                </button>
                <button
                    type="button"
                    onClick={() => signupModal.onOpen()}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl border border-neutral-300 text-neutral-800 text-sm font-semibold hover:bg-neutral-50 transition-colors cursor-pointer"
                >
                    Create account
                </button>
            </div>
        </div>
    );
};

export default AuthPrompt;
