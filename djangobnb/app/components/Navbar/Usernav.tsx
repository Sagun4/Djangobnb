'use client';

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import MenuLink from "./Menulink";
import LogoutButton from "../LogoutButton";
import useLoginModal from "@/app/hooks/useLoginModal";
import useSignupModal from "@/app/hooks/useSignupModal";
import useProfileModal from "@/app/hooks/useProfileModal";
import useAddPropertyModal from "@/app/hooks/usePropertyModal";
import apiService from "@/app/services/apiService";
import UserAvatar from "../UserAvatar";

interface UserNavProps {
    userId?: string | null;
}

interface MeResponse {
    avatar_url?: string | null;
    name?: string;
    email?: string;
    is_admin?: boolean;
}

const UserNav: React.FC<UserNavProps> = ({ userId }) => {
    const router = useRouter();
    const menuRef = useRef<HTMLDivElement>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [userName, setUserName] = useState<string>("");
    const [userEmail, setUserEmail] = useState<string>("");
    const [isAdmin, setIsAdmin] = useState<boolean>(false);

    const loginModal = useLoginModal();
    const signupModal = useSignupModal();
    const profileModal = useProfileModal();
    const addPropertyModal = useAddPropertyModal();

    useEffect(() => {
        if (!userId) return;
        let active = true;

        const loadProfile = async () => {
            try {
                const response = await apiService.get<MeResponse>("/api/auth/me/");
                if (active && response) {
                    setAvatarUrl(response.avatar_url || null);
                    setUserName(response.name || "");
                    setUserEmail(response.email || "");
                    setIsAdmin(Boolean(response.is_admin));
                }
            } catch {
                // Ignore avatar fetch failures in navbar
            }
        };

        void loadProfile();

        const onProfileUpdated = () => {
            void loadProfile();
        };
        window.addEventListener("airnest:profile-updated", onProfileUpdated);
        return () => {
            active = false;
            window.removeEventListener("airnest:profile-updated", onProfileUpdated);
        };
    }, [userId]);

    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const navigate = (href: string) => {
        setIsOpen(false);
        router.push(href);
    };

    return (
        <div ref={menuRef} className="relative">
            <button
                onClick={() => setIsOpen((prev) => !prev)}
                type="button"
                aria-expanded={isOpen}
                aria-label="Open user menu"
                className="cursor-pointer flex items-center gap-2.5 rounded-full border border-neutral-300 bg-white pl-3 pr-1.5 py-1.5 text-neutral-700 hover:shadow-md transition-all"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                    stroke="currentColor"
                    className="h-4 w-4"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
                <UserAvatar
                    avatarUrl={avatarUrl}
                    name={userName}
                    isGuest={!userId}
                    sizeClass="w-8 h-8"
                    textClass="text-xs"
                />
            </button>

            {isOpen && (
                <div className="animate-toast-in absolute right-0 top-full mt-2.5 w-64 bg-white rounded-2xl shadow-xl py-2 border border-neutral-200 flex flex-col z-40 overflow-hidden">
                    {!userId ? (
                        <>
                            <MenuLink
                                label="Log in"
                                bold
                                onClick={() => {
                                    setIsOpen(false);
                                    loginModal.onOpen();
                                }}
                            />
                            <MenuLink
                                label="Sign up"
                                onClick={() => {
                                    setIsOpen(false);
                                    signupModal.onOpen();
                                }}
                            />
                            <div className="my-1.5 border-t border-neutral-100 md:hidden" />
                            <div className="md:hidden">
                                <MenuLink
                                    label="List your property"
                                    onClick={() => {
                                        setIsOpen(false);
                                        loginModal.onOpen();
                                    }}
                                />
                            </div>
                        </>
                    ) : (
                        <>
                            {(userName || userEmail) && (
                                <div className="px-4 py-3 border-b border-neutral-100 mb-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-bold text-neutral-900 truncate">{userName || "Account"}</p>
                                        {isAdmin && (
                                            <span className="px-2 py-0.5 rounded-full bg-neutral-900 text-white text-[10px] font-semibold uppercase tracking-wide shrink-0">
                                                Admin
                                            </span>
                                        )}
                                    </div>
                                    {userEmail && <p className="text-xs text-neutral-500 truncate mt-0.5">{userEmail}</p>}
                                </div>
                            )}

                            <MenuLink
                                label="My trips"
                                onClick={() => navigate("/myreservations/")}
                                icon={
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                                    </svg>
                                }
                            />
                            <MenuLink
                                label="My favorites"
                                onClick={() => navigate("/myfavourites/")}
                                icon={
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                                    </svg>
                                }
                            />
                            <MenuLink
                                label="Inbox"
                                onClick={() => navigate("/inbox/")}
                                icon={
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
                                    </svg>
                                }
                            />

                            <div className="my-1.5 border-t border-neutral-100" />

                            <MenuLink
                                label={isAdmin ? "Manage properties" : "My properties"}
                                onClick={() => navigate("/myproperties/")}
                                icon={
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                                    </svg>
                                }
                            />
                            <div className="md:hidden">
                                <MenuLink
                                    label="List your property"
                                    onClick={() => {
                                        setIsOpen(false);
                                        addPropertyModal.onOpen();
                                    }}
                                    icon={
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                                        </svg>
                                    }
                                />
                            </div>
                            <MenuLink
                                label="Edit profile"
                                onClick={() => {
                                    setIsOpen(false);
                                    profileModal.onOpen();
                                }}
                                icon={
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                                    </svg>
                                }
                            />

                            <div className="my-1.5 border-t border-neutral-100" />
                            <LogoutButton />
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default UserNav;
