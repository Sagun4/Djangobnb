import Image from "next/image";
import Link from "next/link";
import apiService, { formatImageUrl } from "@/app/services/apiService";
import ReservationSidebar from "@/app/components/properties/ReservationSidebar";
import { getUserId } from "@/app/lib/actions";
import UserAvatar from "@/app/components/UserAvatar";

interface PropertyDetail {
    id: string;
    title: string;
    description: string;
    price_per_night: number;
    image_url: string | null;
    bedrooms: number;
    bathrooms: number;
    guests: number;
    landlord: {
        id: string;
        name: string;
        avatar_url: string | null;
    };
}

interface PropertyDetailResponse {
    data?: PropertyDetail;
}

const PropertyDetailPage = async ({ params }: { params: Promise<{ id: string }> }) => {
    const resolvedParams = await params;
    const [response, userId] = await Promise.all([
        apiService.get<PropertyDetailResponse>(`/api/properties/${resolvedParams.id}/`),
        getUserId(),
    ]);
    const property = response.data;

    if (!property) {
        return (
            <main className="max-w-[1500px] mx-auto px-6 py-12">
                <p>Property not found.</p>
            </main>
        );
    }

    return (
        <main className="max-w-[1500px] mx-auto px-6 pb-6">
            <div className="w-full h-[64vh] mb-4 overflow-hidden rounded-xl relative">
                <Image
                    fill
                    src={formatImageUrl(property.image_url, 1400) || '/beach1.jpg'}
                    unoptimized
                    className="object-cover w-full h-full"
                    alt={property.title || "Property image"}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="py-6 pr-6 col-span-3">
                    <h1 className="mb-4 text-4xl">{property.title}</h1>

                    <span className="mb-6 block text-lg text-gray-600">
                        {property.guests} guests - {property.bedrooms} bedrooms - {property.bathrooms} bathroom
                    </span>

                    <hr />

                    <Link href={`/landlords/${property.landlord.id}/`} className="py-6 flex items-center space-x-4">
                        <UserAvatar
                            avatarUrl={property.landlord.avatar_url}
                            name={property.landlord.name}
                            sizeClass="w-12 h-12"
                            textClass="text-base"
                        />

                        <p><strong>{property.landlord.name}</strong> is your host</p>
                    </Link>

                    <hr />

                    <p className="mt-6 text-lg">
                        {property.description}
                    </p>
                </div>

                <ReservationSidebar property={property} userId={userId} />
            </div>
        </main>
    );
};

export default PropertyDetailPage;
