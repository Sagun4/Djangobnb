'use client';

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Modal from "./Modal";
import useProfileModal from "@/app/hooks/useProfileModal";
import useToast from "@/app/hooks/useToast";
import CustomButton from "../forms/CustomButton";
import apiService from "@/app/services/apiService";
import UserAvatar from "../UserAvatar";

interface ProfileResponse {
    id?: string;
    name?: string;
    email?: string;
    avatar_url?: string | null;
    error?: string;
}

const ProfileModal = () => {
    const profileModal = useProfileModal();
    const toast = useToast();
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [errors, setErrors] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const previewBlobRef = useRef<string | null>(null);

    useEffect(() => {
        if (!profileModal.isOpen) return;
        let active = true;

        const fetchUserData = async () => {
            try {
                const response = await apiService.get<ProfileResponse>("/api/auth/me/");
                if (active && response) {
                    setName(response.name || "");
                    setEmail(response.email || "");
                    setAvatarUrl(response.avatar_url || null);
                }
            } catch {
                // Ignore fetch failures when opening profile modal
            }
        };

        void fetchUserData();
        return () => {
            active = false;
            if (previewBlobRef.current) {
                URL.revokeObjectURL(previewBlobRef.current);
                previewBlobRef.current = null;
            }
        };
    }, [profileModal.isOpen]);

    const handleClose = () => {
        setErrors([]);
        setAvatarFile(null);
        profileModal.onClose();
    };

    const setPreviewBlob = (file: File) => {
        if (previewBlobRef.current) {
            URL.revokeObjectURL(previewBlobRef.current);
        }
        const blobUrl = URL.createObjectURL(file);
        previewBlobRef.current = blobUrl;
        setAvatarUrl(blobUrl);
    };

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setErrors(["Please select a valid image file."]);
            return;
        }
        setErrors([]);

        try {
            const compressedBlob = await new Promise<Blob>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const img = new window.Image();
                    img.onload = () => {
                        const canvas = document.createElement("canvas");
                        const MAX_SIZE = 800;
                        let width = img.width;
                        let height = img.height;

                        if (width > height) {
                            if (width > MAX_SIZE) {
                                height = Math.round((height * MAX_SIZE) / width);
                                width = MAX_SIZE;
                            }
                        } else if (height > MAX_SIZE) {
                            width = Math.round((width * MAX_SIZE) / height);
                            height = MAX_SIZE;
                        }

                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext("2d");
                        if (!ctx) {
                            reject(new Error("Canvas context failed"));
                            return;
                        }
                        ctx.drawImage(img, 0, 0, width, height);
                        canvas.toBlob(
                            (blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))),
                            "image/jpeg",
                            0.85
                        );
                    };
                    img.onerror = () => reject(new Error("Image load failed"));
                    img.src = event.target?.result as string;
                };
                reader.onerror = () => reject(new Error("FileReader failed"));
                reader.readAsDataURL(file);
            });

            const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
            const compressedFile = new File([compressedBlob], `${nameWithoutExt}.jpg`, {
                type: "image/jpeg",
            });

            setAvatarFile(compressedFile);
            setPreviewBlob(compressedFile);
        } catch {
            setAvatarFile(file);
            setPreviewBlob(file);
        }
    };

    const submitProfile = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (loading) return;

        const cleanedName = name.trim();
        if (!cleanedName) {
            setErrors(["Display name cannot be empty."]);
            return;
        }

        setLoading(true);
        setErrors([]);

        const formData = new FormData();
        formData.append("name", cleanedName);
        if (avatarFile) {
            formData.append("avatar", avatarFile);
        }

        try {
            const response = await apiService.post<ProfileResponse>("/api/auth/me/", formData);

            if (response && response.id) {
                profileModal.onClose();
                window.dispatchEvent(new CustomEvent("airnest:profile-updated"));
                toast.addToast({
                    variant: "success",
                    title: "Profile updated",
                    body: "Your display name and avatar have been saved.",
                });
                router.refresh();
            } else {
                setErrors([response.error || "Failed to update profile. Please check your inputs."]);
            }
        } catch {
            setErrors(["Connection error. Please try again."]);
        } finally {
            setLoading(false);
        }
    };

    const content = (
        <form onSubmit={submitProfile} className="space-y-5">
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-neutral-50 border border-neutral-200/80">
                <UserAvatar
                    avatarUrl={avatarUrl}
                    name={name}
                    sizeClass="w-20 h-20"
                    textClass="text-2xl"
                />

                <div className="space-y-2">
                    <p className="text-sm font-semibold text-neutral-900">Profile photo</p>
                    <label
                        htmlFor="avatar-input"
                        className="inline-flex items-center gap-1.5 py-2 px-4 bg-white border border-neutral-300 text-neutral-800 rounded-xl cursor-pointer hover:bg-neutral-100 transition text-xs font-semibold shadow-2xs"
                    >
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                            id="avatar-input"
                        />
                        Upload new photo
                    </label>
                </div>
            </div>

            <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">Display name</label>
                <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your display name"
                    type="text"
                    maxLength={255}
                    required
                    className="w-full h-12 px-4 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                />
            </div>

            {email && (
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">Email</label>
                    <input
                        value={email}
                        disabled
                        className="w-full h-12 px-4 border border-neutral-200 bg-neutral-50 text-neutral-500 rounded-xl text-sm cursor-not-allowed"
                    />
                </div>
            )}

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

            <CustomButton
                type="submit"
                disabled={loading}
                label={loading ? "Saving..." : "Save changes"}
            />
        </form>
    );

    return (
        <Modal
            isOpen={profileModal.isOpen}
            close={handleClose}
            label="Edit Profile"
            size="sm"
            content={content}
        />
    );
};

export default ProfileModal;
