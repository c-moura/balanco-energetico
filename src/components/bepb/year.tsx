import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getLatestYear, getYears, type Year } from "@/lib/bepb";
import { useBepbDataRevision } from "@/components/bepb/BepbDataProvider";

const Ctx = createContext<{ year: Year; setYear: (y: Year) => void }>({ year: getLatestYear(), setYear: () => {} });

export function YearProvider({ children }: { children: ReactNode }) {
  const [year, setYear] = useState<Year>(getLatestYear);
  const dataRevision = useBepbDataRevision();
  useEffect(() => {
    setYear(getLatestYear());
  }, [dataRevision]);
  return <Ctx.Provider value={{ year, setYear }}>{children}</Ctx.Provider>;
}
export const useYear = () => useContext(Ctx);

export function YearToggle() {
  const { year, setYear } = useYear();
  return (
    <div className="inline-flex rounded-md border bg-card p-0.5 text-sm">
      {getYears().map((y) => (
        <button
          key={y}
          onClick={() => setYear(y)}
          className={`rounded px-3 py-1 font-semibold transition-colors ${y === year ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          {y}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ eyebrow, title, text, yearToggle = false }: { eyebrow: string; title: string; text?: string; yearToggle?: boolean }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b pb-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-foreground/70">{eyebrow}</p>
        <h1 className="text-4xl font-bold text-primary">{title}</h1>
        {text && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{text}</p>}
      </div>
      {yearToggle && <YearToggle />}
    </div>
  );
}
