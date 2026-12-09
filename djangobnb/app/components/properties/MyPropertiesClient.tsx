'use client';

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PropertyList from "./PropertyList";
import UserAvatar from "../UserAvatar";
import ConfirmModal from "../modals/ConfirmModal";
import useAddPropertyModal from "@/app/hooks/usePropertyModal";
import useToast from "@/app/hooks/useToast";
import apiService, { formatImageUrl } from "@/app/services/apiService";

interface HostReservationItem {
    id: string;
    start_date: string;
    end_date: string;
    number_of_nights: number;
    guests: number;
    total_price: string | number;
    guest?: {
        id: string;
        name: string;
        avatar_url: string | null;
    };
    property: {
        id: string;
        title: string;
        image_url: string | null;
        country?: string;
    };
}

interface HostReservationsResponse {
    data?: HostReservationItem[];
}

interface CancelResponse {
    success?: boolean;
    error?: string;
}

interface StartConversationResponse {
    conversation_id?: string;
}

interface MyPropertiesClientProps {
    userId: string;
    isAdmin?: boolean;
}

function getReservationStatus(startDate: string, endDate: string): { label: string; style: string; canCancel: boolean } {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (endDate < todayStr) {
        return { label: "Completed", style: "bg-neutral-100 text-neutral-600", canCancel: false };
    }
    if (startDate <= todayStr && endDate >= todayStr) {
        return { label: "Active stay", style: "bg-emerald-50 text-emerald-700 border border-emerald-200", canCancel: true };
    }
    return { label: "Upcoming", style: "bg-sky-50 text-sky-700 border border-sky-200", canCancel: true };
}

