'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import useToast from '@/app/hooks/useToast';

const BookingSuccessBanner = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const addToast = useToast((state) => state.addToast);
    const handledRef = useRef(false);

    const hasBookingSuccess = searchParams.get('booking_success') === 'true';
    const hasAddedSuccess = searchParams.get('added') === 'true';

    useEffect(() => {
        if (handledRef.current) return;

        if (hasBookingSuccess) {
            handledRef.current = true;
            addToast({
                variant: 'success',
                title: 'Booking confirmed!',
                body: 'Your trip has been added to My trips.',
                href: '/myreservations/',
            });
            router.replace('/');
        } else if (hasAddedSuccess) {
            handledRef.current = true;
            addToast({
                variant: 'success',
                title: 'Property published!',
                body: 'Your listing is now live on Airnest.',
            });
            router.replace('/');
        }
    }, [hasBookingSuccess, hasAddedSuccess, addToast, router]);

    return null;
};

export default BookingSuccessBanner;
