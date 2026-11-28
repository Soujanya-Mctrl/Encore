import type { DiscoveryTrack } from "@encore/contracts";

export type ListeningTrack = {
  id: string;
  title: string;
  artist: string;
  genre: string;
  artwork?: string;
  source: { kind: "sample"; url: string } | { kind: "catalog"; preview: boolean };
};

export const samples: ListeningTrack[] = [
  {
    id: "lost-in-dreams",
    title: "Lost in Dreams",
    artist: "Encore Sessions",
    genre: "Downtempo",
    artwork: "/listening/lost-in-dreams.png",
    source: { kind: "sample", url: "/listening/lost-in-dreams.mp3" },
  },
  {
    id: "soft-circuit",
    title: "Soft Circuit",
    artist: "Encore Sessions",
    genre: "Deep house",
    artwork: "/listening/soft-circuit.png",
    source: { kind: "sample", url: "/listening/soft-circuit.mp3" },
  },
  {
    id: "blue-static",
    title: "Blue Static",
    artist: "Encore Sessions",
    genre: "Ambient",
    artwork: "/listening/blue-static.png",
    source: { kind: "sample", url: "/listening/blue-static.mp3" },
  },
];

export function catalogTrack(track: DiscoveryTrack): ListeningTrack {
  return {
    id: track.id,
    title: track.title,
    artist: track.artistName,
    genre: track.genre,
    source: { kind: "catalog", preview: track.rights.preview },
  };
}

export const canPlay = (track: ListeningTrack) => track.source.kind === "sample" || track.source.preview;
