'use client';

import { format } from 'date-fns';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import PropertyListItem from "./PropertyListItem";
import apiService from '@/app/services/apiService';
import useSearchModal, { hasActiveSearchFilters } from '@/app/hooks/useSearchModal';
import useAddPropertyModal from '@/app/hooks/usePropertyModal';
import { getCategoryLabel } from '@/app/lib/categories';

export type PropertyType = {
    id: string;
    title: string;
    image_url: string | null;
    price_per_night: number | string;
    is_favorite: boolean;
    is_booked?: boolean;
    upcoming_bookings_count?: number;
    country?: string;
    country_code?: string;
    category?: string;
    bedrooms?: number;
    bathrooms?: number;
    guests?: number;
    landlord_id?: string;
    landlord_name?: string | null;
    can_manage?: boolean;
};

interface PropertiesApiResponse {
    data?: PropertyType[];
    favourites?: string[];
    favorites?: string[];
    is_admin?: boolean;
}

interface PropertyListProps {
    landlord_id?: string | null;
    favorites?: boolean | null;
    canManage?: boolean;
    adminMode?: boolean;
    initialIsAdmin?: boolean;
    userId?: string | null;
    initialProperties?: PropertyType[];
    gridClassName?: string;
}

const PropertyList: React.FC<PropertyListProps> = ({
    landlord_id,
    favorites,
    canManage = false,
    adminMode = false,
    initialIsAdmin = false,
    userId,
    initialProperties,
    gridClassName = "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-8",
}) => {
    const router = useRouter();
    const params = useSearchParams();
    const searchModal = useSearchModal();
    const propertyModal = useAddPropertyModal();
    const mutationVersion = propertyModal.mutationVersion;

    const query = searchModal.query;
    const country = query.country;
    const numGuests = query.guests;
    const numBathrooms = query.bathrooms;
    const numBedrooms = query.bedrooms;
    const checkinDate = query.checkIn;
    const checkoutDate = query.checkOut;
    const category = query.category;

    const [properties, setProperties] = useState<PropertyType[]>(initialProperties ?? []);
    const [isAdmin, setIsAdmin] = useState<boolean>(initialIsAdmin || adminMode);
    const [isLoading, setIsLoading] = useState<boolean>(initialProperties === undefined);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const hasUsedInitialData = useRef(false);
    const prevMutationVersion = useRef(mutationVersion);

    const isHomeFeed = !landlord_id && !favorites && !adminMode;
    const hasFilters = isHomeFeed && hasActiveSearchFilters(query);

    const markFavorite = (id: string, is_favorite: boolean) => {
        if (favorites && !is_favorite) {
            setProperties((prev) => prev.filter((property) => property.id !== id));
            return;
        }
        setProperties((prev) =>
            prev.map((property) =>
                property.id === id ? { ...property, is_favorite } : property
            )
        );
    };

    const handleDeleted = (id: string) => {
        setProperties((prev) => prev.filter((property) => property.id !== id));
    };

    const buildUrl = useCallback(() => {
        let url = '/api/properties/';

        if (adminMode) {
            return url;
        } else if (landlord_id) {
            url += `?landlord_id=${encodeURIComponent(landlord_id)}`;
        } else if (favorites) {
            url += '?favorites=true';
        } else {
            const qs = new URLSearchParams();
            if (country) qs.set('country', country);
            if (numGuests && numGuests > 0) qs.set('numGuests', String(numGuests));
            if (numBedrooms && numBedrooms > 0) qs.set('numBedrooms', String(numBedrooms));
            if (numBathrooms && numBathrooms > 0) qs.set('numBathrooms', String(numBathrooms));
            if (category) qs.set('category', category);
            if (checkinDate) qs.set('checkin', format(checkinDate, 'yyyy-MM-dd'));
            if (checkoutDate) qs.set('checkout', format(checkoutDate, 'yyyy-MM-dd'));

            const qsStr = qs.toString();
            if (qsStr) {
                url += `?${qsStr}`;
            }
        }

        return url;
    }, [adminMode, landlord_id, favorites, country, numGuests, numBedrooms, numBathrooms, category, checkinDate, checkoutDate]);

    const paramsKey = params.toString();

    useEffect(() => {
        const mutated = mutationVersion !== prevMutationVersion.current;
        prevMutationVersion.current = mutationVersion;

        const hasUrlOrFilterState = Boolean(
            landlord_id ||
            favorites ||
            hasFilters ||
            paramsKey ||
            mutated
        );

        if (!hasUsedInitialData.current && initialProperties !== undefined && !hasUrlOrFilterState) {
            hasUsedInitialData.current = true;
            return;
        }
        hasUsedInitialData.current = true;

        let active = true;
        const url = buildUrl();

        const fetchProperties = async () => {
            setIsLoading(true);
            setFetchError(null);
            try {
                const tmpProperties = await apiService.get<PropertiesApiResponse>(url);
                if (!active) return;
                const favoritesList = tmpProperties.favourites || tmpProperties.favorites || [];
                if (typeof tmpProperties.is_admin === 'boolean') {
                    setIsAdmin(tmpProperties.is_admin);
                }

                setProperties(
                    (tmpProperties.data || []).map((property) => ({
                        ...property,
                        is_favorite: favoritesList.includes(property.id),
                    }))
                );
            } catch {
                if (active) {
                    setFetchError("Unable to load stays right now. Please try again.");
                }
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
        hasFilters,
        paramsKey,
        initialProperties,
        mutationVersion,
    ]);

    const clearSingleFilter = (key: keyof typeof query) => {
        if (key === 'checkIn' || key === 'checkOut') {
            searchModal.setQuery({ ...query, checkIn: undefined, checkOut: undefined });
        } else if (key === 'guests' || key === 'bedrooms' || key === 'bathrooms') {
            searchModal.setQuery({ ...query, [key]: 0 });
        } else {
            searchModal.setQuery({ ...query, [key]: '' });
        }
    };

    const filterChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (isHomeFeed) {
        if (country) {
            filterChips.push({
                key: 'country',
                label: `Location: ${country}`,
                onRemove: () => clearSingleFilter('country'),
            });
        }
        if (category) {
            filterChips.push({
                key: 'category',
                label: getCategoryLabel(category),
                onRemove: () => clearSingleFilter('category'),
            });
        }
        if (checkinDate && checkoutDate) {
            filterChips.push({
                key: 'dates',
                label: `${format(checkinDate, 'MMM d')} – ${format(checkoutDate, 'MMM d')}`,
                onRemove: () => clearSingleFilter('checkIn'),
            });
        }
        if (numGuests > 0) {
            filterChips.push({
                key: 'guests',
                label: `${numGuests}+ guest${numGuests > 1 ? 's' : ''}`,
                onRemove: () => clearSingleFilter('guests'),
            });
        }
        if (numBedrooms > 0) {
            filterChips.push({
                key: 'bedrooms',
                label: `${numBedrooms}+ bedroom${numBedrooms > 1 ? 's' : ''}`,
                onRemove: () => clearSingleFilter('bedrooms'),
            });
        }
        if (numBathrooms > 0) {
            filterChips.push({
                key: 'bathrooms',
                label: `${numBathrooms}+ bathroom${numBathrooms > 1 ? 's' : ''}`,
                onRemove: () => clearSingleFilter('bathrooms'),
            });
        }
    }

    return (
        <div>
            {filterChips.length > 0 && (
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 py-3 px-4 rounded-2xl bg-neutral-50 border border-neutral-200/80">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-neutral-500 mr-1">
                            {isLoading ? "Searching..." : `${properties.length} stay${properties.length === 1 ? "" : "s"}`}
                        </span>
                        {filterChips.map((chip) => (
                            <span
                                key={chip.key}
                                className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 shadow-2xs"
                            >
                                {chip.label}
                                <button
                                    type="button"
                                    onClick={chip.onRemove}
                                    aria-label={`Remove ${chip.label} filter`}
                                    className="p-0.5 rounded-full hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900 cursor-pointer"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </span>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => searchModal.resetQuery()}
                        className="text-xs font-semibold text-neutral-700 hover:text-airbnb underline underline-offset-2 cursor-pointer"
                    >
                        Clear all
                    </button>
                </div>
            )}

            {fetchError ? (
                <div className="py-16 px-6 text-center rounded-2xl border border-neutral-200 bg-neutral-50/50">
                    <p className="text-base font-semibold text-neutral-800">{fetchError}</p>
                    <button
                        type="button"
                        onClick={() => propertyModal.notifyMutation()}
                        className="mt-4 px-5 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                        Retry
                    </button>
                </div>
            ) : isLoading && properties.length === 0 ? (
                <div className={gridClassName}>
                    {Array.from({ length: isHomeFeed ? 10 : 6 }).map((_, i) => (
                        <div key={i} className="animate-pulse">
                            <div className="aspect-[4/3] sm:aspect-square rounded-2xl bg-neutral-200" />
                            <div className="mt-3 h-4 bg-neutral-200 rounded-md w-3/4" />
                            <div className="mt-2 h-3 bg-neutral-200 rounded-md w-1/2" />
                            <div className="mt-2 h-3.5 bg-neutral-200 rounded-md w-1/3" />
                        </div>
                    ))}
                </div>
            ) : properties.length === 0 ? (
                <div className="py-20 px-6 text-center rounded-3xl border border-dashed border-neutral-300 bg-neutral-50/40">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-center text-neutral-500">
                        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                        </svg>
                    </div>

                    {favorites ? (
                        <>
                            <h3 className="text-lg font-bold text-neutral-900">No saved stays yet</h3>
                            <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
                                Tap the heart icon on any listing to save your favorite places for your next trip.
                            </p>
                            <button
                                type="button"
                                onClick={() => router.push('/')}
                                className="mt-6 px-6 py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
                            >
                                Explore stays
                            </button>
                        </>
                    ) : canManage ? (
                        <>
                            <h3 className="text-lg font-bold text-neutral-900">You haven&apos;t listed any properties yet</h3>
                            <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
                                Share your space with travelers around the world and start hosting on Airnest.
                            </p>
                            <button
                                type="button"
                                onClick={() => propertyModal.onOpen()}
                                className="mt-6 px-6 py-3 rounded-xl bg-gradient-to-r from-[#ff385c] to-[#e61e4d] text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer shadow-sm"
                            >
                                List your first property
                            </button>
                        </>
                    ) : landlord_id ? (
                        <>
                            <h3 className="text-lg font-bold text-neutral-900">No active listings</h3>
                            <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
                                This host doesn&apos;t have any properties listed at the moment.
                            </p>
                        </>
                    ) : hasFilters ? (
                        <>
                            <h3 className="text-lg font-bold text-neutral-900">No exact matches found</h3>
                            <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
                                Try adjusting or removing some of your search filters or exploring a different category.
                            </p>
                            <button
                                type="button"
                                onClick={() => searchModal.resetQuery()}
                                className="mt-6 px-6 py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
                            >
                                Reset all filters
                            </button>
                        </>
                    ) : (
                        <>
                            <h3 className="text-lg font-bold text-neutral-900">No properties available yet</h3>
                            <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
                                Be the first to host a unique stay on Airnest.
                            </p>
                        </>
                    )}
                </div>
            ) : (
                <div className={`${gridClassName} ${isLoading ? 'opacity-60 transition-opacity' : ''}`}>
                    {properties.map((property) => (
                        <PropertyListItem
                            key={property.id}
                            property={property}
                            markFavorite={(is_favorite: boolean) => markFavorite(property.id, is_favorite)}
                            isLandlordView={Boolean(landlord_id || adminMode)}
                            canManage={canManage}
                            isAdmin={isAdmin}
                            showHostName={adminMode}
                            userId={userId}
                            onDeleted={handleDeleted}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default PropertyList;
