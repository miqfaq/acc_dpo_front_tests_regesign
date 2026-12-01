export interface DropDownItem {
    text: string;
    value: string;
}

export interface DropDownProps {
    className?: string;
    items: DropDownItem[];
    label: string;
    selectedChanged: (value: string) => void;
}