'use client';

import useAddPropertyModal from "@/app/hooks/usePropertyModal";
import useLoginModal from "@/app/hooks/useLoginModal";

interface AddPropertyProps {
    userId?: string | null;
}

const AddPropertyButton: React.FC<AddPropertyProps> = ({ userId }) => {
    const loginModal = useLoginModal();
    const addPropertyModal = useAddPropertyModal();

    const handleClick = () => {
        if (!userId) {
            loginModal.onOpen();
        } else {
            addPropertyModal.onOpen();
        }
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            className="hidden md:inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-neutral-800 rounded-full hover:bg-neutral-100 cursor-pointer transition-colors whitespace-nowrap"
        >
            List your property
        </button>
    );
};

export default AddPropertyButton;
