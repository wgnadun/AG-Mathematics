import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api, ApiError } from "../../../lib/api/client";

type Video = { title: string; topic: string | null; videoId: string };

/** In-site player. The server only returns the video id to a student whose payment was approved. */
export default function Watch() {
  const { id } = useParams();
  const [video, setVideo] = useState<Video | null>(null);
  const [error, setError] = useState<"denied" | "failed" | null>(null);

  useEffect(() => {
    setVideo(null); setError(null);
    api<Video>(`/student/recordings/${id}/watch`)
      .then(setVideo)
      .catch((e) => setError((e as ApiError).status === 403 ? "denied" : "failed"));
  }, [id]);

  const back = <Link to="/classes?tab=past" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} />All past lessons</Link>;

  if (error) return (
    <div className="max-w-3xl">
      {back}
      <p role="alert" className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">
        {error === "denied" ? "You don't have access to this lesson yet. Buy it and wait for admin approval." : "Could not load the video. Please try again."}
      </p>
    </div>
  );
  if (!video) return <div className="aspect-video max-w-4xl animate-pulse rounded-xl bg-paper" />;

  return (
    <div className="max-w-4xl">
      {back}
      <h1 className="mt-4 text-2xl font-extrabold">{video.title}</h1>
      {video.topic && <p className="text-muted">{video.topic}</p>}
      <div className="mt-4 aspect-video overflow-hidden rounded-xl bg-black">
        <iframe
          title={video.title}
          src={`https://www.youtube-nocookie.com/embed/${video.videoId}?rel=0&modestbranding=1&playsinline=1`}
          className="h-full w-full"
          allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </div>
  );
}
