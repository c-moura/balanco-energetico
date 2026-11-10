import { describe, expect, it } from "vitest";

import { MENU } from "@/components/bepb/menu";

const POWERBI_MMGD_URL =
  "https://app.powerbi.com/view?r=eyJrIjoiYmI4MDk4NDMtYTkzMy00MDNkLWFlZDQtOWY1NjY3NWY1MDA1IiwidCI6ImUyY2JmMWJmLWVkN2ItNDk2My1hYTFlLTBmN2I5MTZlYzJkNyJ9";

describe("Menu — Destaques", () => {
  const destaques = MENU.find((g) => g.label === "Destaques");

  it("lists Micro e Mini Geração Distribuída under Destaques", () => {
    expect(destaques?.items.map((i) => i.label)).toContain("Micro e Mini Geração Distribuída");
  });

  it("opens the Power BI report instead of an in-app page", () => {
    const item = destaques?.items.find((i) => i.label === "Micro e Mini Geração Distribuída");

    expect(item?.href).toBe(POWERBI_MMGD_URL);
    expect(item?.to).toBeUndefined();
  });
});
