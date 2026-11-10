import { useMemo } from "react";
import { sankey, sankeyLinkHorizontal, sankeyJustify, type SankeyNode, type SankeyLink } from "d3-sankey";
import { fmt, paletteAt } from "@/lib/bepb";

export type Flow = { from: string; to: string; value: number };

type N = { name: string };
type L = { source: number; target: number; value: number };

export function Sankey({ flows, unit = "10³ tep", height = 520 }: { flows: Flow[]; unit?: string; height?: number }) {
  const width = 1100;
  const graph = useMemo(() => {
    const max = Math.max(0, ...flows.map((f) => f.value));
    const valid = flows.filter((f) => f.value > Math.max(0.0005, max * 0.0004));
    const names = Array.from(new Set(valid.flatMap((f) => [f.from, f.to])));
    const nodes: N[] = names.map((name) => ({ name }));
    const links: L[] = valid.map((f) => ({ source: names.indexOf(f.from), target: names.indexOf(f.to), value: f.value }));
    if (!links.length) return null;
    return sankey<N, L>()
      .nodeWidth(14)
      .nodePadding(14)
      .nodeAlign(sankeyJustify)
      .extent([
        [170, 10],
        [width - 190, height - 10],
      ])({ nodes: nodes.map((n) => ({ ...n })), links: links.map((l) => ({ ...l })) });
  }, [flows, height]);

  if (!graph) return <p className="py-10 text-center text-sm text-muted-foreground">Sem fluxos para este energético no ano selecionado.</p>;

  const path = sankeyLinkHorizontal();
  const color = (n: SankeyNode<N, L>) => paletteAt(n.index ?? 0);

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[720px]" role="img">
        <g fill="none">
          {graph.links.map((l: SankeyLink<N, L>, i) => (
            <path key={i} d={path(l) ?? ""} stroke={color(l.source as SankeyNode<N, L>)} strokeOpacity={0.28} strokeWidth={Math.max(1, l.width ?? 1)}>
              <title>{`${(l.source as N).name} → ${(l.target as N).name}: ${fmt(l.value)} ${unit}`}</title>
            </path>
          ))}
        </g>
        {graph.nodes.map((n, i) => {
          const left = (n.x0 ?? 0) < width / 2;
          const isFirst = (n.depth ?? 0) === 0;
          const isLast = !n.sourceLinks?.length;
          const x = isFirst ? (n.x0 ?? 0) - 6 : isLast ? (n.x1 ?? 0) + 6 : (n.x1 ?? 0) + 6;
          const anchor = isFirst ? "end" : "start";
          const y = ((n.y0 ?? 0) + (n.y1 ?? 0)) / 2;
          return (
            <g key={i}>
              <rect x={n.x0} y={n.y0} width={(n.x1 ?? 0) - (n.x0 ?? 0)} height={Math.max(1, (n.y1 ?? 0) - (n.y0 ?? 0))} fill={color(n)}>
                <title>{`${n.name}: ${fmt(n.value ?? 0)} ${unit}`}</title>
              </rect>
              <text x={x} y={y} textAnchor={anchor} fontSize={11} fill="var(--foreground)" dominantBaseline="middle" data-left={left}>
                {(n.y1 ?? 0) - (n.y0 ?? 0) >= 18 ? (
                  <>
                    <tspan fontWeight={600}>{n.name}</tspan>
                    <tspan x={x} dy="1.2em" fill="var(--muted-foreground)">{`${fmt(n.value ?? 0)} ${unit}`}</tspan>
                  </>
                ) : (
                  <tspan fontSize={10}>
                    <tspan fontWeight={600}>{n.name}</tspan>
                    <tspan fill="var(--muted-foreground)">{` · ${fmt(n.value ?? 0)}`}</tspan>
                  </tspan>
                )}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
