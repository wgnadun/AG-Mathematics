import { useSearchParams } from "react-router-dom";

export function useCatalogueTab() {
  const [params, setParams] = useSearchParams();
  const past = params.get("tab") === "past";
  const tabs = (
    <div className="inline-flex max-w-full gap-1 rounded-full border border-line bg-white p-1" role="group" aria-label="Class categories">
      {["Current classes", "Past lessons"].map((label, index) => (
        <button key={label} aria-pressed={past === Boolean(index)}
          onClick={() => setParams(index ? { tab: "past" } : {})}
          className="min-h-11 rounded-full px-3 text-sm font-semibold hover:bg-paper aria-pressed:bg-ink aria-pressed:text-white sm:px-5">
          {label}
        </button>
      ))}
    </div>
  );
  return { past, tabs };
}
