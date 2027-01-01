import { useEffect, useState } from "react";
import { isPagesPreview } from "../../app/config/config";
import { demoClasses } from "./demoCatalogue";

type ClassItem = {
  id: string; name: string; grade: string; mode: "physical" | "online";
  location: string | null; monthlyFeeMinor: number; courseTitle: string; imageUrl: string | null;
};
export type Slot = { weekday: number; startTime: string; endTime: string };

export function useClasses(enabled = true) {
  const [items, setItems] = useState<ClassItem[] | null>(isPagesPreview ? demoClasses : null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled || items || isPagesPreview) return;
    const controller = new AbortController();
    fetch("/api/classes", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setItems(j.data))
      .catch(() => { if (!controller.signal.aborted) { setError(true); setItems([]); } });
    return () => controller.abort();
  }, [enabled, items]);
  return { items, error };
}

type Detail = ClassItem & { courseDescription: string; capacity: number | null; schedules: Slot[] };

export function useClassDetail(id?: string) {
  const [result, setResult] = useState<{ id: string; data: Detail | null }>();
  useEffect(() => {
    if (!id || isPagesPreview) return;
    const controller = new AbortController();
    fetch("/api/classes/" + encodeURIComponent(id), { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setResult({ id, data }))
      .catch(() => { if (!controller.signal.aborted) setResult({ id, data: null }); });
    return () => controller.abort();
  }, [id]);
  if (!id) return undefined;
  if (isPagesPreview) return demoClasses.find(item => item.id === id) ?? null;
  return result?.id === id ? result.data : undefined;
}
