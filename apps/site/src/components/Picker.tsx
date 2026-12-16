"use client";

import { Button, Dropdown, Label } from "@heroui/react";
import { ChevronIcon } from "./icons";

/** A small dropdown that shows the current choice and lists the others. */
export function Picker<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
  className,
}: {
  /** What is being chosen, for screen readers. */
  label: string;
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <Dropdown>
      <Button size="sm" variant="ghost" className={className}>
        {labels[value]} <ChevronIcon />
      </Button>
      <Dropdown.Popover>
        <Dropdown.Menu aria-label={label} onAction={(key) => onChange(key as T)}>
          {options.map((option) => (
            <Dropdown.Item key={option} id={option} textValue={labels[option]}>
              <Label>{labels[option]}</Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

/** The outlined pill used for a standalone picker. */
export const PICKER_PILL = "border-border text-muted h-8 rounded-full border px-3 text-sm";
