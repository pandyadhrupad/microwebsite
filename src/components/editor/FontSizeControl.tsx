"use client";

export interface FontSizePreset {
  label: string;
  value: number;
}

interface FontSizeControlProps {
  label: string;
  value: number | undefined;
  defaultDisplayValue: number;
  presets: FontSizePreset[];
  min?: number;
  max?: number;
  onChange: (nextValue: number | undefined) => void;
}

export function FontSizeControl({
  label,
  value,
  defaultDisplayValue,
  presets,
  min = 12,
  max = 48,
  onChange,
}: FontSizeControlProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs text-stone-600">
        <span className="font-semibold">{label}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-stone-500">
            {value !== undefined ? `${value}px` : `Auto (${defaultDisplayValue}px)`}
          </span>
          {value !== undefined ? (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="text-[11px] font-medium text-stone-500 hover:text-stone-900"
            >
              Auto
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          aria-label={label}
          value={value ?? defaultDisplayValue}
          onChange={(event) => onChange(Number(event.target.value))}
          className="flex-1"
        />
        <div className="flex items-center gap-1">
          {presets.map((preset) => {
            const active = value === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange(preset.value)}
                className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${
                  active
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
