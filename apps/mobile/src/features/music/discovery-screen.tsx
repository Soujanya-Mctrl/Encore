import Ionicons from '@expo/vector-icons/Ionicons'
import { Link } from 'expo-router'
import { useState } from 'react'
import { Image, ImageBackground, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useQuery } from '@tanstack/react-query'
import { EVIDENCE_STATUSES, type EvidenceStatus, type OriginCategory, type DiscoveryTrack } from '@encore/contracts'
import { encoreColors as c } from '@/features/encore/ui/tokens'
import { discover } from './api'
import { useMusic } from './player'
import { listeningSamples } from './samples'
import { Action, Heading, MusicPage, Note, formatLabel } from './ui'

const origins: OriginCategory[] = ['HUMAN_CREATED', 'AI_ASSISTED', 'AI_GENERATED']
const originLabel: Record<OriginCategory, string> = { HUMAN_CREATED: 'Human-created', AI_ASSISTED: 'AI-assisted', AI_GENERATED: 'AI-generated', UNKNOWN: 'Unknown' }

export function HomeScreen() {
  const player = useMusic()
  const [origin, setOrigin] = useState<OriginCategory | undefined>()
  const result = useQuery({ queryKey: ['discovery', '', '', origin, undefined, 1], queryFn: ({ signal }) => discover({ q: '', page: 1, origin }, signal), retry: false })
  const samples = origin && origin !== 'AI_GENERATED' ? [] : listeningSamples
  const featured = listeningSamples[1]!
  return <MusicPage>
    <View style={{ gap: 8, paddingTop: 9, paddingBottom: 3 }}>
      <Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1.2 }}>●  THE LISTENING ROOM</Text>
      <Heading>Good to hear you.</Heading>
      <Text style={{ color: c.muted, fontSize: 16 }}>Find something worth playing twice.</Text>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      <Action label="All music" selected={!origin} run={() => setOrigin(undefined)} />
      {origins.map((item) => <Action key={item} label={originLabel[item]} selected={origin === item} run={() => setOrigin(item)} />)}
    </ScrollView>
    <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Curated for you</Text><Text style={styles.sectionMeta}>Encore Sessions</Text></View>
    <View style={styles.hero}>
      <ImageBackground source={featured.artwork} resizeMode="cover" style={{ flex: 1, justifyContent: 'flex-end' }} imageStyle={{ borderRadius: 18 }}>
        <Svg pointerEvents="none" style={{ position: 'absolute', width: '100%', height: '100%' }} viewBox="0 0 500 260" preserveAspectRatio="none">
          <Defs><LinearGradient id="homeWash" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#210b24" stopOpacity=".94" /><Stop offset=".55" stopColor="#32102f" stopOpacity=".58" /><Stop offset="1" stopColor="#180d1b" stopOpacity=".06" /></LinearGradient></Defs>
          <Rect width="500" height="260" fill="url(#homeWash)" />
        </Svg>
        <View style={{ padding: 21, gap: 5 }}>
          <Text style={{ color: '#FFF5FF', fontWeight: '700', fontSize: 13 }}>Featured track</Text>
          <Text style={{ color: '#FFF5FF', fontSize: 35, fontWeight: '800', letterSpacing: -1.5 }}>Soft Circuit</Text>
          <Text style={{ color: '#F3E5F1', fontSize: 13 }}>A warm bassline for the late hours.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Play Soft Circuit" onPress={() => player.select(featured, listeningSamples)} style={{ marginTop: 8, width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF5FF', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="play" size={22} color="#171B09" />
          </Pressable>
        </View>
      </ImageBackground>
    </View>
    <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Encore Sessions</Text><Text style={styles.sectionMeta}>{samples.length} AI-generated tracks</Text></View>
    {samples.map((track) => <SampleRow key={track.id} track={track} onPlay={() => player.select(track, samples)} />)}
    {result.isError && <Note>Published catalog is temporarily unavailable. Your saved Encore Sessions are still ready.</Note>}
    {result.data?.tracks.length ? <>
      <View style={styles.sectionHead}><Text style={styles.sectionTitle}>From the catalog</Text><Link href="/search" style={{ color: c.muted, fontSize: 13 }}>Browse →</Link></View>
      {result.data.tracks.slice(0, 4).map((track) => <CatalogRow key={track.id} track={track} queue={result.data!.tracks} />)}
    </> : null}
  </MusicPage>
}

