import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Navbar from "./components/Navbar/navbar";
import "./globals.css";
import LoginModal from "./components/modals/LoginModal";
import SignupModal from "./components/modals/SignupModal";
import AddPropertyModal from "./components/modals/AddPropertyModal";
import SearchModal from "./components/modals/SearchModal";
import ProfileModal from "./components/modals/ProfileModal";
import NotificationListener from "./components/NotificationListener";
import ToastContainer from "./components/ToastContainer";
import Footer from "./components/Footer";
import { getUserId } from "./lib/actions";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Airnest — Vacation Rentals, Cabins, Beach Houses & Unique Stays",
    description:
        "Discover unique stays, beachfront villas, mountain cabins, and city apartments. Book seamlessly or host your own space on Airnest (DjangoBnB).",
};

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const userId = await getUserId();

    return (
        <html
            lang="en"
            className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
        >
            <body className="min-h-full flex flex-col bg-white text-neutral-900">
                <Navbar />
                <NotificationListener userId={userId} />
                <ToastContainer />
                <div className="pt-20 flex-1 flex flex-col">
                    {children}
                </div>
                <Footer />
                <LoginModal />
                <SearchModal />
                <SignupModal />
                <AddPropertyModal />
                <ProfileModal />
            </body>
        </html>
    );
}
