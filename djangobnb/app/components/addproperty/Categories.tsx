'use client';

import { PROPERTY_CATEGORIES } from "@/app/lib/categories";

interface CategoriesProps {
    dataCategory: string;
    setCategory: (category: string) => void;
}

const Categories: React.FC<CategoriesProps> = ({ dataCategory, setCategory }) => {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 py-1">
            {PROPERTY_CATEGORIES.map((category) => {
                const isSelected = category.key === dataCategory;
                return (
                    <button
                        type="button"
                        key={category.key}
                        onClick={() => setCategory(category.key)}
                        className={`p-4 rounded-xl border-2 flex flex-col items-start gap-2.5 text-left transition-all cursor-pointer ${
                            isSelected
                                ? "border-neutral-900 bg-neutral-50 text-neutral-900 shadow-xs"
                                : "border-neutral-200 hover:border-neutral-400 text-neutral-600 hover:text-neutral-900"
                        }`}
                    >
                        <span className={isSelected ? "text-airbnb" : "text-neutral-600"}>
                            {category.icon}
                        </span>
                        <span className="text-sm font-semibold">{category.label}</span>
                    </button>
                );
            })}
        </div>
    );
};

export default Categories;
