'use client';

import { format } from 'date-fns';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import PropertyListItem from "./PropertyListItem";
import apiService from '@/app/services/apiService';
import useSearchModal from '@/app/hooks/useSearchModal';

export type PropertyType = {
    id: string;
    title: string;
    image_url: string;
    price_per_night: number;
    is_favorite: boolean;
    is_booked?: boolean;
};

interface PropertiesApiResponse {
    data?: PropertyType[];
    favourites?: string[];
    favorites?: string[];
}

interface PropertyListProps {
    landlord_id?: string | null;
    favorites?: boolean | null;
    initialProperties?: PropertyType[];
}

const PropertyList: React.FC<PropertyListProps> = ({
    landlord_id,
    favorites,
    initialProperties,
}) => {
    const params = useSearchParams();
    const searchModal = useSearchModal();
    const country = searchModal.query.country;
    const numGuests = searchModal.query.guests;
    const numBathrooms = searchModal.query.bathrooms;
    const numBedrooms = searchModal.query.bedrooms;
    const checkinDate = searchModal.query.checkIn;
    const checkoutDate = searchModal.query.checkOut;
    const category = searchModal.query.category;
    const [properties, setProperties] = useState<PropertyType[]>(initialProperties ?? []);
    const [isLoading, setIsLoading] = useState<boolean>(initialProperties === undefined);
    const hasUsedInitialData = useRef(false);

    const markFavorite = (id: string, is_favorite: boolean) => {
        setProperties((prev) =>
            prev.map((property) =>
                property.id === id ? { ...property, is_favorite } : property
            )
        );
    };

    const buildUrl = useCallback(() => {
        let url = '/api/properties/';

        if (landlord_id) {
            url += `?landlord_id=${landlord_id}`;
        } else if (favorites) {
            url += '?favorites=true';
        } else {
            let urlQuery = '';

            if (country) urlQuery += '&country=' + encodeURIComponent(country);
            if (numGuests) urlQuery += '&numGuests=' + numGuests;
            if (numBedrooms) urlQuery += '&numBedrooms=' + numBedrooms;
            if (numBathrooms) urlQuery += '&numBathrooms=' + numBathrooms;
            if (category) urlQuery += '&category=' + encodeURIComponent(category);
            if (checkinDate) urlQuery += '&checkin=' + format(checkinDate, 'yyyy-MM-dd');
            if (checkoutDate) urlQuery += '&checkout=' + format(checkoutDate, 'yyyy-MM-dd');

            if (urlQuery.length) {
                url += '?' + urlQuery.substring(1);
            }
        }

        return url;
    }, [landlord_id, favorites, country, numGuests, numBedrooms, numBathrooms, category, checkinDate, checkoutDate]);

    const paramsKey = params.toString();

    useEffect(() => {
        const hasFilters = Boolean(
            landlord_id ||
            favorites ||
            country ||
            (numGuests && numGuests > 1) ||
            numBathrooms ||
            numBedrooms ||
            checkinDate ||
            checkoutDate ||
            category ||
            paramsKey
        );

        if (!hasUsedInitialData.current && initialProperties !== undefined && !hasFilters) {
            hasUsedInitialData.current = true;
            return;
        }
        hasUsedInitialData.current = true;

        let active = true;
        const url = buildUrl();

        const fetchProperties = async () => {
            setIsLoading(true);
            try {
                const tmpProperties = await apiService.get<PropertiesApiResponse>(url);
                if (!active) return;
                const favoritesList = tmpProperties.favourites || tmpProperties.favorites || [];

                setProperties((tmpProperties.data || []).map((property) => ({
                    ...property,
                    is_favorite: favoritesList.includes(property.id),
                })));
            } finally {
                if (active) setIsLoading(false);
            }
        };

        fetchProperties();

        return () => {
            active = false;
        };
    }, [
        buildUrl,
        landlord_id,
        favorites,
        country,
        numGuests,
        numBathrooms,
        numBedrooms,
        checkinDate,
        checkoutDate,
        category,
        paramsKey,
        initialProperties,
    ]);

    if (isLoading && properties.length === 0) {
        return (
            <>
                {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="p-4 animate-pulse">
                        <div className="aspect-square rounded-xl bg-gray-200" />
                        <div className="mt-3 h-4 bg-gray-200 rounded w-3/4" />
                        <div className="mt-2 h-3 bg-gray-200 rounded w-1/2" />
                    </div>
                ))}
            </>
        );
    }

    return (
        <>
            {properties.map((property) => (
                <PropertyListItem
                    key={property.id}
                    property={property}
                    markFavorite={(is_favorite: boolean) => markFavorite(property.id, is_favorite)}
                    isLandlordView={!!landlord_id}
                />
            ))}
        </>
    );
};

export default PropertyList;
