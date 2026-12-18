interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  ariaLabel,
}: ToggleSwitchProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${disabled ? "opacity-50" : ""}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel || label || "Toggle"}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
          checked
            ? "bg-brand-primary border-[#66BDC9] dark:shadow-[0_0_12px_rgba(133,209,219,0.28)]"
            : "bg-[#E2E8F0] border-[#CBD5E1] dark:bg-[#1B292F] dark:border-[#2C3F47]"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-[#0F172A] dark:bg-white shadow-xs transition-transform duration-200 ease-out ${
            checked ? "translate-x-5.5" : "translate-x-1"
          }`}
        />
      </button>
      {(label || description) && (
        <div
          onClick={() => !disabled && onChange(!checked)}
          className={disabled ? "cursor-not-allowed" : "cursor-pointer"}
        >
          {label && (
            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F8FA] leading-tight">
              {label}
            </div>
          )}
          {description && (
            <div className="text-[11px] text-[#475569] dark:text-[#94B4BC] leading-tight mt-0.5">
              {description}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
