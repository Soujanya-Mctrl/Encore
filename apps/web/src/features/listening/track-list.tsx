import Link from "next/link";
import { Artwork } from "./artwork";
import { catalogTrack, type ListeningTrack } from "./tracks";
import type { DiscoveryTrack } from "@encore/contracts";
import { ListenButton } from "@/features/player/player";

export function TrackList({ tracks, catalog }: { tracks: ListeningTrack[]; catalog?: DiscoveryTrack[] }) {
  return (
    <ul className="listening-track-list">
      {tracks.map((track) => {
        const published = catalog?.find(({ id }) => id === track.id);
        const href = track.source.kind === "catalog" ? `/tracks/${track.id}` : undefined;
        return (
          <li key={track.id} className="listening-track">
            <Artwork track={track} />
            <div className="listening-track-name">
              {href ? <Link href={href}>{track.title}</Link> : <strong>{track.title}</strong>}
              <p>{track.artist} <span>·</span> {track.genre}</p>
              {published && <p>{published.manifest.originCategory.replaceAll("_", " ")} <span>·</span> {published.manifest.evidenceStatus.replaceAll("_", " ")}</p>}
            </div>
            {href && <Link href={href} className="listening-passport">Music Passport</Link>}
            <ListenButton track={track} queue={tracks} label={href ? "Play preview" : undefined} className={href ? "listening-preview-button" : "listening-row-play"} />
          </li>
        );
      })}
    </ul>
  );
}

export function CatalogList({ tracks }: { tracks: DiscoveryTrack[] }) {
  return <TrackList tracks={tracks.map(catalogTrack)} catalog={tracks} />;
}
