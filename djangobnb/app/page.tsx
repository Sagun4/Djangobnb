import { Suspense } from "react";
import Categories from "./components/Categories";
import PropertyList, { PropertyType } from "./components/properties/PropertyList";
import BookingSuccessBanner from "./components/BookingSuccessBanner";
import apiService from "./services/apiService";
import { getUserId } from "./lib/actions";

interface PropertiesApiResponse {
    data?: PropertyType[];
    favourites?: string[];
    favorites?: string[];
    is_admin?: boolean;
}

async function InitialPropertyList({ userId }: { userId: string | null }) {
    let initialProperties: PropertyType[] | undefined = undefined;
    let initialIsAdmin = false;

    try {
        const tmpProperties = await apiService.get<PropertiesApiResponse>("/api/properties/");
        if (tmpProperties && Array.isArray(tmpProperties.data)) {
            const favoritesList = tmpProperties.favourites || tmpProperties.favorites || [];
            initialIsAdmin = Boolean(tmpProperties.is_admin);
            initialProperties = tmpProperties.data.map((property) => ({
                ...property,
                is_favorite: favoritesList.includes(property.id),
            }));
        }
    } catch {
        // Fallback to client-side fetch in PropertyList
    }

    return (
        <PropertyList
            initialProperties={initialProperties}
            initialIsAdmin={initialIsAdmin}
            userId={userId}
        />
    );
}

const PropertiesSkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-8">
        {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="animate-pulse">
                <div className="aspect-[4/3] sm:aspect-square rounded-2xl bg-neutral-200" />
                <div className="mt-3 h-4 bg-neutral-200 rounded-md w-3/4" />
                <div className="mt-2 h-3 bg-neutral-200 rounded-md w-1/2" />
                <div className="mt-2 h-3.5 bg-neutral-200 rounded-md w-1/3" />
            </div>
        ))}
    </div>
);

export default async function Home() {
    const userId = await getUserId();

    return (
        <>
            <Categories />
            <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 pt-6 pb-16">
                <Suspense fallback={null}>
                    <BookingSuccessBanner />
                </Suspense>
                <Suspense fallback={<PropertiesSkeleton />}>
                    <InitialPropertyList userId={userId} />
                </Suspense>
            </main>
        </>
    );
}
