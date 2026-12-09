import Link from "next/link";
import Image from "next/image";
import SearchFilters from "./Searchfilters";
import UserNav from "./Usernav";
import { getUserId } from "@/app/lib/actions";
import AddProperty from "./AddProperty";

export default async function Navbar() {
    const userId = await getUserId();

    return (
        <nav className="w-full fixed top-0 left-0 h-20 border-b border-neutral-200/90 bg-white/95 backdrop-blur-md z-30">
            <div className="max-w-[1500px] h-full mx-auto px-4 sm:px-6">
                <div className="h-full flex items-center justify-between gap-3 sm:gap-4">
                    <Link href="/" className="flex items-center shrink-0 group overflow-hidden h-14 w-16 sm:w-20">
                        <Image
                            src="/airnest.png"
                            alt="Airnest Logo"
                            width={80}
                            height={80}
                            loading="eager"
                            className="h-16 w-16 sm:h-18 sm:w-18 object-contain scale-125 transition-transform duration-200 group-hover:scale-[1.3]"
                        />
                    </Link>

                    <div className="flex-1 flex justify-center min-w-0">
                        <SearchFilters />
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <AddProperty userId={userId} />
                        <UserNav userId={userId} />
                    </div>
                </div>
            </div>
        </nav>
    );
}
