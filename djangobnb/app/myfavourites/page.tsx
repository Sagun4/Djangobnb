import { Suspense } from "react";
import PropertyList from "../components/properties/PropertyList";
import { getUserId } from "../lib/actions";
import AuthPrompt from "../components/AuthPrompt";

const MyFavoritesPage = async () => {
    const userId = await getUserId();

    if (!userId) {
        return (
            <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-12">
                <AuthPrompt
                    title="Sign in to see your favorites"
                    description="Log in to view and organize the stays you've saved for future trips."
                />
            </main>
        );
    }

    return (
        <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-8 pb-16">
            <div className="pb-6 mb-6 border-b border-neutral-200">
                <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">My favorites</h1>
                <p className="text-sm text-neutral-500 mt-1">
                    Stays you&apos;ve saved for quick access later.
                </p>
            </div>

            <Suspense fallback={null}>
                <PropertyList
                    favorites={true}
                    userId={userId}
                    gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8"
                />
            </Suspense>
        </main>
    );
};

export default MyFavoritesPage;
