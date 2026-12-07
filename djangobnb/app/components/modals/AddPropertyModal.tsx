'use client';

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "./Modal";
import CustomButton from "../forms/CustomButton";
import useAddPropertyModal from "@/app/hooks/usePropertyModal";
import Categories from "../addproperty/Categories";
import SelectCountry, { SelectCountryValue } from "../forms/SelectCountry";
import apiService from "@/app/services/apiService";

interface CreatePropertyResponse {
    success?: boolean;
    data?: unknown;
    errors?: Record<string, unknown>;
    [key: string]: unknown;
}

const AddPropertyModal = () => {
    const addPropertyModal = useAddPropertyModal();
    const router = useRouter();
    const [currentStep, setCurrentStep] = useState(1);
    const [dataTitle, setDataTitle] = useState("");
    const [errors, setErrors] = useState<string[]>([]);
    const [dataDescription, setDataDescription] = useState("");
    const [dataCategory, setDataCategory] = useState("");
    const [dataPrice, setDataPrice] = useState('');
    const [dataBedrooms, setDataBedrooms] = useState('');
    const [dataBathrooms, setDataBathrooms] = useState('');
    const [dataGuests, setDataGuests] = useState('');
    const [dataCountry, setDataCountry] = useState<SelectCountryValue>();
    const [dataImage, setDataImage] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const resetForm = () => {
        setCurrentStep(1);
        setDataTitle("");
        setDataDescription("");
        setDataCategory("");
        setDataPrice('');
        setDataBedrooms('');
        setDataBathrooms('');
        setDataGuests('');
        setDataCountry(undefined);
        setDataImage(null);
        setErrors([]);
        setIsSubmitting(false);
    };

    const handleClose = () => {
        resetForm();
        addPropertyModal.onClose();
    };

    const setImage = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setDataImage(e.target.files[0]);
        }
    };

    const submitForm = async () => {
        if (isSubmitting) return;

        if (!dataCategory || !dataTitle || !dataDescription || !dataPrice || !dataCountry || !dataImage) {
            setErrors(['Please complete all required fields and upload an image.']);
            return;
        }

        setIsSubmitting(true);
        setErrors([]);

        try {
            const formData = new FormData();
            formData.append('title', dataTitle);
            formData.append('description', dataDescription);
            formData.append('category', dataCategory);
            formData.append('price_per_night', dataPrice);
            formData.append('bedrooms', dataBedrooms || '1');
            formData.append('bathrooms', dataBathrooms || '1');
            formData.append('guests', dataGuests || '1');
            formData.append('country', dataCountry.label);
            formData.append('country_code', dataCountry.value);
            formData.append('images', dataImage);

            const response = await apiService.post<CreatePropertyResponse>('/api/properties/create/', formData);

            if (response.success) {
                resetForm();
                addPropertyModal.onClose();
                router.push('/?added=true');
                router.refresh();
            } else {
                const source = (response.errors && typeof response.errors === 'object'
                    ? response.errors
                    : response) as Record<string, unknown>;
                const tmpErrors: string[] = Object.entries(source)
                    .filter(([key]) => key !== 'success')
                    .map(([key, error]) => {
                        if (Array.isArray(error)) {
                            return `${key}: ${error.join(' ')}`;
                        }
                        if (typeof error === 'object' && error !== null) {
                            return `${key}: ${JSON.stringify(error)}`;
                        }
                        return String(error);
                    });
                setErrors(tmpErrors.length ? tmpErrors : ['Failed to create property. Please check your inputs.']);
            }
        } catch {
            setErrors(['Connection error. Please try again.']);
        } finally {
            setIsSubmitting(false);
        }
    };

    const content = (
        <>
            {currentStep === 1 ? (
                <>
                    <h2 className="text-xl font-bold mb-4">Choose Category</h2>
                    <Categories
                        dataCategory={dataCategory}
                        setCategory={setDataCategory}
                    />
                    <CustomButton
                        label="Next"
                        onClick={() => setCurrentStep(2)}
                    />
                </>
            ) : currentStep === 2 ? (
                <>
                    <h2 className="text-xl font-bold mb-4">Describe Your Property</h2>
                    <div className="pt-3 pb-6 space-y-4">
                        <div className="flex flex-col space-y-4 mb-4">
                            <label>Title</label>
                            <input
                                type="text"
                                value={dataTitle}
                                onChange={(e) => setDataTitle(e.target.value)}
                                className="w-full p-4 border border-gray-600 rounded-xl"
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label>Description</label>
                            <textarea
                                value={dataDescription}
                                onChange={(e) => setDataDescription(e.target.value)}
                                className="w-full h-50 p-4 border border-gray-600 rounded-xl"
                            ></textarea>
                        </div>
                    </div>

                    <CustomButton
                        className="mb-2 bg-black hover:bg-gray-800"
                        label="Previous"
                        onClick={() => setCurrentStep(1)}
                    />

                    <CustomButton
                        label="Next"
                        onClick={() => setCurrentStep(3)}
                    />
                </>
            ) : currentStep === 3 ? (
                <>
                    <h2 className="mb-6 text-2xl">Details</h2>

                    <div className="pt-3 pb-6 space-y-4">
                        <div className="flex flex-col space-y-2">
                            <label>Price per night</label>
                            <input
                                type="number"
                                value={dataPrice}
                                onChange={(e) => setDataPrice(e.target.value)}
                                className="w-full p-4 border border-gray-600 rounded-xl"
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label>Bedrooms</label>
                            <input
                                type="number"
                                value={dataBedrooms}
                                onChange={(e) => setDataBedrooms(e.target.value)}
                                className="w-full p-4 border border-gray-600 rounded-xl"
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label>Bathrooms</label>
                            <input
                                type="number"
                                value={dataBathrooms}
                                onChange={(e) => setDataBathrooms(e.target.value)}
                                className="w-full p-4 border border-gray-600 rounded-xl"
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label>Maximum number of guests</label>
                            <input
                                type="number"
                                value={dataGuests}
                                onChange={(e) => setDataGuests(e.target.value)}
                                className="w-full p-4 border border-gray-600 rounded-xl"
                            />
                        </div>
                    </div>

                    <CustomButton
                        label="Previous"
                        className="mb-2 bg-black hover:bg-gray-800"
                        onClick={() => setCurrentStep(2)}
                    />

                    <CustomButton
                        label="Next"
                        onClick={() => setCurrentStep(4)}
                    />
                </>
            ) : currentStep === 4 ? (
                <>
                    <h2 className="mb-6 text-2xl">Location</h2>

                    <div className="pt-3 pb-6 space-y-4">
                        <SelectCountry
                            value={dataCountry}
                            onChange={(value) => setDataCountry(value as SelectCountryValue)}
                        />
                    </div>

                    <CustomButton
                        label="Previous"
                        className="mb-2 bg-black hover:bg-gray-800"
                        onClick={() => setCurrentStep(3)}
                    />

                    <CustomButton
                        label="Next"
                        onClick={() => setCurrentStep(5)}
                    />
                </>
            ) : (
                <>
                    <h2 className="mb-6 text-2xl">Image</h2>

                    <div className="pt-3 pb-6 space-y-4">
                        <div className="py-4 px-6 bg-gray-600 text-white rounded-xl">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={setImage}
                            />
                        </div>

                        {dataImage && (
                            <div className="w-50 h-37.5 relative">
                                <Image
                                    fill
                                    unoptimized
                                    alt="Uploaded image"
                                    src={URL.createObjectURL(dataImage)}
                                    className="w-full h-full object-cover rounded-xl"
                                />
                            </div>
                        )}
                    </div>

                    {errors.map((error, index) => (
                        <div
                            key={index}
                            className="p-5 mb-4 bg-airbnb text-white rounded-xl opacity-80"
                        >
                            {error}
                        </div>
                    ))}

                    <CustomButton
                        label="Previous"
                        className="mb-2 bg-black hover:bg-gray-800"
                        onClick={() => setCurrentStep(4)}
                    />

                    <CustomButton
                        label={isSubmitting ? "Submitting..." : "Submit"}
                        onClick={submitForm}
                    />
                </>
            )}
        </>
    );

    return (
        <Modal
            isOpen={addPropertyModal.isOpen}
            close={handleClose}
            label="Add New Property"
            content={content}
        />
    );
};

export default AddPropertyModal;
