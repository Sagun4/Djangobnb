import { Suspense } from 'react';
import Categories from "./components/Categories";
import PropertyList, { PropertyType } from "./components/properties/PropertyList";
import BookingSuccessBanner from "./components/BookingSuccessBanner";
import apiService from "./services/apiService";

interface PropertiesApiResponse {
  data?: PropertyType[];
  favourites?: string[];
  favorites?: string[];
}

async function InitialPropertyList() {
  let initialProperties: PropertyType[] | undefined = undefined;

  try {
    const tmpProperties = await apiService.get<PropertiesApiResponse>('/api/properties/');
    if (tmpProperties && Array.isArray(tmpProperties.data)) {
      const favoritesList = tmpProperties.favourites || tmpProperties.favorites || [];
      initialProperties = tmpProperties.data.map((property) => ({
        ...property,
        is_favorite: favoritesList.includes(property.id),
      }));
    }
  } catch {
    // Fallback to client-side fetch in PropertyList
  }

  return <PropertyList initialProperties={initialProperties} />;
}

const PropertiesSkeleton = () => (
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

export default function Home() {
  return (
    <main className="max-w-375 mx-auto px-6">
      <Suspense fallback={null}>
        <BookingSuccessBanner />
      </Suspense>
      <Categories />
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
        <Suspense fallback={<PropertiesSkeleton />}>
          <InitialPropertyList />
        </Suspense>
      </div>
    </main>
  );
}
