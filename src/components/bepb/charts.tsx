import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt, getComparisonYears, paletteAt } from "@/lib/bepb";

export function ChartCard({
  code,
  title,
  subtitle,
  children,
  className = "",
}: {
  code?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-lg border bg-card p-5 shadow-card ${className}`}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold leading-tight text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {code && (
          <span className="shrink-0 rounded bg-secondary px-2 py-0.5 font-mono text-[10px] text-secondary-foreground">
            {code}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}

const tip = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    fontSize: 12,
  },
  formatter: (val: number) => fmt(Number(val)),
};
const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" };

type Row = Record<string, string | number>;

/** Barras horizontais agrupadas para os dois anos mais recentes */
export function CompareBars({ data, unit = "10³ tep", height }: { data: Row[]; unit?: string; height?: number }) {
  const h = height ?? Math.max(220, data.length * 46 + 60);
  const [previous, current] = getComparisonYears();
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 48, top: 4, bottom: 4 }} barGap={2}>
        <CartesianGrid horizontal={false} stroke="var(--border)" />
        <XAxis type="number" tick={axisTick} tickFormatter={(n) => fmt(n)} label={{ value: unit, position: "insideBottom", offset: -2, fontSize: 11, fill: "var(--muted-foreground)" }} />
        <YAxis type="category" dataKey="name" width={150} tick={axisTick} interval={0} />
        <Tooltip {...tip} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <ReferenceLine x={0} stroke="var(--muted-foreground)" />
        <Bar dataKey={previous} fill="var(--year-prev)" radius={[0, 3, 3, 0]}>
          <LabelList dataKey={previous} position="right" formatter={(n: number) => fmt(n)} fontSize={10} fill="var(--muted-foreground)" />
        </Bar>
        <Bar dataKey={current} fill="var(--year-curr)" radius={[0, 3, 3, 0]}>
          <LabelList dataKey={current} position="right" formatter={(n: number) => fmt(n)} fontSize={10} fill="var(--foreground)" />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Variação percentual (positivo/negativo) */
export function VariationBars({ data }: { data: { name: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 40 + 40)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 56, top: 4, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke="var(--border)" />
        <XAxis type="number" tick={axisTick} tickFormatter={(n) => `${fmt(n)}%`} />
        <YAxis type="category" dataKey="name" width={150} tick={axisTick} interval={0} />
        <Tooltip {...tip} formatter={(n: number) => `${fmt(n)}%`} />
        <ReferenceLine x={0} stroke="var(--muted-foreground)" />
        <Bar dataKey="value" radius={3}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.value >= 0 ? "var(--positive)" : "var(--negative)"} />
          ))}
          <LabelList dataKey="value" position="right" formatter={(n: number) => `${fmt(n)}%`} fontSize={11} fill="var(--foreground)" />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Rosca de participação */
export function ShareDonut({ data, unit = "" }: { data: { name: string; value: number }[]; unit?: string }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="82%" paddingAngle={1} label={({ value }) => `${fmt((value / total) * 100)}%`} labelLine={false} fontSize={11}>
          {data.map((d, i) => (
            <Cell key={d.name} fill={paletteAt(i)} stroke="var(--card)" />
          ))}
        </Pie>
        <Tooltip {...tip} formatter={(n: number) => `${fmt(n)} ${unit} (${fmt((n / total) * 100)}%)`} />
        <Legend wrapperStyle={{ fontSize: 11 }} layout="vertical" align="right" verticalAlign="middle" />
      </PieChart>
    </ResponsiveContainer>
  );
}

/** Composição 100% empilhada por ano (categorias como séries) */
export function StackedShare({ data, keys }: { data: Row[]; keys: string[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" stackOffset="expand" margin={{ left: 8, right: 16 }}>
        <XAxis type="number" tick={axisTick} tickFormatter={(n) => `${Math.round(n * 100)}%`} />
        <YAxis type="category" dataKey="name" tick={axisTick} width={50} />
        <Tooltip {...tip} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {keys.map((k, i) => (
          <Bar key={k} dataKey={k} stackId="s" fill={paletteAt(i)} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Série temporal — linhas ou áreas empilhadas */
export function TimeSeries({
  data,
  keys,
  stacked = false,
  unit = "GWh",
  height = 320,
}: {
  data: Row[];
  keys: string[];
  stacked?: boolean;
  unit?: string;
  height?: number;
}) {
  const common = (
    <>
      <CartesianGrid stroke="var(--border)" vertical={false} />
      <XAxis dataKey="ano" tick={axisTick} />
      <YAxis tick={axisTick} tickFormatter={(n) => fmt(n)} width={64} label={{ value: unit, angle: -90, position: "insideLeft", fontSize: 11, fill: "var(--muted-foreground)" }} />
      <Tooltip {...tip} />
      <Legend wrapperStyle={{ fontSize: 11 }} />
      <ReferenceLine y={0} stroke="var(--muted-foreground)" />
    </>
  );
  return (
    <ResponsiveContainer width="100%" height={height}>
      {stacked ? (
        <AreaChart data={data}>
          {common}
          {keys.map((k, i) => (
            <Area key={k} type="monotone" dataKey={k} stackId="a" stroke={paletteAt(i)} fill={paletteAt(i)} fillOpacity={0.75} />
          ))}
        </AreaChart>
      ) : (
        <LineChart data={data}>
          {common}
          {keys.map((k, i) => (
            <Line key={k} type="monotone" dataKey={k} stroke={paletteAt(i)} strokeWidth={2.2} dot={{ r: 2.5 }} />
          ))}
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}

export function Kpi({ label, value, unit, delta }: { label: string; value: string; unit: string; delta?: number }) {
  const [previousYear] = getComparisonYears();
  return (
    <div className="rounded-lg border bg-card p-4 shadow-card">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold text-primary">
        {value} <span className="text-sm font-normal text-muted-foreground">{unit}</span>
      </p>
      {delta !== undefined && (
        <p className={`text-xs font-semibold ${delta >= 0 ? "text-positive" : "text-negative"}`}>
          {delta >= 0 ? "▲" : "▼"} {fmt(Math.abs(delta))}% vs {previousYear}
        </p>
      )}
    </div>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-lg border border-dashed bg-card p-10 text-center">
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
