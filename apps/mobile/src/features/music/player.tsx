import { Link, usePathname } from "expo-router";
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { encoreColors as c } from "@/features/encore/ui/tokens";
import { previewSource, readTrack } from "./api";
import { isSample, type PlayableTrack } from "./samples";
import { readSavedTrackIds, writeSavedTrackIds } from './saved-storage'
import { listeningSamples } from './samples'

/* eslint-disable react-hooks/set-state-in-effect -- Player state is synchronized from native audio events. */

// Safely check for native module existence before attempting to require expo-audio
function getAudioModule(): typeof import("expo-audio") | null {
  try {
    const modules = (globalThis as any)?.expo?.modules;
    if (modules?.ExpoAudio) {
      // Expo's native module loader must stay lazy on web.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require("expo-audio");
    }
  } catch {
    // ignore
  }
  return null;
}

const expoAudioModule = getAudioModule();

type PlayerState = {
  track: PlayableTrack | null;
  saved: PlayableTrack[];
  pending: boolean;
  error: string;
  playing: boolean;
  position: number;
  duration: number;
  hasNext: boolean;
  hasPrevious: boolean;
  shuffle: boolean;
  repeat: 'off' | 'all' | 'one';
  isSaved: (track: PlayableTrack) => boolean;
  toggleSaved: (track: PlayableTrack) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  select: (track: PlayableTrack, queue?: PlayableTrack[]) => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  move: (offset: number) => void;
};

const Music = createContext<PlayerState | null>(null);

