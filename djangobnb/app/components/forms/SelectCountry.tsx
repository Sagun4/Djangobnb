'use client';

import Select from 'react-select';
import useCountries from '@/app/hooks/useCountries';

export type SelectCountryValue = {
    label: string;
    value: string;
};

interface SelectCountryProps {
    value?: SelectCountryValue | null;
    onChange: (value: SelectCountryValue | null) => void;
}

const SelectCountry: React.FC<SelectCountryProps> = ({ value, onChange }) => {
    const { getAll } = useCountries();

    return (
        <Select
            isClearable
            placeholder="Search a destination country..."
            options={getAll()}
            value={value ?? null}
            onChange={(val) => onChange((val as SelectCountryValue) ?? null)}
            classNames={{
                control: (state) =>
                    `!rounded-xl !min-h-[48px] !px-1 !border ${
                        state.isFocused
                            ? "!border-neutral-900 !shadow-none !ring-1 !ring-neutral-900"
                            : "!border-neutral-300 hover:!border-neutral-400"
                    }`,
                menu: () => "!rounded-xl !overflow-hidden !shadow-lg !border !border-neutral-200 !z-50",
                option: (state) =>
                    state.isSelected
                        ? "!bg-neutral-900 !text-white"
                        : state.isFocused
                        ? "!bg-neutral-100 !text-neutral-900"
                        : "!text-neutral-800",
            }}
        />
    );
};

export default SelectCountry;
