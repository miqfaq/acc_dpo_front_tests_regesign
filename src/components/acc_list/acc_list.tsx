import { FC, useState } from 'react';
import { DropDownProps } from './accListProps';
import './accListStyles.scss';

export const AccList: FC<DropDownProps> = ({
    className,
    items,
    label,
    selectedChanged
}) => {
    const [selected, setSelected] = useState<string | undefined>();

    const handleSelect = (value: string) => {
        setSelected(value);
        selectedChanged(value);
    };

    return (
        <div className={`dropdown ${className ?? ''}`}>
            <div className="dropdown__title">
                {label}
            </div>

            <div className="dropdown__subtitle">
                АККРЕДИТАЦИЯ
            </div>

            <div className="dropdown__list">
                {items.map((item) => (
                    <div
                        key={item.value}
                        className={`dropdown__item ${
                            selected === item.value
                                ? 'dropdown__item--selected'
                                : ''
                        }`}
                        onClick={() => handleSelect(item.value)}
                    >
                        {item.text}
                    </div>
                ))}
            </div>
        </div>
    );
};