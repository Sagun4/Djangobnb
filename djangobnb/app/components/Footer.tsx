import Link from "next/link";

const Footer = () => {
    return (
        <footer className="mt-auto border-t border-neutral-200 bg-neutral-50/70">
            <div className="max-w-[1500px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-neutral-500">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="font-semibold text-neutral-800">Airnest (DjangoBnB)</span>
                    <span>·</span>
                    <span>© {new Date().getFullYear()} All rights reserved</span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-5">
                    <Link href="/" className="hover:text-neutral-900 transition-colors">
                        Explore
                    </Link>
                    <Link href="/myproperties/" className="hover:text-neutral-900 transition-colors">
                        Host dashboard
                    </Link>
                    <Link href="/myreservations/" className="hover:text-neutral-900 transition-colors">
                        My trips
                    </Link>
                    <Link href="/myfavourites/" className="hover:text-neutral-900 transition-colors">
                        Favorites
                    </Link>
                    <Link href="/inbox/" className="hover:text-neutral-900 transition-colors">
                        Inbox
                    </Link>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
