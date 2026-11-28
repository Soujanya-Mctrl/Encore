"use client";

import Link from "next/link";
import { TrackList } from "@/features/listening/track-list";
import { usePreviewPlayer } from "@/features/player/player";

export default function LibraryPage() {
  const { saved = [] } = usePreviewPlayer() ?? {};
  return (
    <main>
      <div className="listening-welcome">
        <h1>Your library</h1>
        <p>Tracks you’ve saved on this device.</p>
      </div>
      {saved.length ? <TrackList tracks={saved} /> : (
        <p className="listening-muted">Save a track with the heart in the player, or <Link className="listening-text-link" href="/">find something to play</Link>.</p>
      )}
    </main>
  );
}