export function DiscoveryScreen({ title }: { title: string }) {
  const [search, setSearch] = useState('')
  const [q, setQuery] = useState('')
  const [genreInput, setGenreInput] = useState('')
  const [genre, setGenre] = useState('')
  const [origin, setOrigin] = useState<OriginCategory>()
  const [evidence, setEvidence] = useState<EvidenceStatus>()
  const [page, setPage] = useState(1)
  const player = useMusic()
  const result = useQuery({ queryKey: ['discovery', q, genre, origin, evidence, page], queryFn: ({ signal }) => discover({ q, genre, origin, evidence, page }, signal), retry: false })
  const runSearch = () => { setQuery(search.trim()); setGenre(genreInput.trim()); setPage(1) }
  return <MusicPage>
    <View style={{ gap: 6 }}><Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>EXPLORE ENCORE</Text><Heading>{title === 'Search' ? 'Search music' : 'Discover music'}</Heading><Text style={{ color: c.muted, lineHeight: 21 }}>Explore releases and the stories in their Music Passports.</Text></View>
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50, borderColor: c.border, borderWidth: 1, backgroundColor: c.surface, borderRadius: 14, paddingHorizontal: 12 }}>
        <Ionicons name="search" size={20} color={c.muted} />
        <TextInput accessibilityLabel="Search tracks" value={search} onChangeText={setSearch} onSubmitEditing={runSearch} returnKeyType="search" maxLength={120} placeholder="Title, artist, genre…" placeholderTextColor={c.muted} style={{ flex: 1, color: c.ink, minHeight: 46 }} />
      </View>
      <Pressable accessibilityRole="button" onPress={runSearch} style={{ minHeight: 50, paddingHorizontal: 15, backgroundColor: c.berry, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.berryDark, fontWeight: '800' }}>Search</Text></Pressable>
    </View>
    <TextInput accessibilityLabel="Genre filter" value={genreInput} onChangeText={setGenreInput} onSubmitEditing={runSearch} maxLength={60} placeholder="Filter by genre" placeholderTextColor={c.muted} style={{ minHeight: 46, paddingHorizontal: 14, borderWidth: 1, borderColor: c.border, borderRadius: 12, backgroundColor: c.surface, color: c.ink }} />
    <FilterRail title="Creative origin" options={origins} selected={origin} label={formatLabel} onSelect={(value) => { setOrigin(value); setPage(1) }} />
    <FilterRail title="Evidence" options={EVIDENCE_STATUSES} selected={evidence} label={formatLabel} onSelect={(value) => { setEvidence(value); setPage(1) }} />
    {result.isPending && <Note>Finding tracks…</Note>}
    {result.isError && <View style={{ gap: 12 }}><Note>{result.error.message}</Note><Action label="Retry catalog" run={() => void result.refetch()} /></View>}
    {result.data && <>
      <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Results</Text><Text style={styles.sectionMeta}>{result.data.total} tracks</Text></View>
      {result.data.tracks.map((track) => <CatalogRow key={track.id} track={track} queue={result.data!.tracks} />)}
      {!result.data.tracks.length && <Note>No published tracks match these filters.</Note>}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{page > 1 && <Action label="Previous" run={() => setPage(page - 1)} />}{result.data.total > page * 12 && <Action label="Next page" run={() => setPage(page + 1)} />}</View>
    </>}
    {listeningSamples.filter((track) => [track.title, track.artistName, track.genre].join(' ').toLowerCase().includes(q.toLowerCase()) && (!genre || track.genre.toLowerCase().includes(genre.toLowerCase())) && (!origin || origin === track.originCategory)).length > 0 && <>
      <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Encore Sessions</Text><Text style={styles.sectionMeta}>Preview collection</Text></View>
      {listeningSamples.filter((track) => [track.title, track.artistName, track.genre].join(' ').toLowerCase().includes(q.toLowerCase()) && (!genre || track.genre.toLowerCase().includes(genre.toLowerCase())) && (!origin || origin === track.originCategory)).map((track) => <SampleRow key={track.id} track={track} onPlay={() => player.select(track, listeningSamples)} />)}
    </>}
  </MusicPage>
}

