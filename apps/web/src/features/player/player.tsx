"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Heart, ListMusic, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward } from "lucide-react";
import type { DiscoveryTrack, PreviewSource } from "@encore/contracts";
import { Artwork } from "@/features/listening/artwork";
import { canPlay, catalogTrack, samples, type ListeningTrack } from "@/features/listening/tracks";

type PlayerControls = {
  select: (track: ListeningTrack, queue: ListeningTrack[]) => void;
  ready: boolean;
  active: string | undefined;
  playing: boolean;
  saved: ListeningTrack[];
  toggleSaved: (track: ListeningTrack) => void;
};

const Player = createContext<PlayerControls | null>(null);
const storageKey = "encore.saved-tracks.v1";
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export const usePreviewPlayer = () => useContext(Player);

export function PreviewProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const audio = useRef<HTMLAudioElement>(null);
  const request = useRef<AbortController | null>(null);
  const expiresAt = useRef(0);
  const playlist = useRef(samples);
  const loadedTrack = useRef<ListeningTrack | null>(null);
  const recoveryAttempted = useRef(false);
  const openedFrom = useRef<HTMLElement | null>(null);
  const collapseButton = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  const [track, setTrack] = useState<ListeningTrack | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [saved, setSaved] = useState<ListeningTrack[]>([]);
  const [playing, setPlaying] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setReady(true);
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(data)) {
        setSaved(data.flatMap((item): ListeningTrack[] => {
          if (!item || typeof item.id !== "string") return [];
          const sample = samples.find(({ id }) => id === item.id);
          if (sample) return [sample];
          if (!/^[\da-f-]{36}$/i.test(item.id) || typeof item.title !== "string" ||
            typeof item.artist !== "string" || typeof item.genre !== "string") return [];
          return [{ id: item.id, title: item.title, artist: item.artist, genre: item.genre,
            source: { kind: "catalog", preview: Boolean(item.source?.preview) } }];
        }));
      }
    } catch { /* Playback works when browser storage is unavailable. */ }
    return () => request.current?.abort();
  }, []);

  useEffect(() => {
    setExpanded(false);
    setShowQueue(false);
  }, [pathname]);

  useEffect(() => {
    if (expanded) collapseButton.current?.focus();
  }, [expanded]);

  function toggleSaved(item: ListeningTrack) {
    const next = saved.some(({ id }) => id === item.id)
      ? saved.filter(({ id }) => id !== item.id)
      : [...saved, item];
    setSaved(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep this session's list. */ }
  }

  async function load(next: ListeningTrack, start = 0, startPlaying = true) {
    const element = audio.current;
    if (!element) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    loadedTrack.current = next;
    element.pause();
    element.onloadedmetadata = null;
    element.removeAttribute("src");
    element.load();
    setTrack(next);
    setPending(true);
    setError("");
    setPosition(start);
    setDuration(0);
    try {
      let url: string;
      if (next.source.kind === "sample") {
        url = next.source.url;
        expiresAt.current = Infinity;
      } else {
        const response = await fetch(`/api/v1/tracks/${next.id}/play?format=json`, {
          cache: "no-store", signal: controller.signal,
        });
        if (!response.ok) throw new Error(response.status === 404 ? "This preview is unavailable." : "Could not load preview.");
        const source: PreviewSource = await response.json();
        if (controller.signal.aborted) return;
        expiresAt.current = Date.parse(source.expiresAt);
        url = source.url;
      }
      element.onloadedmetadata = () => {
        if (controller.signal.aborted) return;
        if (start > 0 && start < element.duration) element.currentTime = start;
        setDuration(Number.isFinite(element.duration) ? element.duration : 0);
      };
      element.src = url;
      if (!startPlaying) { element.load(); return; }
      await element.play();
    } catch (failure) {
      if (controller.signal.aborted) return;
      if (failure instanceof DOMException && failure.name === "NotAllowedError") {
        setError("Press Play to start listening.");
      } else if (!element.getAttribute("src") || !element.error) {
        setError(failure instanceof Error ? failure.message : "Could not load preview.");
      }
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }

  function move(offset: number) {
    const current = loadedTrack.current ?? samples[0]!;
    const queue = playlist.current;
    const index = queue.findIndex((item) => item.id === current.id);
    const alternatives = queue.filter((item) => item.id !== current.id);
    const next = shuffle && offset > 0 && alternatives.length > 0 ? alternatives[Math.floor(Math.random() * alternatives.length)]
      : queue[index + offset] ?? (repeat ? queue.at(offset < 0 ? -1 : 0) : undefined);
    if (next) {
      recoveryAttempted.current = false;
      void load(next);
    }
  }

  function toggle(current: ListeningTrack) {
    const element = audio.current;
    if (!element || pending) return;
    if (playing) element.pause();
    else if (!element.getAttribute("src") || element.error || Date.now() >= expiresAt.current) {
      recoveryAttempted.current = false;
      void load(current, position);
    } else {
      if (element.ended) element.currentTime = 0;
      void element.play().then(() => setError(""), () => setError("Could not resume playback."));
    }
  }

  function select(selected: ListeningTrack, queue: ListeningTrack[]) {
    playlist.current = queue.filter(canPlay);
    if (!playlist.current.some(({ id }) => id === selected.id)) playlist.current = [selected, ...playlist.current];
    if (loadedTrack.current?.id === selected.id) {
      toggle(selected);
      return;
    }
    recoveryAttempted.current = false;
    void load(selected);
  }

  function expand() {
    openedFrom.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setExpanded(true);
  }

  function collapse() {
    setExpanded(false);
    setShowQueue(false);
    requestAnimationFrame(() => {
      const opener = openedFrom.current;
      if (opener?.isConnected) opener.focus();
      else document.querySelector<HTMLButtonElement>(".listening-mini-open, .listening-open-idle")?.focus();
      openedFrom.current = null;
    });
  }

  const current = track ?? samples[0]!;
  const queueIndex = playlist.current.findIndex(({ id }) => id === current.id);
  const isSaved = saved.some(({ id }) => id === current.id);
  const PlayingIcon = playing ? Pause : Play;

  return (
    <Player.Provider value={{ select, ready, active: track?.id, playing, saved, toggleSaved }}>
      {children}
      <audio ref={audio} preload="metadata"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={() => setPosition(audio.current?.currentTime ?? 0)}
        onEnded={() => { setPlaying(false); move(1); }}
        onError={() => {
          const selected = loadedTrack.current;
          if (!selected || !audio.current?.getAttribute("src")) return;
          if (!recoveryAttempted.current) {
            recoveryAttempted.current = true;
            void load(selected, audio.current.currentTime);
          } else setError("Playback failed. Press Play to try again.");
        }}
      />
      {track && !expanded && <div className="listening-mini">
        <button type="button" className="listening-mini-open" aria-label="Open player" onClick={expand}>
          <Artwork track={current} /><span><strong>{current.title}</strong><small>{current.artist}</small></span>
        </button>
        <button type="button" className="listening-icon" aria-label={playing ? "Pause" : "Play"} disabled={pending} onClick={() => toggle(current)}><PlayingIcon size={20} /></button>
      </div>}
      <aside
        className={`listening-player${expanded ? " is-expanded" : ""}`}
        aria-label="Preview player"
        onKeyDown={(event) => { if (event.key === "Escape" && expanded) collapse(); }}
      >
        <header className="listening-player-header">
          <button ref={collapseButton} type="button" className="listening-icon listening-player-collapse" aria-label="Minimize player" onClick={collapse}><ChevronDown size={22} /></button>
          <h2>Now playing</h2>
          <button type="button" className="listening-icon" aria-label="Playback queue" aria-expanded={showQueue} onClick={() => setShowQueue(!showQueue)}><ListMusic size={21} /></button>
        </header>
        <Artwork track={current} className="listening-player-art" />
        <div className="listening-player-meta">
          <div>
            {current.source.kind === "catalog"
              ? <Link href={`/tracks/${current.id}`} onClick={collapse}>{current.title}</Link>
              : <strong>{current.title}</strong>}
            <p>{current.artist}</p>
          </div>
          <button type="button" className="listening-icon" aria-label={isSaved ? "Remove from library" : "Save to library"} aria-pressed={isSaved} onClick={() => toggleSaved(current)}>
            <Heart size={22} fill={isSaved ? "currentColor" : "none"} />
          </button>
        </div>
        <input aria-label="Seek preview" className="listening-seek" type="range" min={0} max={duration || 0}
          style={{ "--played": `${duration ? position / duration * 100 : 0}%` } as CSSProperties}
          value={Math.min(position, duration)} step={0.1} disabled={!duration}
          onChange={(event) => {
            const time = Number(event.target.value);
            if (Date.now() >= expiresAt.current) { void load(current, time, playing); return; }
            if (audio.current) audio.current.currentTime = time;
            setPosition(time);
          }}
        />
        <div className="listening-time" aria-label="Playback progress"><span>{clock(position)}</span><span>{clock(duration)}</span></div>
        <div className="listening-transport">
          <button type="button" className="listening-icon" aria-label="Shuffle" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)}><Shuffle size={18} /></button>
          <button type="button" className="listening-icon" aria-label="Previous" disabled={queueIndex <= 0 && !repeat} onClick={() => move(-1)}><SkipBack size={23} fill="currentColor" /></button>
          <button type="button" className="listening-icon listening-primary" disabled={!ready || pending} aria-label={playing ? "Pause" : "Play"} onClick={() => toggle(current)}><PlayingIcon size={25} fill="currentColor" /></button>
          <button type="button" className="listening-icon" aria-label="Next" disabled={queueIndex >= playlist.current.length - 1 && !repeat && !(shuffle && playlist.current.length > 1)} onClick={() => move(1)}><SkipForward size={23} fill="currentColor" /></button>
          <button type="button" className="listening-icon" aria-label="Repeat queue" aria-pressed={repeat} onClick={() => setRepeat(!repeat)}><Repeat size={18} /></button>
        </div>
        {pending && <p className="listening-player-note" role="status">Loading audio…</p>}
        {error && <p className="listening-player-note" role="alert">{error}</p>}
        {showQueue && <ul className="listening-queue" aria-label="Playback queue">
          {playlist.current.map((item) => <li key={item.id}>
            <button type="button" onClick={() => select(item, playlist.current)} aria-current={item.id === current.id ? "true" : undefined}>{item.title}</button>
          </li>)}
        </ul>}
      </aside>
      {!track && !expanded && <button type="button" className="listening-open-idle" onClick={expand}><ListMusic size={18} /> Player</button>}
    </Player.Provider>
  );
}

export function ListenButton({ track, queue, className = "", label }: {
  track: ListeningTrack; queue: ListeningTrack[]; className?: string; label?: string;
}) {
  const player = usePreviewPlayer();
  const playing = player?.active === track.id && player.playing;
  if (!canPlay(track)) return <span className="listening-muted">Preview unavailable</span>;
  const Icon = playing ? Pause : Play;
  return (
    <button type="button" className={`listening-icon ${className}`}
      disabled={!player?.ready}
      aria-label={label ?? `${playing ? "Pause" : "Play"} ${track.title}`}
      onClick={() => player?.select(track, queue)}>
      <Icon size={17} fill="currentColor" aria-hidden="true" />
      {label && <span>{label}</span>}
    </button>
  );
}

export function PlayPreview({ track, queue = [track] }: { track: DiscoveryTrack; queue?: DiscoveryTrack[] }) {
  return <ListenButton track={catalogTrack(track)} queue={queue.map(catalogTrack)} label="Play preview" className="listening-preview-button" />;
}
