const styles: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  active: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-gray-200 text-gray-700",
  expired: "bg-gray-200 text-gray-700",
};
const labels: Record<string, string> = { pending: "Pending", approved: "Approved", rejected: "Rejected", cancelled: "Cancelled", active: "Active", expired: "Expired" };

export default function Status({ value }: { value: string }) {
  return <span className={`inline-flex shrink-0 justify-center rounded-full px-2.5 py-1 text-xs font-semibold ${styles[value] ?? "bg-gray-200"}`}>{labels[value] ?? value}</span>;
}