function NativeMusicProvider({ children }: PropsWithChildren) {
  const { useAudioPlayer, useAudioPlayerStatus } = expoAudioModule!;
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [track, setTrack] = useState<PlayableTrack | null>(null);
  const [queue, setQueue] = useState<PlayableTrack[]>([]);
  const [saved, setSaved] = useState<PlayableTrack[]>([]);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<'off' | 'all' | 'one'>('off');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const expiry = useRef(0);
  const seekAfterLoad = useRef(0);
  const finishHandled = useRef(false);
  const activeIndex = queue.findIndex((entry) => entry.id === track?.id);
  useEffect(() => {
    let active = true
    void readSavedTrackIds().then(async (ids) => {
      const restored = await Promise.all(ids.map(async (id) => {
        const sample = listeningSamples.find((entry) => entry.id === id)
        if (sample) return sample
        try { return (await readTrack(id)).track } catch { return null }
      }))
      if (active) setSaved(restored.filter((entry): entry is PlayableTrack => Boolean(entry)))
    })
    return () => { active = false }
  }, [])

  async function load(next: PlayableTrack, position = 0, startPlaying = true) {
    const request = ++generation.current;
    setTrack(next);
    setPending(true);
    setError("");
    finishHandled.current = true;
    try {
      player.pause();
    } catch {
      // ignore pause failure
    }
    expiry.current = 0;
    try {
      const source = isSample(next) ? { url: next.audio, expiresAt: '2999-01-01T00:00:00.000Z' } : await previewSource(next.id);
      if (request !== generation.current) return;
      expiry.current = Date.parse(source.expiresAt);
      seekAfterLoad.current = position;
      player.replace(source.url);
      if (startPlaying) player.play();
    } catch (failure) {
      if (request === generation.current) {
        setError(failure instanceof Error ? failure.message : "Could not play preview.");
      }
    } finally {
      if (request === generation.current) setPending(false);
    }
  }

  useEffect(() => {
    if (status.isLoaded && seekAfterLoad.current > 0) {
      const position = seekAfterLoad.current;
      seekAfterLoad.current = 0;
      void player.seekTo(position).catch(() => setError("Could not restore playback position."));
    }
  }, [player, status.isLoaded]);

  useEffect(() => {
    if (status.playing) finishHandled.current = false;
    if (!status.didJustFinish || finishHandled.current) return;
    finishHandled.current = true;
    const next = queue[activeIndex + 1] ?? (repeat === 'all' ? queue[0] : null);
    if (repeat === 'one' && track) void load(track);
    else if (next) void load(next);
  // `load` is a render-local helper; the event dependencies identify when its inputs change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.playing, status.didJustFinish, activeIndex, queue, repeat, track]);

  useEffect(() => {
    if (status.playbackState === "error" && track) {
      // Reflect an error emitted by the native audio player.
      setError("Playback failed. Press Play to refresh the preview.");
    }
  }, [status.playbackState, track]);

  return (
    <Music.Provider
      value={{
        track,
        saved,
        pending,
        error,
        playing: status.playing,
        position: status.currentTime,
        duration: status.duration,
        hasNext: activeIndex >= 0 && activeIndex + 1 < queue.length,
        hasPrevious: activeIndex > 0,
        shuffle,
        repeat,
        isSaved: (selected) => saved.some((entry) => entry.id === selected.id),
        toggleSaved: (selected) => setSaved((current) => {
          const next = current.some((entry) => entry.id === selected.id) ? current.filter((entry) => entry.id !== selected.id) : [selected, ...current]
          void writeSavedTrackIds(next.map((entry) => entry.id))
          return next
        }),
        toggleShuffle: () => setShuffle((current) => {
          const nextShuffle = !current
          if (nextShuffle && track) setQueue((items) => [track, ...items.filter((item) => item.id !== track.id).sort(() => Math.random() - 0.5)])
          return nextShuffle
        }),
        cycleRepeat: () => setRepeat((current) => current === 'off' ? 'all' : current === 'all' ? 'one' : 'off'),
        select: (selected, context = [selected]) => {
          if (selected.id === track?.id && status.playing) return;
          setQueue(context.filter((item) => isSample(item) || item.rights.preview));
          void load(selected);
        },
        toggle: () => {
          if (!track || pending) return;
          if (status.playing) player.pause();
          else if (Date.now() >= expiry.current || !status.isLoaded || error) {
            void load(track, status.currentTime);
          } else if (status.duration > 0 && status.currentTime >= status.duration - 0.1) {
            void player.seekTo(0).then(() => player.play()).catch(() => setError("Could not restart preview."));
          } else player.play();
        },
        seek: (seconds) => {
          if (!track || !status.duration) return;
          const position = Math.min(status.duration, Math.max(0, seconds));
          if (Date.now() >= expiry.current) void load(track, position, status.playing);
          else void player.seekTo(position).catch(() => setError("Could not seek in preview."));
        },
        move: (offset) => {
          const next = queue[activeIndex + offset];
          if (next) void load(next);
        },
      }}
    >
      {children}
    </Music.Provider>
  );
}

function FallbackMusicProvider({ children }: PropsWithChildren) {
  const [track, setTrack] = useState<PlayableTrack | null>(null);
  const [queue, setQueue] = useState<PlayableTrack[]>([]);
  const [saved, setSaved] = useState<PlayableTrack[]>([]);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(24);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<'off' | 'all' | 'one'>('off');
  const audio = useRef<HTMLAudioElement | null>(null);
  const onEnded = useRef<() => void>(() => {});
  const activeIndex = queue.findIndex((entry) => entry.id === track?.id);
  useEffect(() => {
    let active = true
    void readSavedTrackIds().then(async (ids) => {
      const restored = await Promise.all(ids.map(async (id) => {
        const sample = listeningSamples.find((entry) => entry.id === id)
        if (sample) return sample
        try { return (await readTrack(id)).track } catch { return null }
      }))
      if (active) setSaved(restored.filter((entry): entry is PlayableTrack => Boolean(entry)))
    })
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (Platform.OS !== "web" || typeof Audio === "undefined") return;
    const element = new Audio();
    audio.current = element;
    const sync = () => { setPosition(element.currentTime || 0); setDuration(element.duration || 24); };
    const ended = () => onEnded.current();
    element.addEventListener("timeupdate", sync);
    element.addEventListener("durationchange", sync);
    element.addEventListener("ended", ended);
    element.addEventListener("error", () => setError("Playback failed. Press Play to retry."));
    return () => { element.pause(); element.removeEventListener("timeupdate", sync); element.removeEventListener("durationchange", sync); element.removeEventListener("ended", ended); audio.current = null; };
  }, []);

  useEffect(() => {
    onEnded.current = () => {
      const next = queue[activeIndex + 1] ?? (repeat === 'all' ? queue[0] : null);
      if (repeat === 'one' && track) void play(track);
      else if (next) { setTrack(next); setPosition(0); void play(next); }
      else { setPlaying(false); setPosition(0); }
    }
  }, [activeIndex, queue, repeat, track]);

  async function play(selected: PlayableTrack) {
    if (Platform.OS !== "web" || !audio.current) { setPlaying(true); return; }
    setPending(true); setError("");
    try {
      const source = isSample(selected) ? selected.webAudioUrl : (await previewSource(selected.id)).url;
      const uri = source;
      if (audio.current.src !== uri) audio.current.src = uri;
      await audio.current.play();
      setPlaying(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not play this preview.");
      setPlaying(false);
    } finally { setPending(false); }
  }

  return (
    <Music.Provider
      value={{
        track,
        saved,
        pending,
        error,
        playing,
        position,
        duration,
        hasNext: activeIndex >= 0 && activeIndex + 1 < queue.length,
        hasPrevious: activeIndex > 0,
        shuffle,
        repeat,
        isSaved: (selected) => saved.some((entry) => entry.id === selected.id),
        toggleSaved: (selected) => setSaved((current) => {
          const next = current.some((entry) => entry.id === selected.id) ? current.filter((entry) => entry.id !== selected.id) : [selected, ...current]
          void writeSavedTrackIds(next.map((entry) => entry.id))
          return next
        }),
        toggleShuffle: () => setShuffle((current) => {
          const nextShuffle = !current
          if (nextShuffle && track) setQueue((items) => [track, ...items.filter((item) => item.id !== track.id).sort(() => Math.random() - 0.5)])
          return nextShuffle
        }),
        cycleRepeat: () => setRepeat((current) => current === 'off' ? 'all' : current === 'all' ? 'one' : 'off'),
        select: (selected, context = [selected]) => {
          setTrack(selected);
          setQueue(context.filter((item) => isSample(item) || item.rights.preview));
          setPosition(0);
          void play(selected);
        },
        toggle: () => {
          if (!track || pending) return;
          if (Platform.OS === "web" && audio.current) {
            if (playing) { audio.current.pause(); setPlaying(false); }
            else void play(track);
          } else setPlaying((prev) => !prev);
        },
        seek: (seconds) => {
          if (Platform.OS === "web" && audio.current) audio.current.currentTime = Math.max(0, Math.min(duration, seconds));
          setPosition(Math.max(0, Math.min(duration, seconds)));
        },
        move: (offset) => {
          const next = queue[activeIndex + offset];
          if (next) { setTrack(next); setPosition(0); void play(next); }
        },
      }}
    >
      {children}
    </Music.Provider>
  );
}

export function MusicProvider({ children }: PropsWithChildren) {
  if (!expoAudioModule?.useAudioPlayer) {
    return <FallbackMusicProvider>{children}</FallbackMusicProvider>;
  }
  return <NativeMusicProvider>{children}</NativeMusicProvider>;
}

export function useMusic() {
  const value = useContext(Music);
  if (!value) throw new Error("MusicProvider is required");
  return value;
}

export function MiniPlayer() {
  const { track, playing, pending, toggle } = useMusic();
  const path = usePathname();
  if (!track || path.startsWith("/player/")) return null;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        gap: 12,
        backgroundColor: c.oat,
        borderTopWidth: 1,
        borderColor: c.border,
      }}
    >
      <Link href={`/player/${track.id}`} style={{ flex: 1, justifyContent: 'center' }}>
        <Text numberOfLines={1} style={{ color: c.ink, fontWeight: "700" }}>{track.title}</Text>
        <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 }}>{track.artistName}</Text>
      </Link>
      <Pressable accessibilityRole="button" accessibilityLabel={playing ? "Pause" : "Play"} onPress={toggle} disabled={pending} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.berry, fontSize: 18 }}>{pending ? "…" : playing ? "Ⅱ" : "▶"}</Text>
      </Pressable>
    </View>
  );
}
