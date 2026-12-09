'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import FavoriteButton from "../FavoriteButton";
import ConfirmModal from "../modals/ConfirmModal";
import useAddPropertyModal, { EditableProperty } from "@/app/hooks/usePropertyModal";
import useToast from "@/app/hooks/useToast";
import apiService from "@/app/services/apiService";

interface PropertyHeaderActionsProps {
    property: EditableProperty & {
        is_favorite?: boolean;
        upcoming_bookings_count?: number;
        landlord?: {
            id: string;
            name: string;
        };
    };
    userId: string | null;
    canManage: boolean;
    isAdminOverride?: boolean;
}

interface DeletePropertyResponse {
    success?: boolean;
    error?: string;
}

const PropertyHeaderActions: React.FC<PropertyHeaderActionsProps> = ({
    property,
    userId,
    canManage,
    isAdminOverride = false,
}) => {
    const router = useRouter();
    const toast = useToast();
    const propertyModal = useAddPropertyModal();
    const [isFavorite, setIsFavorite] = useState(Boolean(property.is_favorite));
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleShare = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            toast.addToast({
                variant: "success",
                title: "Link copied",
                body: "Share this stay link with friends or travel companions.",
            }, 2500);
        } catch {
            toast.addToast({
                variant: "info",
                title: "Copy URL from your address bar to share",
            }, 2500);
        }
    };

    const handleDelete = async () => {
        if (isDeleting) return;
        setIsDeleting(true);
        try {
            const response = await apiService.delete<DeletePropertyResponse>(
                `/api/properties/${property.id}/delete/`
            );
            if (response.success) {
                setIsDeleteOpen(false);
                propertyModal.notifyMutation();
                toast.addToast({
                    variant: "success",
                    title: "Property removed",
                    body: `"${property.title}" has been permanently deleted.`,
                });
                router.push(isAdminOverride ? "/" : "/myproperties/");
                router.refresh();
            } else {
                toast.addToast({
                    variant: "error",
                    title: "Could not delete property",
                    body: response.error || "Please try again.",
                });
            }
        } catch {
            toast.addToast({
                variant: "error",
                title: "Connection error",
                body: "Unable to delete property right now.",
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const upcomingCount = property.upcoming_bookings_count || 0;

    return (
        <>
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                    </svg>
                    <span className="underline underline-offset-2">Share</span>
                </button>

                <FavoriteButton
                    id={property.id}
                    is_favorite={isFavorite}
                    markFavorite={setIsFavorite}
                    userId={userId}
                    variant="inline"
                />

                {canManage && (
                    <>
                        {isAdminOverride && (
                            <span className="px-2.5 py-1 rounded-full bg-neutral-900 text-white text-[11px] font-semibold tracking-wide">
                                Admin
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => propertyModal.openEdit(property)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-neutral-300 text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
                            </svg>
                            Edit
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsDeleteOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                            Remove
                        </button>
                    </>
                )}
            </div>

            <ConfirmModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDelete}
                isLoading={isDeleting}
                headerLabel={isAdminOverride ? "Admin confirmation" : "Please confirm"}
                title="Remove property listing?"
                description={
                    isAdminOverride && property.landlord?.name
                        ? `As an admin, are you sure you want to permanently remove "${property.title}" hosted by ${property.landlord.name}? This action cannot be undone.`
                        : `Are you sure you want to permanently remove "${property.title}"? This action cannot be undone.`
                }
                warning={
                    upcomingCount > 0
                        ? `This property currently has ${upcomingCount} active or upcoming reservation${upcomingCount > 1 ? "s" : ""}. Removing it will also cancel those bookings.`
                        : undefined
                }
                confirmLabel="Remove property"
                cancelLabel="Keep listing"
                variant="danger"
            />
        </>
    );
};

export default PropertyHeaderActions;
