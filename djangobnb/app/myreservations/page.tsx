import apiService from "../services/apiService";
import { getUserId } from "../lib/actions";
import MyReservationsClient, { ReservationItem } from "../components/properties/MyReservationsClient";
import AuthPrompt from "../components/AuthPrompt";

const MyReservationsPage = async () => {
    const userId = await getUserId();

    if (!userId) {
        return (
            <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-12">
                <AuthPrompt
                    title="Sign in to view your trips"
                    description="Log in to review upcoming reservations, message hosts, or manage your bookings."
                />
            </main>
        );
    }

    let reservations: ReservationItem[] = [];
    try {
        const response = await apiService.get<ReservationItem[] | { data?: ReservationItem[] }>(
            "/api/auth/myreservations/"
        );
        reservations = Array.isArray(response) ? response : response.data || [];
    } catch {
        reservations = [];
    }

    return (
        <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-8 pb-16">
            <div className="pb-6 mb-6 border-b border-neutral-200">
                <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">My trips</h1>
                <p className="text-sm text-neutral-500 mt-1">
                    Review your upcoming stays and past reservations.
                </p>
            </div>

            <MyReservationsClient initialReservations={reservations} />
        </main>
    );
};

export default MyReservationsPage;
