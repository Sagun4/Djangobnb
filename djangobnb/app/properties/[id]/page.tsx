import Image from "next/image";
import Link from "next/link";
import apiService, { formatImageUrl } from "@/app/services/apiService";
import ReservationSidebar from "@/app/components/properties/ReservationSidebar";
import PropertyHeaderActions from "@/app/components/properties/PropertyHeaderActions";
import ContactButton from "@/app/components/ContactButton";
import { getUserId } from "@/app/lib/actions";
import UserAvatar from "@/app/components/UserAvatar";
import { getCategoryLabel } from "@/app/lib/categories";

interface PropertyDetail {
    id: string;
    title: string;
    description: string;
    price_per_night: number | string;
    image_url: string | null;
    bedrooms: number;
    bathrooms: number;
    guests: number;
    country: string;
    country_code: string;
    category: string;
    is_favorite?: boolean;
    upcoming_bookings_count?: number;
    can_manage?: boolean;
    landlord: {
        id: string;
        name: string;
        avatar_url: string | null;
    };
}

interface PropertyDetailResponse {
    data?: PropertyDetail;
    is_admin?: boolean;
}

const PropertyDetailPage = async ({ params }: { params: Promise<{ id: string }> }) => {
    const resolvedParams = await params;
    const userId = await getUserId();

    let property: PropertyDetail | undefined = undefined;
    let isAdmin = false;
    try {
        const response = await apiService.get<PropertyDetailResponse>(
            `/api/properties/${resolvedParams.id}/`
        );
        property = response?.data;
        isAdmin = Boolean(response?.is_admin);
    } catch {
        property = undefined;
    }

    if (!property) {
        return (
            <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-20 text-center">
                <h1 className="text-2xl font-bold text-neutral-900">Property not found</h1>
                <p className="text-sm text-neutral-500 mt-2">
                    This listing may have been removed by the host or the link is incorrect.
                </p>
                <Link
                    href="/"
                    className="mt-6 inline-block px-6 py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
                >
                    Back to all stays
                </Link>
            </main>
        );
    }

    const isOwner = Boolean(userId && property.landlord?.id === userId);
    const canManage = Boolean(isOwner || isAdmin || property.can_manage);
    const isAdminOverride = Boolean(isAdmin && !isOwner);
    const categoryLabel = getCategoryLabel(property.category);

    return (
        <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 pb-16">
            {/* Top breadcrumb + actions */}
            <div className="mb-5">
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 hover:text-neutral-900 transition-colors mb-3"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                    </svg>
                    All stays
                </Link>

                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-neutral-900 tracking-tight">
                            {property.title}
                        </h1>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-neutral-600">
                            {property.country && (
                                <span className="inline-flex items-center gap-1 font-semibold text-neutral-800">
                                    <svg className="w-4 h-4 text-airbnb" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                                    </svg>
                                    {property.country}
                                </span>
                            )}
                            {property.category && (
                                <>
                                    <span className="text-neutral-300">·</span>
                                    <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-700 text-xs font-semibold">
                                        {categoryLabel}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    <PropertyHeaderActions
                        property={property}
                        userId={userId}
                        canManage={canManage}
                        isAdminOverride={isAdminOverride}
                    />
                </div>
            </div>

            {/* Hero Image */}
            <div className="w-full h-[42vh] sm:h-[54vh] lg:h-[60vh] mb-8 overflow-hidden rounded-2xl relative bg-neutral-100 shadow-sm">
                <Image
                    fill
                    src={formatImageUrl(property.image_url, 1400) || "/beach1.jpg"}
                    unoptimized
                    className="object-cover w-full h-full"
                    alt={property.title || "Property image"}
                />
            </div>

            {/* Main Content + Sticky Reservation Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
                <div className="col-span-1 lg:col-span-3 space-y-8">
                    {/* Capacity summary */}
                    <div className="pb-6 border-b border-neutral-200">
                        <h2 className="text-xl font-bold text-neutral-900">
                            Entire {categoryLabel.toLowerCase()} stay in {property.country || "a great location"}
                        </h2>
                        <p className="mt-1.5 text-sm sm:text-base text-neutral-600">
                            {property.guests} {property.guests === 1 ? "guest" : "guests"} ·{" "}
                            {property.bedrooms === 0
                                ? "Studio"
                                : `${property.bedrooms} ${property.bedrooms === 1 ? "bedroom" : "bedrooms"}`}{" "}
                            · {property.bathrooms} {property.bathrooms === 1 ? "bathroom" : "bathrooms"}
                        </p>
                    </div>

                    {/* Host card */}
                    <div className="pb-6 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <Link
                            href={`/landlords/${property.landlord.id}/`}
                            className="flex items-center gap-4 group"
                        >
                            <UserAvatar
                                avatarUrl={property.landlord.avatar_url}
                                name={property.landlord.name}
                                sizeClass="w-14 h-14"
                                textClass="text-lg"
                            />
                            <div>
                                <p className="text-base font-bold text-neutral-900 group-hover:text-airbnb transition-colors">
                                    Hosted by {property.landlord.name}
                                </p>
                                <p className="text-xs text-neutral-500 mt-0.5">
                                    View host profile &amp; all listings
                                </p>
                            </div>
                        </Link>

                        {!isOwner && (
                            <ContactButton
                                userId={userId}
                                landlordId={property.landlord.id}
                                variant="outline"
                                label="Contact host"
                            />
                        )}
                    </div>

                    {/* Highlights */}
                    <div className="pb-6 border-b border-neutral-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-start gap-3">
                            <svg className="w-6 h-6 text-neutral-800 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
                            </svg>
                            <div>
                                <p className="text-sm font-semibold text-neutral-900">Verified dates</p>
                                <p className="text-xs text-neutral-500 mt-0.5">Real-time availability with instant confirmation.</p>
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-100 flex items-start gap-3">
                            <svg className="w-6 h-6 text-neutral-800 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                            </svg>
                            <div>
                                <p className="text-sm font-semibold text-neutral-900">Flexible cancellation</p>
                                <p className="text-xs text-neutral-500 mt-0.5">Cancel upcoming trips directly from My trips.</p>
                            </div>
                        </div>
                    </div>

                    {/* About this place */}
                    <div>
                        <h3 className="text-lg font-bold text-neutral-900 mb-3">About this place</h3>
                        <p className="text-base text-neutral-700 leading-relaxed whitespace-pre-line">
                            {property.description}
                        </p>
                    </div>
                </div>

                <div className="col-span-1 lg:col-span-2">
                    <ReservationSidebar property={property} userId={userId} />
                </div>
            </div>
        </main>
    );
};

export default PropertyDetailPage;
