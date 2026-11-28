import Ionicons from '@expo/vector-icons/Ionicons'
import { Link, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { readTrack } from '@/features/music/api'
import { useEncoreAccount } from '@/features/music/account'
import { MusicRights } from '@/features/music/rights'
import { Action, Heading, MusicPage, Note, elapsed, formatLabel } from '@/features/music/ui'
import { encoreColors as c } from '@/features/encore/ui/tokens'
import { listeningSamples } from '@/features/music/samples'

export default function TrackDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { token, account } = useEncoreAccount()
  const sample = listeningSamples.find((item) => item.id === id)
  const query = useQuery({ queryKey: ['track', id, account?.user.id], queryFn: () => readTrack(id, token), enabled: !sample, retry: false })
  const track = query.data?.track
  return <MusicPage>
    <Link href="/discover" style={{ color: c.berry, paddingVertical: 7 }}>← Home</Link>
    <View style={{ gap: 6 }}><Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>ENCORE PASSPORT</Text><Heading>{sample?.title ?? track?.title ?? 'Music Passport'}</Heading></View>
    {query.isPending && !sample && <Note>Loading release details…</Note>}
    {query.isError && !sample && <><Note>{query.error.message}</Note><Action label="Retry track" run={() => void query.refetch()} /></>}
    {sample ? <>
      <View style={{ padding: 14, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, gap: 13 }}>
        <Image source={sample.artwork} style={{ width: '100%', aspectRatio: 1.65, borderRadius: 13, backgroundColor: c.surfaceHover }} resizeMode="cover" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '800' }}>{sample.title}</Text><Text style={{ color: c.muted }}>{sample.artistName} · {sample.genre}</Text></View><Link href={`/player/${sample.id}`} asChild><Pressable accessibilityRole="button" accessibilityLabel="Play preview" style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.berry, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={20} color={c.berryDark} /></Pressable></Link></View>
        <PassportCard version="Demo preview" origin="AI_GENERATED" evidence="UNVERIFIED" rights="PREVIEW_ALLOWED" note="This local sample has a preview player. It is not a catalog publication and has no on-chain commitment." />
      </View>
    </> : null}
    {track && <>
      <Note>{track.artistName} · {track.genre} · {elapsed(track.durationSeconds)}</Note>
      {track.description ? <Text style={{ color: c.muted, lineHeight: 21 }}>{track.description}</Text> : null}
      {track.rights.preview ? <Link href={`/player/${track.id}`} asChild><Pressable accessibilityRole="button" style={{ minHeight: 50, borderRadius: 14, backgroundColor: c.berry, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.berryDark, fontWeight: '800' }}>Play preview</Text></Pressable></Link> : null}
      <PassportCard version={`v${track.manifest.version}`} origin={track.manifest.originCategory} evidence={track.manifest.evidenceStatus} rights={track.manifest.rightsStatus} hash={track.manifestHash} anchor={track.anchorSignature} note={track.manifest.provenance ? `${formatLabel(track.manifest.provenance.outcome)} · ${formatLabel(track.manifest.provenance.reason)}` : 'Origin claims remain separate from evidence status. A commitment proves the recorded digest, not human or AI authorship.'} contributions={track.manifest.contributions.map((item) => `${item.role} · ${formatLabel(item.mode)}`)} revisions={query.data?.history.length ?? 0} />
      <MusicRights track={track} />
    </>}
  </MusicPage>
}

function PassportCard({ version, origin, evidence, rights, note, hash, anchor, contributions = [], revisions = 0 }: { version: string; origin: string; evidence: string; rights: string; note: string; hash?: string; anchor?: string | null; contributions?: string[]; revisions?: number }) {
  const [expanded, setExpanded] = useState(false)
  const evidenceTone = evidence === 'CORROBORATED' ? '#33D49A' : evidence === 'DISPUTED' ? '#F0849D' : '#F2BD4B'
  return <View style={{ borderRadius: 18, borderWidth: 1, borderColor: c.border, overflow: 'hidden', backgroundColor: '#211B29' }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={{ minHeight: 156, padding: 17, gap: 13 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#2E2536', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="shield-checkmark-outline" size={22} color={c.berry} /></View><View style={{ flex: 1 }}><Text style={{ color: c.berry, fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>MUSIC PASSPORT</Text><Text style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>{version}</Text></View><Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={c.muted} /></View>
      <View style={{ flexDirection: 'row', gap: 7 }}><PassportPill label={`Origin · ${formatLabel(origin)}`} color={c.ink} /><PassportPill label={formatLabel(evidence)} color={evidenceTone} /></View>
      <Text style={{ color: c.muted, fontSize: 12 }} numberOfLines={expanded ? undefined : 2}>{note}</Text>
    </Pressable>
    {expanded ? <View style={{ borderTopWidth: 1, borderColor: c.border, padding: 17, gap: 12 }}>
      <PassportField label="Declared creation origin" value={formatLabel(origin)} />
      <PassportField label="Evidence status" value={formatLabel(evidence)} color={evidenceTone} />
      <PassportField label="Rights status" value={formatLabel(rights)} />
      {contributions.map((entry, index) => <PassportField key={`${entry}-${index}`} label={`Contribution ${index + 1}`} value={entry} />)}
      <PassportField label="Recorded revisions" value={String(revisions)} />
      {hash ? <PassportField label="Manifest SHA-256" value={hash} selectable /> : null}
      {anchor ? <Link href={`https://explorer.solana.com/tx/${anchor}?cluster=devnet`} style={{ color: c.berry, paddingVertical: 5 }}>View finalized devnet commitment →</Link> : <Text style={{ color: c.muted, fontSize: 12 }}>No finalized on-chain commitment is recorded.</Text>}
      <Text style={{ color: c.muted, fontSize: 11, lineHeight: 17 }}>The passport keeps the artist&apos;s origin declaration, evidence result, and rights clearance as separate fields.</Text>
    </View> : null}
  </View>
}

function PassportPill({ label, color }: { label: string; color: string }) { return <View style={{ flex: 1, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, paddingHorizontal: 10, paddingVertical: 8 }}><Text numberOfLines={1} style={{ color, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' }}>{label}</Text></View> }
function PassportField({ label, value, color = c.ink, selectable }: { label: string; value: string; color?: string; selectable?: boolean }) { return <View style={{ gap: 3 }}><Text style={{ color: c.muted, fontSize: 11 }}>{label}</Text><Text selectable={selectable} style={{ color, fontSize: 13, lineHeight: 19, fontWeight: '600' }}>{value}</Text></View> }
