import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getBepbData, setBepbData, type BepbData } from "@/lib/bepb";

const DataContext = createContext<{ update: (data: BepbData) => void; revision: number }>({ update: () => {}, revision: 0 });

export function BepbDataProvider({ children }: { children: ReactNode }) {
  const [revision, setRevision] = useState(0);
  const update = useCallback((data: BepbData) => {
    setBepbData(data);
    setRevision((revision) => revision + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/bepb-data")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: BepbData | null) => {
        if (data && !cancelled) update(data);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return <DataContext.Provider value={{ update, revision }}>{children}</DataContext.Provider>;
}

export function useUpdateBepbData() {
  return useContext(DataContext).update;
}

export function useBepbDataRevision() {
  return useContext(DataContext).revision;
}

export function currentBepbData() {
  return getBepbData();
}

