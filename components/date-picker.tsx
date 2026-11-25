"use client";

import { format } from "date-fns";
import { CalendarIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps {
    value: Date | undefined;
    onChange: (date: Date | undefined) => void;
    className?: string;
    placeholder?: string;
    disabled?: boolean;
}

export const DatePicker = ({
    value,
    onChange,
    className,
    placeholder = "Select date",
    disabled,
}: DatePickerProps) => {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <div className={cn("relative w-full", className)}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={disabled}
                        className={cn(
                            "w-full justify-start px-3 text-left font-normal",
                            !value && "text-muted-foreground"
                        )}
                    >
                        <CalendarIcon className="mr-2 size-4" />
                        {value ? format(value, "PPP") : <span>{placeholder}</span>}
                    </Button>
                </PopoverTrigger>
                {value && !disabled && (
                    <button
                        type="button"
                        aria-label="Clear date"
                        onClick={() => onChange(undefined)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-neutral-400 hover:text-neutral-700"
                    >
                        <XIcon className="size-3.5" />
                    </button>
                )}
            </div>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={value}
                    onSelect={(date) => {
                        onChange(date);
                        setOpen(false);
                    }}
                    autoFocus
                />
            </PopoverContent>
        </Popover>
    );
};
