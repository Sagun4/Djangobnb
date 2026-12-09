'use client';

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "./Modal";
import CustomButton from "../forms/CustomButton";
import useAddPropertyModal, { EditableProperty } from "@/app/hooks/usePropertyModal";
import useToast from "@/app/hooks/useToast";
import Categories from "../addproperty/Categories";
import SelectCountry, { SelectCountryValue } from "../forms/SelectCountry";
import apiService, { formatImageUrl } from "@/app/services/apiService";

interface PropertyMutationResponse {
    success?: boolean;
    data?: unknown;
    errors?: Record<string, unknown>;
    error?: string;
    [key: string]: unknown;
}

const STEPS = [
    { id: 1, label: "Category" },
    { id: 2, label: "Basics" },
    { id: 3, label: "Details" },
    { id: 4, label: "Location" },
    { id: 5, label: "Photo" },
];

interface AddPropertyFormBodyProps {
    editingProperty: EditableProperty | null;
    onSuccess: (title: string, isEditMode: boolean) => void;
}

const AddPropertyFormBody: React.FC<AddPropertyFormBodyProps> = ({
    editingProperty,
    onSuccess,
}) => {
    const isEditMode = Boolean(editingProperty);

    const [currentStep, setCurrentStep] = useState(1);
    const [dataTitle, setDataTitle] = useState(editingProperty?.title || "");
    const [dataDescription, setDataDescription] = useState(editingProperty?.description || "");
    const [dataCategory, setDataCategory] = useState(editingProperty?.category || "");
    const [dataPrice, setDataPrice] = useState(
        editingProperty?.price_per_night !== undefined ? String(editingProperty.price_per_night) : ""
    );
    const [dataBedrooms, setDataBedrooms] = useState(
        editingProperty?.bedrooms !== undefined ? String(editingProperty.bedrooms) : "1"
    );
    const [dataBathrooms, setDataBathrooms] = useState(
        editingProperty?.bathrooms !== undefined ? String(editingProperty.bathrooms) : "1"
    );
    const [dataGuests, setDataGuests] = useState(
        editingProperty?.guests !== undefined ? String(editingProperty.guests) : "2"
    );
    const [dataCountry, setDataCountry] = useState<SelectCountryValue | undefined>(
        editingProperty?.country
            ? { label: editingProperty.country, value: editingProperty.country_code || "" }
            : undefined
    );
    const [dataImage, setDataImage] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(
        formatImageUrl(editingProperty?.image_url)
    );
    const [errors, setErrors] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const blobUrlRef = useRef<string | null>(null);

    useEffect(() => {
        return () => {
            if (blobUrlRef.current) {
                URL.revokeObjectURL(blobUrlRef.current);
            }
        };
    }, []);

    const setImage = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setErrors(["Please select a valid image file (PNG, JPG, WebP)."]);
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setErrors(["Image file size must be 10 MB or smaller."]);
            return;
        }
        if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
        }
        const nextUrl = URL.createObjectURL(file);
        blobUrlRef.current = nextUrl;
        setErrors([]);
        setDataImage(file);
        setPreviewUrl(nextUrl);
    };

    const validateStep = (step: number): boolean => {
        setErrors([]);
        if (step === 1 && !dataCategory) {
            setErrors(["Please select a category that best describes your place."]);
            return false;
        }
        if (step === 2) {
            if (dataTitle.trim().length < 3) {
                setErrors(["Title must be at least 3 characters long."]);
                return false;
            }
            if (dataDescription.trim().length < 10) {
                setErrors(["Please write a description of at least 10 characters."]);
                return false;
            }
        }
        if (step === 3) {
            const price = parseFloat(dataPrice);
            const beds = parseInt(dataBedrooms, 10);
            const baths = parseInt(dataBathrooms, 10);
            const guests = parseInt(dataGuests, 10);
            if (!Number.isFinite(price) || price <= 0 || price > 100000) {
                setErrors(["Price per night must be between $1 and $100,000."]);
                return false;
            }
            if (Number.isNaN(beds) || beds < 0 || beds > 50) {
                setErrors(["Bedrooms must be between 0 (studio) and 50."]);
                return false;
            }
            if (Number.isNaN(baths) || baths < 1 || baths > 50) {
                setErrors(["Bathrooms must be between 1 and 50."]);
                return false;
            }
            if (Number.isNaN(guests) || guests < 1 || guests > 100) {
                setErrors(["Maximum guests must be between 1 and 100."]);
                return false;
            }
        }
        if (step === 4 && (!dataCountry || !dataCountry.label)) {
            setErrors(["Please select the country where your property is located."]);
            return false;
        }
        return true;
    };

    const goNext = () => {
        if (validateStep(currentStep)) {
            setCurrentStep((prev) => Math.min(5, prev + 1));
        }
    };

    const submitForm = async () => {
        if (isSubmitting) return;

        for (let step = 1; step <= 4; step++) {
            if (!validateStep(step)) {
                setCurrentStep(step);
                return;
            }
        }

        if (!isEditMode && !dataImage) {
            setErrors(["Please upload a photo of your property."]);
            return;
        }

        setIsSubmitting(true);
        setErrors([]);

        try {
            const formData = new FormData();
            formData.append("title", dataTitle.trim());
            formData.append("description", dataDescription.trim());
            formData.append("category", dataCategory);
            formData.append("price_per_night", dataPrice);
            formData.append("bedrooms", dataBedrooms || "0");
            formData.append("bathrooms", dataBathrooms || "1");
            formData.append("guests", dataGuests || "1");
            if (dataCountry) {
                formData.append("country", dataCountry.label);
                formData.append("country_code", dataCountry.value);
            }
            if (dataImage) {
                formData.append("images", dataImage);
            }

            const endpoint = isEditMode
                ? `/api/properties/${editingProperty!.id}/update/`
                : "/api/properties/create/";

            const response = await apiService.post<PropertyMutationResponse>(endpoint, formData);

            if (response.success) {
                onSuccess(dataTitle.trim(), isEditMode);
            } else {
                const source = (
                    response.errors && typeof response.errors === "object"
                        ? response.errors
                        : response
                ) as Record<string, unknown>;
                const tmpErrors: string[] = Object.entries(source)
                    .filter(([key]) => key !== "success")
                    .map(([key, error]) => {
                        if (Array.isArray(error)) {
                            return `${key.replace(/_/g, " ")}: ${error.join(" ")}`;
                        }
                        if (typeof error === "object" && error !== null) {
                            return `${key.replace(/_/g, " ")}: ${JSON.stringify(error)}`;
                        }
                        return String(error);
                    });
                setErrors(tmpErrors.length ? tmpErrors : ["Failed to save property. Please check your inputs."]);
            }
        } catch {
            setErrors(["Connection error. Please try again."]);
        } finally {
            setIsSubmitting(false);
        }
    };

    const errorBox = errors.length > 0 && (
        <div className="mt-4 space-y-2">
            {errors.map((error, index) => (
                <div
                    key={index}
                    className="px-4 py-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm font-medium"
                >
                    {error}
                </div>
            ))}
        </div>
    );

    return (
        <div>
            <div className="mb-6">
                <div className="flex items-center justify-between gap-1.5 mb-2.5">
                    {STEPS.map((step) => {
                        const isActive = currentStep === step.id;
                        const isCompleted = currentStep > step.id;
                        const clickable = isEditMode || isCompleted;
                        return (
                            <button
                                key={step.id}
                                type="button"
                                disabled={!clickable}
                                onClick={() => clickable && setCurrentStep(step.id)}
                                className={`flex-1 flex flex-col items-center gap-1.5 ${
                                    clickable ? "cursor-pointer" : "cursor-default"
                                }`}
                            >
                                <div
                                    className={`h-1.5 w-full rounded-full transition-colors ${
                                        isActive
                                            ? "bg-airbnb"
                                            : isCompleted
                                            ? "bg-neutral-900"
                                            : "bg-neutral-200"
                                    }`}
                                />
                                <span
                                    className={`text-[11px] font-semibold transition-colors ${
                                        isActive
                                            ? "text-airbnb"
                                            : isCompleted
                                            ? "text-neutral-800"
                                            : "text-neutral-400"
                                    }`}
                                >
                                    {step.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {currentStep === 1 && (
                <div>
                    <h3 className="text-lg font-bold text-neutral-900 mb-1">Which of these best describes your place?</h3>
                    <p className="text-sm text-neutral-500 mb-4">Pick a category so travelers can discover your listing.</p>
                    <Categories
                        dataCategory={dataCategory}
                        setCategory={(cat) => {
                            setDataCategory(cat);
                            setErrors([]);
                        }}
                    />
                    {errorBox}
                    <div className="mt-6">
                        <CustomButton label="Continue" onClick={goNext} />
                    </div>
                </div>
            )}

            {currentStep === 2 && (
                <div>
                    <h3 className="text-lg font-bold text-neutral-900 mb-1">Describe your place</h3>
                    <p className="text-sm text-neutral-500 mb-4">Short titles work best. Share what makes your stay special.</p>

                    <div className="space-y-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-neutral-700">Title</label>
                            <input
                                type="text"
                                placeholder="e.g., Sunlit Beachfront Villa with Pool"
                                value={dataTitle}
                                maxLength={255}
                                onChange={(e) => setDataTitle(e.target.value)}
                                className="w-full px-4 py-3 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-neutral-700">Description</label>
                            <textarea
                                placeholder="Highlight amenities, views, neighborhood vibe, and house rules..."
                                value={dataDescription}
                                onChange={(e) => setDataDescription(e.target.value)}
                                rows={5}
                                className="w-full px-4 py-3 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent resize-none"
                            />
                        </div>
                    </div>

                    {errorBox}

                    <div className="mt-6 flex gap-3">
                        <CustomButton variant="outline" label="Back" onClick={() => { setErrors([]); setCurrentStep(1); }} />
                        <CustomButton label="Continue" onClick={goNext} />
                    </div>
                </div>
            )}

            {currentStep === 3 && (
                <div>
                    <h3 className="text-lg font-bold text-neutral-900 mb-1">Pricing &amp; capacity</h3>
                    <p className="text-sm text-neutral-500 mb-4">Set your nightly rate and how many guests you can welcome.</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <label className="text-sm font-semibold text-neutral-700">Price per night (USD)</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 font-semibold">$</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="100000"
                                    step="1"
                                    placeholder="120"
                                    value={dataPrice}
                                    onChange={(e) => setDataPrice(e.target.value)}
                                    className="w-full pl-8 pr-4 py-3 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-neutral-700">Max guests</label>
                            <input
                                type="number"
                                min="1"
                                max="100"
                                value={dataGuests}
                                onChange={(e) => setDataGuests(e.target.value)}
                                className="w-full px-4 py-3 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-neutral-700">Bedrooms (0 for studio)</label>
                            <input
                                type="number"
                                min="0"
                                max="50"
                                value={dataBedrooms}
                                onChange={(e) => setDataBedrooms(e.target.value)}
                                className="w-full px-4 py-3 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <label className="text-sm font-semibold text-neutral-700">Bathrooms</label>
                            <input
                                type="number"
                                min="1"
                                max="50"
                                value={dataBathrooms}
                                onChange={(e) => setDataBathrooms(e.target.value)}
                                className="w-full px-4 py-3 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
                            />
                        </div>
                    </div>

                    {errorBox}

                    <div className="mt-6 flex gap-3">
                        <CustomButton variant="outline" label="Back" onClick={() => { setErrors([]); setCurrentStep(2); }} />
                        <CustomButton label="Continue" onClick={goNext} />
                    </div>
                </div>
            )}

            {currentStep === 4 && (
                <div>
                    <h3 className="text-lg font-bold text-neutral-900 mb-1">Where is your place located?</h3>
                    <p className="text-sm text-neutral-500 mb-4">Guests will use this to find stays in your destination.</p>

                    <div className="pb-24">
                        <SelectCountry
                            value={dataCountry}
                            onChange={(value) => {
                                setDataCountry(value || undefined);
                                setErrors([]);
                            }}
                        />
                    </div>

                    {errorBox}

                    <div className="mt-4 flex gap-3">
                        <CustomButton variant="outline" label="Back" onClick={() => { setErrors([]); setCurrentStep(3); }} />
                        <CustomButton label="Continue" onClick={goNext} />
                    </div>
                </div>
            )}

            {currentStep === 5 && (
                <div>
                    <h3 className="text-lg font-bold text-neutral-900 mb-1">
                        {isEditMode ? "Update cover photo" : "Add a cover photo"}
                    </h3>
                    <p className="text-sm text-neutral-500 mb-4">
                        {isEditMode
                            ? "Keep your existing photo or upload a new one (max 10 MB)."
                            : "Upload a bright, crisp photo that showcases your property (max 10 MB)."}
                    </p>

                    <label
                        htmlFor="property-image-upload"
                        className="flex flex-col items-center justify-center w-full border-2 border-dashed border-neutral-300 hover:border-neutral-500 rounded-2xl p-6 cursor-pointer transition-colors bg-neutral-50/70"
                    >
                        <input
                            id="property-image-upload"
                            type="file"
                            accept="image/*"
                            onChange={setImage}
                            className="hidden"
                        />

                        {previewUrl ? (
                            <div className="w-full space-y-3">
                                <div className="w-full h-56 relative rounded-xl overflow-hidden bg-neutral-200">
                                    <Image
                                        fill
                                        unoptimized
                                        alt="Property preview"
                                        src={previewUrl}
                                        className="object-cover"
                                    />
                                </div>
                                <p className="text-xs text-center font-semibold text-neutral-600">
                                    Click to choose a different photo
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center py-6 text-neutral-500">
                                <svg className="w-10 h-10 mb-3 text-neutral-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                                </svg>
                                <span className="text-sm font-semibold text-neutral-800">Click to upload photo</span>
                                <span className="text-xs text-neutral-400 mt-1">JPG, PNG, or WebP up to 10 MB</span>
                            </div>
                        )}
                    </label>

                    {errorBox}

                    <div className="mt-6 flex gap-3">
                        <CustomButton variant="outline" label="Back" disabled={isSubmitting} onClick={() => setCurrentStep(4)} />
                        <CustomButton
                            label={
                                isSubmitting
                                    ? isEditMode
                                        ? "Saving changes..."
                                        : "Publishing..."
                                    : isEditMode
                                    ? "Save changes"
                                    : "Publish listing"
                            }
                            disabled={isSubmitting}
                            onClick={submitForm}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

const AddPropertyModal = () => {
    const addPropertyModal = useAddPropertyModal();
    const editingProperty = addPropertyModal.editingProperty;
    const isEditMode = Boolean(editingProperty);
    const toast = useToast();
    const router = useRouter();

    const handleSuccess = (title: string, wasEdit: boolean) => {
        addPropertyModal.notifyMutation();
        addPropertyModal.onClose();
        toast.addToast({
            variant: "success",
            title: wasEdit ? "Listing updated" : "Property published!",
            body: wasEdit
                ? `"${title}" has been saved.`
                : `"${title}" is now live for guests to book.`,
        });
        router.refresh();
    };

    return (
        <Modal
            isOpen={addPropertyModal.isOpen}
            close={addPropertyModal.onClose}
            label={isEditMode ? "Edit Property" : "List Your Property"}
            size="md"
            content={
                addPropertyModal.isOpen ? (
                    <AddPropertyFormBody
                        key={editingProperty?.id ?? "new"}
                        editingProperty={editingProperty}
                        onSuccess={handleSuccess}
                    />
                ) : (
                    <></>
                )
            }
        />
    );
};

export default AddPropertyModal;
