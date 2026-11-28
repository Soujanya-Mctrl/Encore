import { randomUUID } from "node:crypto";
import { MusicGenerationInputSchema, ReleaseInputSchema } from "@encore/contracts";
import { mp3Inspector, sha256 } from "@encore/infrastructure";
import { ElevenLabsMusic, lyricSections, MUSIC_MODEL } from "@encore/infrastructure/elevenlabs-music";
import { reviewLyrics } from "@encore/core";
import { catalog } from "@/server/catalog";
import { getStudioChannel } from "@/server/onboarding-access";
import { requireAuthenticatedUser } from "@/server/request-context";
import { rejectCrossOriginRequest } from "@/server/request-security";
import { isLocalMusicTest } from "@/server/music-test-access";
import { rememberMusic } from "@/server/music-test-provenance";

export const runtime = "nodejs";
export const maxDuration = 210;

let used = false;

export async function POST(request: Request) {
  const denied = rejectCrossOriginRequest(request);
  if (denied) return denied;
  const apiKey = process.env.ELEVENLABS_MUSIC_API_KEY;
  const artistId = process.env.ENCORE_MUSIC_TEST_ARTIST_ID;
  const localOnly = isLocalMusicTest(request);
  let owner: { id: string; displayName: string } | undefined;
  if (!localOnly || artistId) {
    const auth = await requireAuthenticatedUser(["artist"]);
    if (auth.errorResponse) return auth.errorResponse;
    if (!artistId || auth.user.id !== artistId) {
      return Response.json({ error: "Music test access is disabled for this account." }, { status: 403 });
    }
    const channel = await getStudioChannel(auth.user.id);
    if (channel?.role !== "owner") {
      return Response.json({ error: "Enable Artist Studio before generating a draft." }, { status: 403 });
    }
    owner = { id: auth.user.id, displayName: channel.displayName };
  }
  if (!apiKey) {
    return Response.json({ error: "Music test access is disabled for this account." }, { status: 403 });
  }
  let title: string;
  try {
    title = decodeURIComponent(request.headers.get("X-Encore-Draft-Title") || "Untitled generated track");
  } catch {
    return Response.json({ error: "Check the draft title." }, { status: 400 });
  }
  const metadata = owner && ReleaseInputSchema.safeParse({
    title, artistName: owner.displayName, genre: "Unspecified", description: "",
    originCategory: "AI_GENERATED", previewConsent: true,
    contributions: [{ role: "Music generation", mode: "generative_ai", creatorRef: "ElevenLabs", consent: true }],
  });
  if (metadata && !metadata.success) return Response.json({ error: "Check the draft title." }, { status: 400 });
  const input = MusicGenerationInputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Check the prompt, settings and lyrics." }, { status: 400 });
  if (used) return Response.json({ error: "This server process has already used its one test request." }, { status: 429 });
  used = true;
  try {
    const music = new ElevenLabsMusic(apiKey);
    const { bytes, words } = input.data.mode === "song"
      ? await music.generateWithLyrics(input.data)
      : { bytes: await music.generate(input.data), words: [] };
    mp3Inspector.inspect(bytes);
    const audioHash = sha256.bytes(bytes);
    const headers = new Headers({ "Cache-Control": "no-store" });
    if (owner && metadata?.success) {
      const generationId = randomUUID();
      const draft = await catalog().service.upload(owner.id, metadata.data, bytes, generationId, {
        version: 1, provider: "elevenlabs", model: MUSIC_MODEL, generationId,
        generatedAt: new Date().toISOString(), audioHash,
      });
      headers.set("X-Encore-Draft-Id", draft.id);
    }
    if (localOnly) await rememberMusic(bytes).catch(() => {});
    if (input.data.mode === "song") {
      const result = new FormData();
      result.set("audio", new Blob([Uint8Array.from(bytes)], { type: "audio/mpeg" }), "take.mp3");
      result.set("review", JSON.stringify({
        audioHash,
        timestampsAvailable: words.length > 0,
        lines: reviewLyrics(lyricSections(input.data), words),
      }));
      return new Response(result, { headers });
    }
    headers.set("Content-Type", "audio/mpeg");
    return new Response(Buffer.from(bytes), { headers });
  } catch {
    return Response.json({ error: "Generation failed. Check ElevenLabs usage before retrying." }, { status: 502 });
  }
}