function FilterRail<T extends string>({ title, options, selected, label, onSelect }: { title: string; options: readonly T[]; selected?: T; label: (value: T) => string; onSelect: (value?: T) => void }) {
  return <View style={{ gap: 8 }}><Text style={{ color: c.muted, fontSize: 12, fontWeight: '700' }}>{title}</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}><Action label="All" selected={!selected} run={() => onSelect(undefined)} />{options.map((option) => <Action key={option} label={label(option)} selected={selected === option} run={() => onSelect(option)} />)}</ScrollView></View>
}

function SampleRow({ track, onPlay }: { track: (typeof listeningSamples)[number]; onPlay: () => void }) {
  return <View style={styles.trackRow}>
    <Link href={`/track/${track.id}`} asChild><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
      <Image source={track.artwork} style={styles.artwork} />
      <View style={{ flex: 1, gap: 3 }}><Text numberOfLines={1} style={styles.trackTitle}>{track.title}</Text><Text numberOfLines={1} style={styles.trackMeta}>{track.artistName} · {track.genre}</Text></View>
    </Pressable></Link>
    <Pressable accessibilityRole="button" accessibilityLabel={`Play ${track.title}`} onPress={onPlay} style={styles.playCircle}><Ionicons name="play" size={19} color={c.ink} /></Pressable>
  </View>
}

function CatalogRow({ track, queue }: { track: DiscoveryTrack; queue: DiscoveryTrack[] }) {
  const player = useMusic()
  return <View style={styles.trackRow}>
    <Link href={`/track/${track.id}`} asChild><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
      <View style={[styles.artwork, { alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="musical-notes" size={22} color={c.berry} /></View>
      <View style={{ flex: 1, gap: 3 }}><Text numberOfLines={1} style={styles.trackTitle}>{track.title}</Text><Text numberOfLines={1} style={styles.trackMeta}>{track.artistName} · {track.genre}</Text><Text numberOfLines={1} style={styles.trackMeta}>{formatLabel(track.manifest.originCategory)} · {formatLabel(track.manifest.evidenceStatus)}</Text></View>
    </Pressable></Link>
    {track.rights.preview ? <Pressable accessibilityRole="button" accessibilityLabel={`Play ${track.title}`} onPress={() => player.select(track, queue)} style={styles.playCircle}><Ionicons name="play" size={19} color={c.ink} /></Pressable> : <Link href={`/track/${track.id}`} style={styles.passportLink}>Passport</Link>}
  </View>
}

const styles = {
  sectionHead: { minHeight: 30, flexDirection: 'row' as const, alignItems: 'baseline' as const, justifyContent: 'space-between' as const, gap: 8, marginTop: 7 },
  sectionTitle: { color: c.ink, fontSize: 21, fontWeight: '700' as const, letterSpacing: -0.5 },
  sectionMeta: { color: c.muted, fontSize: 12 },
  hero: { height: 244, borderRadius: 18, overflow: 'hidden' as const, backgroundColor: '#743162' },
  trackRow: { minHeight: 72, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, borderTopWidth: 1, borderColor: c.border, paddingVertical: 9 },
  artwork: { width: 52, height: 52, borderRadius: 8, backgroundColor: c.surfaceHover },
  trackTitle: { color: c.ink, fontSize: 15, fontWeight: '700' as const },
  trackMeta: { color: c.muted, fontSize: 12 },
  playCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: c.surface },
  passportLink: { color: c.berry, fontSize: 12, fontWeight: '700' as const, padding: 8 },
}
