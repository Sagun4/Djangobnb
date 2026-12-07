'use client';

import { useState, useEffect } from 'react';
import { Range, RangeKeyDict } from 'react-date-range';
import { differenceInDays, eachDayOfInterval, format } from 'date-fns';
import { useRouter } from 'next/navigation';
import DatePicker from '../forms/Calendar';
import apiService from '@/app/services/apiService';
import useLoginModal from '@/app/hooks/useLoginModal';

const initialDateRange: Range = {
    startDate: new Date(),
    endDate: new Date(),
    key: 'selection'
};

export type Property = {
    id: string;
    guests: number;
    price_per_night: number;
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
    const router = useRouter();

    const price = parseFloat(String(property.price_per_night));
    const [dateRange, setDateRange] = useState<Range>(initialDateRange);
    const [bookedDates, setBookedDates] = useState<Date[]>([]);
    const [guests, setGuests] = useState<number>(1);
    const [error, setError] = useState<string | null>(null);
    const [isBooking, setIsBooking] = useState(false);

    const guestsRange = Array.from({ length: property.guests }, (_, i) => i + 1);

    // Derive nights, fee, and total directly from dateRange and price
    const rawDays =
        dateRange.startDate && dateRange.endDate
            ? differenceInDays(dateRange.endDate, dateRange.startDate)
            : 1;
    const nights = rawDays > 0 ? rawDays : 1;
    const fee = ((price * nights) / 100) * 5;
    const totalPrice = price * nights + fee;

    const performBooking = async () => {
        if (isBooking) return;
        setError(null);

        if (!userId) {
            loginModal.onOpen();
            return;
        }

        if (!dateRange.startDate || !dateRange.endDate) return;

        try {
            const range = eachDayOfInterval({
                start: dateRange.startDate,
                end: dateRange.endDate
            });

            const hasOverlap = range.some((date) =>
                bookedDates.some((bookedDate) =>
                    date.getFullYear() === bookedDate.getFullYear() &&
                    date.getMonth() === bookedDate.getMonth() &&
                    date.getDate() === bookedDate.getDate()
                )
            );

            if (hasOverlap) {
                setError('This property is already booked for the selected dates.');
                return;
            }
        } catch {
            // Proceed to server-side overlap validation
        }

        setIsBooking(true);
        try {
            const formData = new FormData();
            formData.append('guests', guests.toString());
            formData.append('start_date', format(dateRange.startDate, 'yyyy-MM-dd'));
            formData.append('end_date', format(dateRange.endDate, 'yyyy-MM-dd'));
            formData.append('number_of_nights', nights.toString());
            formData.append('total_price', totalPrice.toFixed(2));

            const response = await apiService.post<BookingResponse>(`/api/properties/${property.id}/book/`, formData);

            if (response.success) {
                router.push('/?booking_success=true');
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
        const newEndDate = new Date(selection.endDate);

        if (newEndDate <= newStartDate) {
            newEndDate.setDate(newStartDate.getDate() + 1);
        }
        setDateRange({
            ...dateRange,
            startDate: newStartDate,
            endDate: newEndDate,
        });
    };

    useEffect(() => {
        let active = true;

        const fetchReservations = async () => {
            try {
                const response = await apiService.get<ReservationsResponse>(`/api/properties/${property.id}/reservations/`);
                if (!active) return;

                const reservations = response.data || [];
                const dates: Date[] = [];

                reservations.forEach((reservation) => {
                    const range = eachDayOfInterval({
                        start: new Date(reservation.start_date + 'T00:00:00'),
                        end: new Date(reservation.end_date + 'T00:00:00')
                    });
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

    return (
        <aside className="mt-6 p-6 col-span-2 rounded-xl border border-gray-300 shadow-xl">
            <h2 className="mb-5 text-2xl">${price.toFixed(2)} per night</h2>
            <DatePicker
                value={dateRange}
                onChange={handleDateRangeChange}
                bookedDates={bookedDates}
            />
            <div className="mb-6 p-3 border border-gray-400 rounded-xl">
                <label className="mb-2 block font-bold text-xs">Guests</label>

                <select
                    value={guests}
                    onChange={(e) => {
                        setGuests(parseInt(e.target.value, 10));
                        setError(null);
                    }}
                    className="w-full -ml-1 text-xm"
                >
                    {guestsRange.map((num) => (
                        <option key={num} value={num}>
                            {num} {num === 1 ? 'guest' : 'guests'}
                        </option>
                    ))}
                </select>
            </div>

            {error && (
                <div className="mb-4 p-4 bg-airbnb text-white rounded-xl text-sm font-semibold transition-all duration-300">
                    {error}
                </div>
            )}

            <div
                onClick={performBooking}
                className="w-full mb-6 py-6 text-center text-white bg-airbnb hover:bg-airbnb-dark rounded-xl cursor-pointer"
            >
                {isBooking ? 'Booking...' : 'Book'}
            </div>

            <div className="mb-4 flex justify-between align-center">
                <p>${price.toFixed(2)} * {nights} nights</p>
                <p>${(price * nights).toFixed(2)}</p>
            </div>

            <div className="mb-4 flex justify-between align-center">
                <p>Djangobnb fee</p>
                <p>${fee.toFixed(2)}</p>
            </div>

            <hr />

            <div className="mt-4 flex justify-between align-center font-bold">
                <p>Total</p>
                <p>${totalPrice.toFixed(2)}</p>
            </div>
        </aside>
    );
};

export default ReservationSidebar;
