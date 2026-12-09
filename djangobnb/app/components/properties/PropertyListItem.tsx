'use client';

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PropertyType } from "./PropertyList";
import FavoriteButton from "../FavoriteButton";
import ConfirmModal from "../modals/ConfirmModal";
import apiService, { formatImageUrl } from "@/app/services/apiService";
import { getCategoryLabel } from "@/app/lib/categories";
import useAddPropertyModal, { EditableProperty } from "@/app/hooks/usePropertyModal";
import useToast from "@/app/hooks/useToast";

interface PropertyProps {
    property: PropertyType;
    markFavorite?: (is_favourited: boolean) => void;
    isLandlordView?: boolean;
    canManage?: boolean;
    isAdmin?: boolean;
    showHostName?: boolean;
    userId?: string | null;
    onDeleted?: (id: string) => void;
}

interface PropertyDetailFetch {
    data?: EditableProperty;
}

interface DeleteResponse {
    success?: boolean;
    error?: string;
}

const PropertyListItem = ({
    property,
    markFavorite,
    isLandlordView,
    canManage,
    isAdmin = false,
    showHostName = false,
    userId,
    onDeleted,
}: PropertyProps) => {
    const showManageControls = Boolean(canManage || (isAdmin && property.can_manage));
    const isAdminOverride = Boolean(isAdmin && property.landlord_id && property.landlord_id !== userId);
    const imageSrc = formatImageUrl(property.image_url) || "/beach1.jpg";
    const router = useRouter();
    const toast = useToast();
    const propertyModal = useAddPropertyModal();

    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isLoadingEdit, setIsLoadingEdit] = useState(false);

    const handleEditClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        if (isLoadingEdit) return;
        setIsLoadingEdit(true);
        try {
            const res = await apiService.get<PropertyDetailFetch>(`/api/properties/${property.id}/`);
            if (res.data) {
                propertyModal.openEdit(res.data);
            } else {
                toast.addToast({ variant: "error", title: "Could not load property details." });
            }
        } catch {
            toast.addToast({ variant: "error", title: "Connection error while loading property." });
        } finally {
            setIsLoadingEdit(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (isDeleting) return;
        setIsDeleting(true);
        try {
            const res = await apiService.delete<DeleteResponse>(`/api/properties/${property.id}/delete/`);
            if (res.success) {
                setIsDeleteOpen(false);
                onDeleted?.(property.id);
                propertyModal.notifyMutation();
                toast.addToast({
                    variant: "success",
                    title: "Property removed",
                    body: `"${property.title}" has been deleted from your listings.`,
                });
                router.refresh();
            } else {
                toast.addToast({
                    variant: "error",
                    title: "Could not remove property",
                    body: res.error || "Please try again.",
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

    const priceDisplay = Number(property.price_per_night).toLocaleString("en-US", {
        maximumFractionDigits: 0,
    });
    const upcomingCount = property.upcoming_bookings_count || 0;

    return (
        <>
            <article className="group flex flex-col">
                <div
                    onClick={() => router.push(`/properties/${property.id}/`)}
                    className="cursor-pointer flex-1 flex flex-col"
                >
                    <div className="relative overflow-hidden aspect-[4/3] sm:aspect-square rounded-2xl bg-neutral-100">
                        <Image
                            fill
                            src={imageSrc}
                            unoptimized
                            alt={property.title}
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />

                        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/30 to-transparent" />

                        {isLandlordView && (
                            <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                                {property.is_booked ? (
                                    <span className="inline-flex items-center gap-1 bg-emerald-600/95 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-200" />
                                        Booked{upcomingCount > 1 ? ` (${upcomingCount})` : ""}
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center bg-white/95 backdrop-blur-xs text-neutral-800 text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
                                        Available
                                    </span>
                                )}
                            </div>
                        )}

                        {!isLandlordView && property.category && (
                            <span className="absolute top-3 left-3 z-10 bg-white/92 backdrop-blur-xs text-neutral-900 text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-xs">
                                {getCategoryLabel(property.category)}
                            </span>
                        )}

                        {markFavorite && !canManage && (
                            <FavoriteButton
                                id={property.id}
                                is_favorite={property.is_favorite}
                                markFavorite={markFavorite}
                                userId={userId}
                            />
                        )}
                    </div>

                    <div className="mt-3 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                            <h3 className="text-[15px] font-semibold text-neutral-900 leading-snug line-clamp-1 group-hover:text-airbnb transition-colors">
                                {property.title}
                            </h3>
                        </div>

                        {property.country && (
                            <p className="text-sm text-neutral-500 line-clamp-1">
                                {property.country}
                                {showHostName && property.landlord_name ? ` · Host: ${property.landlord_name}` : ""}
                            </p>
                        )}
                        {!property.country && showHostName && property.landlord_name && (
                            <p className="text-sm text-neutral-500 line-clamp-1">
                                Host: {property.landlord_name}
                            </p>
                        )}

                        {(property.guests || property.bedrooms !== undefined) && (
                            <p className="text-xs text-neutral-500">
                                {property.guests ? `${property.guests} guest${property.guests === 1 ? "" : "s"}` : ""}
                                {property.bedrooms !== undefined
                                    ? ` · ${property.bedrooms === 0 ? "Studio" : `${property.bedrooms} bed${property.bedrooms === 1 ? "" : "s"}`}`
                                    : ""}
                                {property.bathrooms
                                    ? ` · ${property.bathrooms} bath${property.bathrooms === 1 ? "" : "s"}`
                                    : ""}
                            </p>
                        )}

                        <p className="pt-1 text-[15px] text-neutral-900">
                            <span className="font-bold">${priceDisplay}</span>
                            <span className="text-neutral-500 font-normal"> night</span>
                        </p>
                    </div>
                </div>

                {showManageControls && (
                    <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleEditClick}
                            disabled={isLoadingEdit}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border border-neutral-300 text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer disabled:opacity-60"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
                            </svg>
                            {isLoadingEdit ? "Loading..." : "Edit"}
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsDeleteOpen(true);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                            Remove
                        </button>
                    </div>
                )}
            </article>

            <ConfirmModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDeleteConfirm}
                isLoading={isDeleting}
                headerLabel={isAdminOverride ? "Admin confirmation" : "Please confirm"}
                title="Remove property listing?"
                description={
                    isAdminOverride && property.landlord_name
                        ? `As an admin, are you sure you want to permanently remove "${property.title}" hosted by ${property.landlord_name}? This action cannot be undone.`
                        : `Are you sure you want to permanently remove "${property.title}"? This action cannot be undone.`
                }
                warning={
                    upcomingCount > 0
                        ? `This property has ${upcomingCount} active or upcoming booking${upcomingCount > 1 ? "s" : ""}. Deleting it will cancel those reservations.`
                        : undefined
                }
                confirmLabel="Remove property"
                cancelLabel="Keep listing"
                variant="danger"
            />
        </>
    );
};

export default PropertyListItem;
