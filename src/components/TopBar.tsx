import React from "react";
import { Film } from "lucide-react";

interface TopBarProps {
  activeSection: "theater" | "shorts" | "verses" | "audio";
  onNavigate: (section: "theater" | "shorts" | "verses" | "audio") => void;
  onOpenExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onNavigate,
  onOpenExport,
}) => {
  const navItems: Array<{
    id: "theater" | "shorts" | "verses" | "audio";
    label: string;
  }> = [
    { id: "theater", label: "Film Theater" },
    { id: "shorts", label: "Shorts & Reels" },
    { id: "verses", label: "Verses & History" },
    { id: "audio", label: "Sound & Voice" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#09090B]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#theater"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("theater");
          }}
          className="font-display text-xl font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          Asadullah Tribute
        </a>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                  isActive
                    ? "text-[#E5C158] border-b border-[#E5C158]"
                    : "text-[#A19D94] hover:text-[#F4F1EA]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E5C158] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA]"
          >
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export 4K / Reels</span>
          </button>
        </div>
      </div>
    </header>
  );
};
