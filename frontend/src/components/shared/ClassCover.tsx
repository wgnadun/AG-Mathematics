import { useState } from "react";
import { CirclePlay } from "lucide-react";

type Props = { src?: string | null; alt?: string; priority?: boolean; grade?: string; recording?: boolean };

export default function ClassCover({ src, alt = "", priority = false, grade, recording }: Props) {
  const [failed, setFailed] = useState<string>();
  const n = Number(grade?.replace(/\D/g,"")) || 0;
  return (
    <div className="card-cover relative aspect-video w-full overflow-hidden bg-ink">
      {src && failed !== src ? (
        <img
          src={src} alt={alt} width={640} height={360}
          loading={priority ? "eager" : "lazy"} decoding="async"
          onError={() => setFailed(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg viewBox="0 0 400 225" aria-hidden className={recording ? "text-white" : "bg-red-50 text-brand"}>
          <g stroke="currentColor" strokeWidth="1.1" fill="none" opacity={recording ? .32 : .8}>
            {Array.from({length: 32}, (_, i) => (
              <ellipse key={i} cx="360" cy="112" rx="160" ry={45 + (n % 4)*14} transform={"rotate(" + (i*5.625 + n*10) + " 332 112)"} />
            ))}
          </g>
          {recording ? <CirclePlay x={30} y={85} width={52} height={52} strokeWidth={1.2} /> :
            <text x="28" y="143" fontSize="88" fontWeight="720" letterSpacing="-5" fill="currentColor">{n || "Σ"}</text>}
        </svg>
      )}
    </div>
  );
}
