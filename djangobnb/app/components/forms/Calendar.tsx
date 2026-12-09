'use client';

import { DateRange, Range, RangeKeyDict } from 'react-date-range';

import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';

interface DatePickerProps {
    value: Range;
    onChange: (value: RangeKeyDict) => void;
    bookedDates?: Date[];
}

const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, bookedDates }) => {
    return (
        <div className="border border-neutral-200 rounded-2xl overflow-hidden bg-white">
            <DateRange
                className="w-full"
                rangeColors={['#222222']}
                ranges={[value]}
                date={new Date()}
                onChange={onChange}
                direction="vertical"
                showDateDisplay={false}
                minDate={new Date()}
                disabledDates={bookedDates}
            />
        </div>
    );
};

export default DatePicker;
