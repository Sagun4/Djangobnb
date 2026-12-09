'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Range, RangeKeyDict } from 'react-date-range';
import { addDays, differenceInCalendarDays, eachDayOfInterval, format, subDays } from 'date-fns';
import { useRouter } from 'next/navigation';
import DatePicker from '../forms/Calendar';
import apiService from '@/app/services/apiService';
import useLoginModal from '@/app/hooks/useLoginModal';
import useToast from '@/app/hooks/useToast';
import CustomButton from '../forms/CustomButton';

export type Property = {
    id: string;
    title?: string;
    guests: number;
    price_per_night: number | string;
    upcoming_bookings_count?: number;
    landlord?: {
        id: string;
        name: string;
    };
};

interface ReservationSidebarProps {
    userId: string | null;
    property: Property;
}

interface BookedReservation {
    start_date: string;
    end_date: string;
}

interface ReservationsResponse {
    data?: BookedReservation[];
}

interface BookingResponse {
    success?: boolean;
    error?: string;
}

const ReservationSidebar: React.FC<ReservationSidebarProps> = ({ property, userId }) => {
    const loginModal = useLoginModal();
    const toast = useToast();
    const router = useRouter();

    const isOwner = Boolean(userId && property.landlord?.id && userId === property.landlord.id);
    const price = parseFloat(String(property.price_per_night)) || 0;
    const maxGuests = Math.max(1, property.guests || 1);

    const [dateRange, setDateRange] = useState<Range>(() => ({
        startDate: new Date(),
        endDate: addDays(new Date(), 1),
        key: 'selection',
    }));
    const [bookedDates, setBookedDates] = useState<Date[]>([]);
    const [guests, setGuests] = useState<number>(1);
    const [error, setError] = useState<string | null>(null);
    const [isBooking, setIsBooking] = useState(false);

    const guestsRange = useMemo(
        () => Array.from({ length: maxGuests }, (_, i) => i + 1),
        [maxGuests]
    );

    const rawDays =
        dateRange.startDate && dateRange.endDate
            ? differenceInCalendarDays(dateRange.endDate, dateRange.startDate)
            : 1;
    const nights = rawDays > 0 ? rawDays : 1;
    const subtotal = price * nights;
    const fee = Math.round(subtotal * 5) / 100;
    const totalPrice = subtotal + fee;

    useEffect(() => {
        let active = true;

        const fetchReservations = async () => {
            try {
                const response = await apiService.get<ReservationsResponse>(
                    `/api/properties/${property.id}/reservations/`
                );
                if (!active) return;

                const reservations = response.data || [];
                const dates: Date[] = [];

                reservations.forEach((reservation) => {
                    const start = new Date(`${reservation.start_date}T00:00:00`);
                    const end = new Date(`${reservation.end_date}T00:00:00`);
                    // Disable occupied nights [start, end - 1 day] so back-to-back check-in on checkout day is allowed
                    const lastOccupiedNight = end > start ? subDays(end, 1) : start;
                    const range = eachDayOfInterval({ start, end: lastOccupiedNight });
                    dates.push(...range);
                });
                setBookedDates(dates);
            } catch {
                // Ignore failed reservation fetch
            }
        };

        fetchReservations();

        return () => {
            active = false;
        };
    }, [property.id]);

    const performBooking = async () => {
        if (isBooking || isOwner) return;
        setError(null);

        if (!userId) {
            loginModal.onOpen();
            return;
        }

        if (!dateRange.startDate || !dateRange.endDate) {
            setError('Please select check-in and check-out dates.');
            return;
        }

        const effectiveEnd =
            dateRange.endDate > dateRange.startDate
                ? dateRange.endDate
                : addDays(dateRange.startDate, 1);

        try {
            const stayNights = eachDayOfInterval({
                start: dateRange.startDate,
                end: subDays(effectiveEnd, 1),
            });

            const hasOverlap = stayNights.some((date) =>
                bookedDates.some(
                    (bookedDate) =>
                        date.getFullYear() === bookedDate.getFullYear() &&
                        date.getMonth() === bookedDate.getMonth() &&
                        date.getDate() === bookedDate.getDate()
                )
            );

            if (hasOverlap) {
                setError('Selected dates include nights that are already booked.');
                return;
            }
        } catch {
            // Fall through to authoritative server overlap check
        }

        setIsBooking(true);
        try {
            const formData = new FormData();
            formData.append('guests', String(guests));
            formData.append('start_date', format(dateRange.startDate, 'yyyy-MM-dd'));
            formData.append('end_date', format(effectiveEnd, 'yyyy-MM-dd'));

            const response = await apiService.post<BookingResponse>(
                `/api/properties/${property.id}/book/`,
                formData
            );

            if (response.success) {
                toast.addToast({
                    variant: 'success',
                    title: 'Reservation confirmed!',
                    body: `You booked ${nights} night${nights === 1 ? '' : 's'} starting ${format(dateRange.startDate, 'MMM d, yyyy')}.`,
                });
                router.push('/myreservations/');
                router.refresh();
            } else {
                setError(response.error || 'Something went wrong. Please try again.');
            }
        } catch {
            setError('Connection error. Please try again.');
        } finally {
            setIsBooking(false);
        }
    };

    const handleDateRangeChange = (ranges: RangeKeyDict) => {
        const selection = ranges.selection;
        if (!selection?.startDate || !selection?.endDate) return;

        setError(null);
        const newStartDate = new Date(selection.startDate);
        let newEndDate = new Date(selection.endDate);

        if (differenceInCalendarDays(newEndDate, newStartDate) < 1) {
            newEndDate = addDays(newStartDate, 1);
        }

        setDateRange({
            ...dateRange,
            startDate: newStartDate,
            endDate: newEndDate,
        });
    };

    if (isOwner) {
        const upcomingCount = property.upcoming_bookings_count || 0;
        return (
            <aside className="lg:sticky lg:top-28 h-fit p-6 rounded-2xl border border-neutral-200 bg-white shadow-lg space-y-5">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="text-2xl font-bold text-neutral-900">${price.toFixed(0)}</span>
                        <span className="text-sm text-neutral-500"> / night</span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-neutral-900 text-white text-xs font-semibold">
                        Your listing
                    </span>
                </div>

                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-1">
                    <p className="text-sm font-semibold text-neutral-900">You host this property</p>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                        {upcomingCount > 0
                            ? `You currently have ${upcomingCount} active or upcoming booking${upcomingCount > 1 ? 's' : ''} on this listing.`
                            : 'No upcoming bookings yet. Your listing is visible to guests.'}
                    </p>
                </div>

                <Link
                    href="/myproperties/"
                    className="block w-full py-3.5 px-5 text-center text-sm font-semibold rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white transition-colors"
                >
                    Open host dashboard
                </Link>
            </aside>
        );
    }

    return (
        <aside className="lg:sticky lg:top-28 h-fit p-6 rounded-2xl border border-neutral-200 bg-white shadow-xl space-y-5">
            <div className="flex items-baseline justify-between">
                <div>
                    <span className="text-2xl font-bold text-neutral-900">${price.toFixed(0)}</span>
                    <span className="text-sm text-neutral-500"> night</span>
                </div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    Instant book
                </span>
            </div>

            {/* Selected dates summary */}
            <div className="grid grid-cols-2 rounded-xl border border-neutral-300 overflow-hidden divide-x divide-neutral-300">
                <div className="p-3 bg-neutral-50/60">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Check-in</p>
                    <p className="text-sm font-semibold text-neutral-900 mt-0.5">
                        {dateRange.startDate ? format(dateRange.startDate, 'MMM d, yyyy') : 'Select'}
                    </p>
                </div>
                <div className="p-3 bg-neutral-50/60">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Check-out</p>
                    <p className="text-sm font-semibold text-neutral-900 mt-0.5">
                        {dateRange.endDate ? format(dateRange.endDate, 'MMM d, yyyy') : 'Select'}
                    </p>
                </div>
            </div>

            <div>
                <DatePicker
                    value={dateRange}
                    onChange={handleDateRangeChange}
                    bookedDates={bookedDates}
                />
                {bookedDates.length > 0 && (
                    <p className="mt-2 text-xs text-neutral-500 flex items-center gap-2">
                        <span className="inline-block w-3 h-3 rounded-xs bg-neutral-200 border border-neutral-300" />
                        Crossed-out dates are already reserved.
                    </p>
                )}
            </div>

            <div className="p-3 border border-neutral-300 rounded-xl bg-white">
                <label htmlFor="reservation-guests" className="mb-1 block font-bold text-[10px] uppercase tracking-wider text-neutral-500">
                    Guests
                </label>
                <select
                    id="reservation-guests"
                    value={guests}
                    onChange={(e) => {
                        setGuests(parseInt(e.target.value, 10));
                        setError(null);
                    }}
                    className="w-full text-sm font-semibold text-neutral-900 bg-transparent focus:outline-none cursor-pointer"
                >
                    {guestsRange.map((num) => (
                        <option key={num} value={num}>
                            {num} {num === 1 ? 'guest' : 'guests'}
                        </option>
                    ))}
                </select>
            </div>

            {error && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm font-medium">
                    {error}
                </div>
            )}

            <CustomButton
                label={isBooking ? 'Confirming reservation...' : userId ? 'Reserve' : 'Log in to reserve'}
                disabled={isBooking}
                onClick={performBooking}
                className="py-4 text-base"
            />

            <p className="text-xs text-center text-neutral-500">
                Free cancellation before check-in
            </p>

            <div className="space-y-2.5 pt-2 text-sm text-neutral-700">
                <div className="flex justify-between items-center">
                    <span className="underline decoration-neutral-300 underline-offset-2">
                        ${price.toFixed(2)} &times; {nights} night{nights === 1 ? '' : 's'}
                    </span>
                    <span>${subtotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center">
                    <span className="underline decoration-neutral-300 underline-offset-2">
                        Airnest service fee (5%)
                    </span>
                    <span>${fee.toFixed(2)}</span>
                </div>

                <hr className="border-neutral-200 my-2" />

                <div className="flex justify-between items-center text-base font-bold text-neutral-900">
                    <span>Total</span>
                    <span>${totalPrice.toFixed(2)}</span>
                </div>
            </div>
        </aside>
    );
};

export default ReservationSidebar;
