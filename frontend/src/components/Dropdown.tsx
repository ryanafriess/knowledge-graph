import * as Select from "@radix-ui/react-select";
import { ChevronDown, Check } from "lucide-react";

import "./Dropdown.css";

interface DropdownOption {
    value: string;
    label: string;
    description?: string;
}

interface DropdownProps {
    value: string;
    options: DropdownOption[];
    onChange: (value: string) => void;
    label: string;
}

export default function Dropdown({
    value,
    options,
    onChange,
    label
}: DropdownProps) {
    return (
        <Select.Root
            value={value}
            onValueChange={onChange}
        >
            <Select.Trigger
                className="dropdown-trigger"
                aria-label={label}
            >
                <Select.Value />

                <Select.Icon>
                    <ChevronDown size={18} />
                </Select.Icon>
            </Select.Trigger>

            <Select.Portal>
                <Select.Content
                    className="dropdown-content"
                    position="popper"
                    sideOffset={8}
                >
                    <Select.Viewport>
                        {options.map(option => (
                            <Select.Item
                                key={option.value}
                                value={option.value}
                                className="dropdown-item"
                            >
                                <div className="dropdown-item-text">
                                    <Select.ItemText>
                                        {option.label}
                                    </Select.ItemText>

                                    {option.description && (
                                        <span className="dropdown-description">
                                            {option.description}
                                        </span>
                                    )}
                                </div>

                                <Select.ItemIndicator>
                                    <Check size={17} />
                                </Select.ItemIndicator>
                            </Select.Item>
                        ))}
                    </Select.Viewport>
                </Select.Content>
            </Select.Portal>
        </Select.Root>
    );
}