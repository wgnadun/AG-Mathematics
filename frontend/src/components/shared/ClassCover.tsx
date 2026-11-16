import { useState } from "react";
import { Sigma } from "lucide-react";

/** 16:9 cover for class cards. Falls back to a branded placeholder when there is no image. */
export default function ClassCover({ src, alt = "", priority = false }: { src?: string | null; alt?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-t-2xl bg-ink">
      {src && !failed ? (
        <img
          src={src} alt={alt} width={640} height={360}
          loading={priority ? "eager" : "lazy"} decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="grid h-full w-full place-items-center bg-gradient-to-br from-ink to-surface" aria-hidden>
          <Sigma className="h-16 w-16 text-brand/80" />
        </div>
      )}
    </div>
  );
}
