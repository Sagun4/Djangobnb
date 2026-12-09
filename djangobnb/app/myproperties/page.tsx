import { Suspense } from "react";
import { getUserId } from "@/app/lib/actions";
import apiService from "@/app/services/apiService";
import MyPropertiesClient from "../components/properties/MyPropertiesClient";
import AuthPrompt from "../components/AuthPrompt";

interface MeResponse {
    is_admin?: boolean;
}

const MyPropertiesPage = async () => {
    const userId = await getUserId();

    if (!userId) {
        return (
            <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-12">
                <AuthPrompt
                    title="Sign in to manage your properties"
                    description="Log in to list a property, edit your listings, remove properties, and track guest bookings."
                />
            </main>
        );
    }

    let isAdmin = false;
    try {
        const me = await apiService.get<MeResponse>("/api/auth/me/");
        isAdmin = Boolean(me?.is_admin);
    } catch {
        isAdmin = false;
    }

    return (
        <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-8 pb-16">
            <Suspense fallback={null}>
                <MyPropertiesClient userId={userId} isAdmin={isAdmin} />
            </Suspense>
        </main>
    );
};

export default MyPropertiesPage;
