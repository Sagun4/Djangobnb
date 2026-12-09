import { Suspense } from "react";
import Link from "next/link";
import ContactButton from "@/app/components/ContactButton";
import PropertyList from "@/app/components/properties/PropertyList";
import apiService from "@/app/services/apiService";
import { getUserId } from "@/app/lib/actions";
import UserAvatar from "@/app/components/UserAvatar";

interface LandlordProfile {
    id?: string;
    name?: string;
    avatar_url?: string | null;
    error?: string;
}

const LandlordDetailPage = async ({ params }: { params: Promise<{ id: string }> }) => {
    const resolvedParams = await params;
    const userId = await getUserId();

    let landlord: LandlordProfile | null = null;
    try {
        const res = await apiService.get<LandlordProfile>(`/api/auth/${resolvedParams.id}/`);
        if (res && res.id) {
            landlord = res;
        }
    } catch {
        landlord = null;
    }

    if (!landlord) {
        return (
            <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-20 text-center">
                <h1 className="text-2xl font-bold text-neutral-900">Host not found</h1>
                <p className="text-sm text-neutral-500 mt-2">We couldn&apos;t find this host profile.</p>
                <Link
                    href="/"
                    className="mt-6 inline-block px-6 py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
                >
                    Back to home
                </Link>
            </main>
        );
    }

    const isSelf = userId === resolvedParams.id;

    return (
        <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-8 pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <aside className="col-span-1">
                    <div className="lg:sticky lg:top-28 flex flex-col items-center p-7 rounded-3xl border border-neutral-200 bg-white shadow-lg text-center">
                        <UserAvatar
                            avatarUrl={landlord.avatar_url}
                            name={landlord.name}
                            sizeClass="w-32 h-32"
                            textClass="text-4xl"
                        />

                        <h1 className="mt-5 text-2xl font-bold text-neutral-900">{landlord.name}</h1>

                        <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-airbnb text-xs font-semibold">
                            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                                <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0 1 12 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 0 1 3.498 1.307 4.491 4.491 0 0 1 1.307 3.497A4.49 4.49 0 0 1 21.75 12a4.49 4.49 0 0 1-1.549 3.397 4.491 4.491 0 0 1-1.307 3.497 4.491 4.491 0 0 1-3.497 1.307A4.49 4.49 0 0 1 12 21.75a4.49 4.49 0 0 1-3.397-1.549 4.49 4.49 0 0 1-3.498-1.306 4.491 4.491 0 0 1-1.307-3.498A4.49 4.49 0 0 1 2.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 0 1 1.307-3.497 4.49 4.49 0 0 1 3.497-1.307Zm7.007 6.387a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z" clipRule="evenodd" />
                            </svg>
                            Airnest Host
                        </span>

                        <div className="w-full mt-6">
                            {isSelf ? (
                                <Link
                                    href="/myproperties/"
                                    className="block w-full py-3 px-5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold transition-colors"
                                >
                                    Manage my properties
                                </Link>
                            ) : (
                                <ContactButton
                                    userId={userId}
                                    landlordId={resolvedParams.id}
                                    className="w-full"
                                />
                            )}
                        </div>
                    </div>
                </aside>

                <div className="col-span-1 lg:col-span-3">
                    <div className="pb-5 mb-6 border-b border-neutral-200">
                        <h2 className="text-2xl font-bold text-neutral-900">
                            {landlord.name}&apos;s listings
                        </h2>
                        <p className="text-sm text-neutral-500 mt-1">
                            Explore stays hosted by {landlord.name}.
                        </p>
                    </div>

                    <Suspense fallback={null}>
                        <PropertyList
                            landlord_id={resolvedParams.id}
                            canManage={isSelf}
                            userId={userId}
                            gridClassName="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-8"
                        />
                    </Suspense>
                </div>
            </div>
        </main>
    );
};

export default LandlordDetailPage;
