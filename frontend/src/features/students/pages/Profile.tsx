import { useEffect, useState } from "react";
import { api } from "../../../lib/api/client";
import { Avatar, useAccount } from "../../auth/components/UserMenu";

type Profile = { fullName: string; phone: string; school: string | null; grade: string | null; createdAt: string };

export default function Profile() {
  const acc = useAccount();
  const [p, setP] = useState<Profile | null | undefined>(undefined);
  useEffect(() => { api<{ profile: Profile | null }>("/student/profile").then((r) => setP(r.profile)).catch(() => setP(null)); }, []);

  const rows: [string, string | undefined][] = [
    ["Full name", p?.fullName],
    ["Email", acc.email],
    ["Phone", p?.phone],
    ["School", p?.school ?? "—"],
    ["Grade", p ? (p.grade ?? "Not set") : undefined],
    ["Member since", p ? new Date(p.createdAt).toLocaleDateString("en-LK", { timeZone: "Asia/Colombo" }) : undefined],
  ];
  return (
    <div className="max-w-2xl">
      <h1 className="page-title">My profile</h1>
      <div className="mt-6 rounded-2xl border border-line bg-white p-6">
        <div className="flex items-center gap-4">
          <Avatar name={acc.name} src={acc.avatar} size={64} />
          <div><p className="text-lg font-bold">{p?.fullName ?? acc.name}</p><p className="text-sm text-muted">Student</p></div>
        </div>
        <dl className="mt-6 divide-y divide-line">
          {rows.map(([k, v]) => (
            <div key={k} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
              <dt className="text-muted">{k}</dt>
              <dd className="font-semibold">{p === undefined ? <span className="inline-block h-4 w-32 animate-pulse rounded bg-paper" /> : (v ?? "—")}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
