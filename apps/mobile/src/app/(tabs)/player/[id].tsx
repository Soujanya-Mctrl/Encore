import Ionicons from '@expo/vector-icons/Ionicons'
import { Link, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ImageBackground, Pressable, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { readTrack } from '@/features/music/api'
import { useMusic } from '@/features/music/player'
import { isSample, listeningSamples } from '@/features/music/samples'
import { useEncoreAccount } from '@/features/music/account'
import { MusicPage, Note, elapsed } from '@/features/music/ui'
import { encoreColors as c } from '@/features/encore/ui/tokens'

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { token, account } = useEncoreAccount()
  const player = useMusic()
  const previousActive = useRef(player.track?.id)
  const sample = listeningSamples.find((item) => item.id === id)
  const active = player.track?.id === id
  const detail = useQuery({ queryKey: ['track', id, account?.user.id], queryFn: () => readTrack(id, token), enabled: !sample && !active, retry: false })
  const track = active ? player.track : sample ?? detail.data?.track ?? null
  const progress = player.duration ? Math.min(1, player.position / player.duration) : 0
  const [progressWidth, setProgressWidth] = useState(1)
  useEffect(() => {
    if (previousActive.current === id && player.track?.id && player.track.id !== id) router.replace(`/player/${player.track.id}`)
    previousActive.current = player.track?.id
  }, [id, player.track?.id, router])
  if (detail.isFetching && !track) return <MusicPage showTopBar={false}><Note>Loading Music Passport…</Note></MusicPage>
  if (detail.isError && !track) return <MusicPage showTopBar={false}><Note>{detail.error.message}</Note><Link href="/discover" style={{ color: c.berry }}>Back to Home</Link></MusicPage>
  if (!track) return <MusicPage showTopBar={false}><Note>This track is not available.</Note><Link href="/discover" style={{ color: c.berry }}>Back to Home</Link></MusicPage>
  const artwork = isSample(track) ? track.artwork : null
  return <MusicPage showTopBar={false}>
    <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 40 }}>
      <Pressable accessibilityLabel="Minimize player" onPress={() => router.back()} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}><Ionicons name="chevron-down" size={24} color={c.ink} /></Pressable>
      <Text style={{ color: c.ink, fontWeight: '700' }}>Now playing</Text>
      <Link href={`/track/${track.id}`} accessibilityLabel="Open Music Passport" style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="list-outline" size={22} color={c.ink} /></Link>
    </View>
    <View style={{ alignItems: 'center', paddingHorizontal: 9, paddingTop: 3 }}>
      {artwork ? <ImageBackground source={artwork} style={{ width: '100%', aspectRatio: 1, maxWidth: 430, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }} imageStyle={{ borderRadius: 16 }} /> : <View style={{ width: '100%', maxWidth: 430, aspectRatio: 1, borderRadius: 16, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="musical-notes" size={58} color={c.berry} /></View>}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 5 }}>
      <View style={{ flex: 1, gap: 4 }}><Text numberOfLines={2} style={{ color: c.ink, fontSize: 25, fontWeight: '800', letterSpacing: -0.7 }}>{track.title}</Text><Text style={{ color: c.muted, fontSize: 15 }}>{track.artistName} · {track.genre}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={player.isSaved(track) ? 'Remove from library' : 'Save to library'} accessibilityState={{ selected: player.isSaved(track) }} onPress={() => player.toggleSaved(track)} style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={player.isSaved(track) ? 'heart' : 'heart-outline'} size={24} color={player.isSaved(track) ? c.berry : c.ink} /></Pressable>
    </View>
    <Pressable accessibilityLabel="Seek playback" onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)} onPress={(event) => player.seek(player.duration * event.nativeEvent.locationX / progressWidth)} style={{ height: 24, justifyContent: 'center', marginTop: 6 }}>
      <View style={{ height: 4, backgroundColor: '#53495B', borderRadius: 3 }}><View style={{ width: `${progress * 100}%`, height: 4, backgroundColor: c.berry, borderRadius: 3 }} /></View>
      <View style={{ position: 'absolute', left: `${progress * 100}%`, marginLeft: -5, width: 10, height: 10, borderRadius: 5, backgroundColor: c.ink }} />
    </Pressable>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 }}><Text style={{ color: c.muted, fontSize: 12 }}>{elapsed(player.position)}</Text><Text style={{ color: c.muted, fontSize: 12 }}>{elapsed(player.duration || track.durationSeconds)}</Text></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 11, paddingTop: 12 }}>
      <Transport icon="shuffle-outline" label={player.shuffle ? 'Turn shuffle off' : 'Turn shuffle on'} onPress={player.toggleShuffle} active={player.shuffle} />
      <Transport icon="play-skip-back" label="Previous" onPress={() => player.move(-1)} disabled={!active || !player.hasPrevious} />
      <Pressable accessibilityRole="button" accessibilityLabel={player.playing && active ? 'Pause' : 'Play'} onPress={() => active ? player.toggle() : player.select(track, [track])} disabled={player.pending} style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: c.berry, alignItems: 'center', justifyContent: 'center', opacity: player.pending ? .5 : 1 }}><Ionicons name={player.playing && active ? 'pause' : 'play'} size={29} color={c.berryDark} /></Pressable>
      <Transport icon="play-skip-forward" label="Next" onPress={() => player.move(1)} disabled={!active || !player.hasNext} />
      <Transport icon={player.repeat === 'one' ? 'repeat' : 'repeat-outline'} label={`Repeat ${player.repeat}`} onPress={player.cycleRepeat} active={player.repeat !== 'off'} />
    </View>
    {active && player.error ? <Text accessibilityRole="alert" style={{ color: '#F0849D', textAlign: 'center' }}>{player.error}</Text> : null}
    <Link href={`/track/${track.id}`} style={{ color: c.berry, textAlign: 'center', paddingVertical: 8 }}>Open Music Passport →</Link>
  </MusicPage>
}

function Transport({ icon, label, onPress, disabled, active }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void; disabled?: boolean; active?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onPress} disabled={disabled} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .42 : 1 }}><Ionicons name={icon} size={21} color={active ? c.berry : c.ink} /></Pressable>
}
