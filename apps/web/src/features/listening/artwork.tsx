import { Disc3 } from "lucide-react";
import type { ListeningTrack } from "./tracks";

export function Artwork({ track, className = "" }: { track: ListeningTrack; className?: string }) {
  return (
    <span className={`listening-artwork ${className}`} aria-hidden="true">
      {track.artwork ? <img src={track.artwork} alt="" /> : <Disc3 />}
    </span>
  );
}