const MyPropertiesClient: React.FC<MyPropertiesClientProps> = ({ userId, isAdmin = false }) => {
    const router = useRouter();
    const toast = useToast();
    const propertyModal = useAddPropertyModal();
    const [activeTab, setActiveTab] = useState<"listings" | "all" | "bookings">(
        isAdmin ? "all" : "listings"
    );
    const [bookings, setBookings] = useState<HostReservationItem[]>([]);
    const [loadingBookings, setLoadingBookings] = useState(false);
    const [cancelTarget, setCancelTarget] = useState<HostReservationItem | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);

    useEffect(() => {
        let active = true;
        const fetchBookings = async () => {
            setLoadingBookings(true);
            try {
                const endpoint = isAdmin
                    ? "/api/properties/host-reservations/?scope=all"
                    : "/api/properties/host-reservations/";
                const res = await apiService.get<HostReservationsResponse>(endpoint);
                if (active) {
                    setBookings(res.data || []);
                }
            } catch {
                // Keep empty state gracefully
            } finally {
                if (active) setLoadingBookings(false);
            }
        };
        fetchBookings();
        return () => {
            active = false;
        };
    }, [propertyModal.mutationVersion, isAdmin]);

    const handleMessageGuest = async (guestId?: string) => {
        if (!guestId) return;
        try {
            const res = await apiService.get<StartConversationResponse>(`/api/chat/start/${guestId}/`);
            if (res.conversation_id) {
                router.push(`/inbox/${res.conversation_id}/`);
            }
        } catch {
            toast.addToast({ variant: "error", title: "Could not open conversation" });
        }
    };

    const handleCancelConfirm = async () => {
        if (!cancelTarget || isCancelling) return;
        setIsCancelling(true);
        try {
            const res = await apiService.delete<CancelResponse>(
                `/api/properties/reservations/${cancelTarget.id}/cancel/`
            );
            if (res.success) {
                setBookings((prev) => prev.filter((b) => b.id !== cancelTarget.id));
                setCancelTarget(null);
                propertyModal.notifyMutation();
                toast.addToast({
                    variant: "success",
                    title: "Booking cancelled",
                    body: `Reservation for "${cancelTarget.property.title}" has been cancelled.`,
                });
            } else {
                toast.addToast({
                    variant: "error",
                    title: "Could not cancel booking",
                    body: res.error || "Please try again.",
                });
            }
        } catch {
            toast.addToast({ variant: "error", title: "Connection error" });
        } finally {
            setIsCancelling(false);
        }
    };

    const totalRevenue = bookings.reduce((sum, b) => sum + Number(b.total_price || 0), 0);

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-neutral-200">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
                            {isAdmin ? "Host & Admin dashboard" : "Host dashboard"}
                        </h1>
                        {isAdmin && (
                            <span className="px-2.5 py-1 rounded-full bg-neutral-900 text-white text-xs font-semibold">
                                Admin
                            </span>
                        )}
                    </div>
                    <p className="text-sm text-neutral-500 mt-1">
                        {isAdmin
                            ? "Manage your own listings as well as edit or remove any property across the platform."
                            : "Manage your properties, update listings, or remove properties at any time."}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => propertyModal.onOpen()}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#ff385c] to-[#e61e4d] hover:from-[#e61e4d] hover:to-[#d70466] text-white text-sm font-semibold shadow-sm hover:shadow-md transition-all cursor-pointer shrink-0"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Add new property
                </button>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4 my-6">
                <div className="inline-flex flex-wrap p-1 rounded-xl bg-neutral-100 border border-neutral-200/80">
                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => setActiveTab("all")}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                                activeTab === "all"
                                    ? "bg-white text-neutral-900 shadow-xs"
                                    : "text-neutral-600 hover:text-neutral-900"
                            }`}
                        >
                            All properties (Admin)
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setActiveTab("listings")}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                            activeTab === "listings"
                                ? "bg-white text-neutral-900 shadow-xs"
                                : "text-neutral-600 hover:text-neutral-900"
                        }`}
                    >
                        My listings
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("bookings")}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === "bookings"
                                ? "bg-white text-neutral-900 shadow-xs"
                                : "text-neutral-600 hover:text-neutral-900"
                        }`}
                    >
                        {isAdmin ? "All bookings" : "Guest bookings"}
                        {bookings.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-xs bg-airbnb text-white font-bold">
                                {bookings.length}
                            </span>
                        )}
                    </button>
                </div>

                {bookings.length > 0 && (
                    <div className="text-sm text-neutral-600">
                        Total bookings revenue:{" "}
                        <span className="font-bold text-neutral-900">
                            ${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </div>
                )}
            </div>

            {activeTab === "all" && isAdmin ? (
                <PropertyList
                    key="admin-all"
                    canManage={true}
                    adminMode={true}
                    initialIsAdmin={true}
                    userId={userId}
                    gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8"
                />
            ) : activeTab === "listings" ? (
                <PropertyList
                    key="my-listings"
                    landlord_id={userId}
                    canManage={true}
                    initialIsAdmin={isAdmin}
                    userId={userId}
                    gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8"
                />
            ) : loadingBookings ? (
                <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="p-5 rounded-2xl border border-neutral-200 animate-pulse flex gap-4">
                            <div className="w-28 h-28 rounded-xl bg-neutral-200 shrink-0" />
                            <div className="flex-1 space-y-3 py-1">
                                <div className="h-5 bg-neutral-200 rounded w-1/3" />
                                <div className="h-4 bg-neutral-200 rounded w-1/2" />
                                <div className="h-4 bg-neutral-200 rounded w-1/4" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : bookings.length === 0 ? (
                <div className="py-16 px-6 text-center rounded-3xl border border-dashed border-neutral-300 bg-neutral-50/40">
                    <h3 className="text-lg font-bold text-neutral-900">No guest bookings yet</h3>
                    <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
                        When guests reserve one of your properties, their stay details and contact link will appear right here.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {bookings.map((booking) => {
                        const status = getReservationStatus(booking.start_date, booking.end_date);
                        const imgSrc = formatImageUrl(booking.property.image_url) || "/beach1.jpg";
                        return (
                            <div
                                key={booking.id}
                                className="p-4 sm:p-5 rounded-2xl border border-neutral-200 bg-white shadow-2xs hover:shadow-sm transition-shadow flex flex-col md:flex-row gap-5"
                            >
                                <Link
                                    href={`/properties/${booking.property.id}/`}
                                    className="relative w-full md:w-44 h-44 md:h-36 rounded-xl overflow-hidden bg-neutral-100 shrink-0"
                                >
                                    <Image
                                        fill
                                        unoptimized
                                        src={imgSrc}
                                        alt={booking.property.title}
                                        className="object-cover hover:scale-105 transition-transform duration-300"
                                    />
                                </Link>

                                <div className="flex-1 flex flex-col justify-between gap-3">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <Link
                                                href={`/properties/${booking.property.id}/`}
                                                className="text-lg font-bold text-neutral-900 hover:text-airbnb transition-colors"
                                            >
                                                {booking.property.title}
                                            </Link>
                                            <p className="text-sm text-neutral-500 mt-0.5">
                                                {booking.start_date} &rarr; {booking.end_date} · {booking.number_of_nights} night{booking.number_of_nights === 1 ? "" : "s"} · {booking.guests} guest{booking.guests === 1 ? "" : "s"}
                                            </p>
                                        </div>

                                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${status.style}`}>
                                            {status.label}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-100">
                                        <div className="flex items-center gap-3">
                                            <UserAvatar
                                                avatarUrl={booking.guest?.avatar_url}
                                                name={booking.guest?.name}
                                                sizeClass="w-9 h-9"
                                                textClass="text-xs"
                                            />
                                            <div>
                                                <p className="text-sm font-semibold text-neutral-900">
                                                    {booking.guest?.name || "Guest"}
                                                </p>
                                                <p className="text-xs text-neutral-500">
                                                    Total paid: <span className="font-semibold text-neutral-800">${Number(booking.total_price).toFixed(2)}</span>
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            {booking.guest?.id && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleMessageGuest(booking.guest?.id)}
                                                    className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer"
                                                >
                                                    Message guest
                                                </button>
                                            )}
                                            {status.canCancel && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCancelTarget(booking)}
                                                    className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                                                >
                                                    Cancel booking
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <ConfirmModal
                isOpen={Boolean(cancelTarget)}
                onClose={() => setCancelTarget(null)}
                onConfirm={handleCancelConfirm}
                isLoading={isCancelling}
                title="Cancel guest reservation?"
                description={
                    cancelTarget
                        ? `Cancel ${cancelTarget.guest?.name || "this guest"}'s stay at "${cancelTarget.property.title}" (${cancelTarget.start_date} to ${cancelTarget.end_date})?`
                        : ""
                }
                confirmLabel="Cancel booking"
                cancelLabel="Keep booking"
                variant="danger"
            />
        </div>
    );
};

export default MyPropertiesClient;
