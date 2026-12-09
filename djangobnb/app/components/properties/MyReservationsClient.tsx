'use client';

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmModal from "../modals/ConfirmModal";
import apiService, { formatImageUrl } from "@/app/services/apiService";
import useToast from "@/app/hooks/useToast";

export interface ReservationItem {
    id: string;
    start_date: string;
    end_date: string;
    number_of_nights: number;
    guests?: number;
    total_price: string | number;
    landlord?: {
        id: string;
        name: string;
        avatar_url: string | null;
    } | null;
    property: {
        id: string;
        title: string;
        country?: string;
        image_url: string | null;
    };
}

interface CancelResponse {
    success?: boolean;
    error?: string;
}

interface StartConversationResponse {
    conversation_id?: string;
}

interface MyReservationsClientProps {
    initialReservations: ReservationItem[];
}

function getTripStatus(startDate: string, endDate: string) {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (endDate < todayStr) {
        return { label: "Completed", style: "bg-neutral-100 text-neutral-600", canCancel: false };
    }
    if (startDate <= todayStr && endDate >= todayStr) {
        return { label: "Active trip", style: "bg-emerald-50 text-emerald-700 border border-emerald-200", canCancel: true };
    }
    return { label: "Upcoming", style: "bg-sky-50 text-sky-700 border border-sky-200", canCancel: true };
}

const MyReservationsClient: React.FC<MyReservationsClientProps> = ({ initialReservations }) => {
    const router = useRouter();
    const toast = useToast();
    const [reservations, setReservations] = useState<ReservationItem[]>(initialReservations);
    const [cancelTarget, setCancelTarget] = useState<ReservationItem | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);

    const handleCancel = async () => {
        if (!cancelTarget || isCancelling) return;
        setIsCancelling(true);
        try {
            const res = await apiService.delete<CancelResponse>(
                `/api/properties/reservations/${cancelTarget.id}/cancel/`
            );
            if (res.success) {
                setReservations((prev) => prev.filter((item) => item.id !== cancelTarget.id));
                toast.addToast({
                    variant: "success",
                    title: "Reservation cancelled",
                    body: `Your trip to "${cancelTarget.property.title}" has been cancelled.`,
                });
                setCancelTarget(null);
                router.refresh();
            } else {
                toast.addToast({
                    variant: "error",
                    title: "Could not cancel reservation",
                    body: res.error || "Please try again.",
                });
            }
        } catch {
            toast.addToast({ variant: "error", title: "Connection error" });
        } finally {
            setIsCancelling(false);
        }
    };

    const handleMessageHost = async (landlordId?: string) => {
        if (!landlordId) return;
        try {
            const res = await apiService.get<StartConversationResponse>(`/api/chat/start/${landlordId}/`);
            if (res.conversation_id) {
                router.push(`/inbox/${res.conversation_id}/`);
            }
        } catch {
            toast.addToast({ variant: "error", title: "Could not start chat with host" });
        }
    };

    if (reservations.length === 0) {
        return (
            <div className="py-20 px-6 text-center rounded-3xl border border-dashed border-neutral-300 bg-neutral-50/40">
                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-center text-neutral-500">
                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                    </svg>
                </div>
                <h2 className="text-lg font-bold text-neutral-900">No trips booked yet</h2>
                <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
                    Time to dust off your bags and start planning your next adventure.
                </p>
                <Link
                    href="/"
                    className="mt-6 inline-block px-6 py-3 rounded-xl bg-gradient-to-r from-[#ff385c] to-[#e61e4d] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
                >
                    Start exploring
                </Link>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-5">
                {reservations.map((reservation) => {
                    const imageSrc = formatImageUrl(reservation.property.image_url) || "/beach1.jpg";
                    const status = getTripStatus(reservation.start_date, reservation.end_date);

                    return (
                        <div
                            key={reservation.id}
                            className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 bg-white shadow-2xs hover:shadow-md transition-shadow border border-neutral-200 rounded-2xl"
                        >
                            <Link
                                href={`/properties/${reservation.property.id}/`}
                                className="md:col-span-4 lg:col-span-3 relative overflow-hidden aspect-[4/3] md:aspect-square rounded-xl bg-neutral-100 block"
                            >
                                <Image
                                    fill
                                    src={imageSrc}
                                    unoptimized
                                    className="hover:scale-105 object-cover transition-transform duration-300"
                                    alt={reservation.property.title}
                                />
                            </Link>

                            <div className="md:col-span-8 lg:col-span-9 flex flex-col justify-between">
                                <div>
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <Link
                                                href={`/properties/${reservation.property.id}/`}
                                                className="text-xl font-bold text-neutral-900 hover:text-airbnb transition-colors"
                                            >
                                                {reservation.property.title}
                                            </Link>
                                            {reservation.property.country && (
                                                <p className="text-sm text-neutral-500 mt-0.5">{reservation.property.country}</p>
                                            )}
                                        </div>

                                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${status.style}`}>
                                            {status.label}
                                        </span>
                                    </div>

                                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                                            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Check-in</p>
                                            <p className="text-sm font-semibold text-neutral-900 mt-0.5">{reservation.start_date}</p>
                                        </div>
                                        <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                                            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Check-out</p>
                                            <p className="text-sm font-semibold text-neutral-900 mt-0.5">{reservation.end_date}</p>
                                        </div>
                                        <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                                            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Duration</p>
                                            <p className="text-sm font-semibold text-neutral-900 mt-0.5">
                                                {reservation.number_of_nights} night{reservation.number_of_nights === 1 ? "" : "s"}
                                            </p>
                                        </div>
                                        <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-100">
                                            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">Total paid</p>
                                            <p className="text-sm font-bold text-neutral-900 mt-0.5">
                                                ${Number(reservation.total_price).toFixed(2)}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-5 pt-4 border-t border-neutral-100 flex flex-wrap items-center gap-3">
                                    <Link
                                        href={`/properties/${reservation.property.id}/`}
                                        className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold rounded-xl transition-colors"
                                    >
                                        View property
                                    </Link>

                                    {reservation.landlord?.id && (
                                        <button
                                            type="button"
                                            onClick={() => handleMessageHost(reservation.landlord?.id)}
                                            className="px-5 py-2.5 border border-neutral-300 hover:bg-neutral-50 text-neutral-800 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                                        >
                                            Message host
                                        </button>
                                    )}

                                    {status.canCancel && (
                                        <button
                                            type="button"
                                            onClick={() => setCancelTarget(reservation)}
                                            className="sm:ml-auto px-4 py-2.5 border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                                        >
                                            Cancel reservation
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <ConfirmModal
                isOpen={Boolean(cancelTarget)}
                onClose={() => setCancelTarget(null)}
                onConfirm={handleCancel}
                isLoading={isCancelling}
                title="Cancel your reservation?"
                description={
                    cancelTarget
                        ? `Are you sure you want to cancel your stay at "${cancelTarget.property.title}" (${cancelTarget.start_date} to ${cancelTarget.end_date})?`
                        : ""
                }
                confirmLabel="Cancel reservation"
                cancelLabel="Keep trip"
                variant="danger"
            />
        </>
    );
};

export default MyReservationsClient;
