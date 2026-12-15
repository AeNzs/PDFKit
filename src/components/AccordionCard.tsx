import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface AccordionCardProps {
  title: string;
  icon?: ReactNode;
  badge?: string | number;
  headerRight?: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

export function AccordionCard({
  title,
  icon,
  badge,
  headerRight,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
}: AccordionCardProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-xs overflow-hidden transition-all duration-200 ease-out">
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#F8FAFC]/80 dark:bg-[#142025] border-b border-transparent data-[open=true]:border-[#E2E8F0] dark:data-[open=true]:border-[#1E2D33]" data-open={isOpen}>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          className="flex-1 flex items-center gap-2.5 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB] rounded-lg px-1 py-0.5"
        >
          {icon && (
            <span className="shrink-0 text-[#0F172A] dark:text-[#85D1DB]">
              {icon}
            </span>
          )}
          <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F8FA] truncate">
            {title}
          </span>
          {badge !== undefined && badge !== "" && (
            <span className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-xl text-[11px] font-semibold bg-[#B3EBF2] text-[#0F172A] dark:bg-[#18333B] dark:text-[#85D1DB]">
              {badge}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 ml-1 shrink-0 text-[#475569] dark:text-[#94B4BC] transition-transform duration-200 ease-out ${
              isOpen ? "rotate-180" : "rotate-0"
            }`}
          />
        </button>

        {headerRight && (
          <div className="flex items-center gap-1.5 shrink-0">{headerRight}</div>
        )}
      </div>

      {/* Smooth 60fps CSS grid-rows accordion collapse/expand */}
      <div
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden min-h-0">
          <div className="p-4">{children}</div>
        </div>
      </div>
    </section>
  );
}
