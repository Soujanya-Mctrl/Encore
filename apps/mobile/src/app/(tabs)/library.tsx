import Ionicons from '@expo/vector-icons/Ionicons'
import { Link } from 'expo-router'
import { Image, Pressable, Text, View } from 'react-native'
import { encoreColors as c } from '@/features/encore/ui/tokens'
import { useMusic } from '@/features/music/player'
import { isSample } from '@/features/music/samples'
import { Heading, MusicPage, Note } from '@/features/music/ui'

export default function Library() {
  const player = useMusic()
  return <MusicPage>
    <View style={{ gap: 5, paddingTop: 10 }}><Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>YOUR LISTENING ROOM</Text><Heading>Your library</Heading><Text style={{ color: c.muted }}>Tracks you’ve saved on this device.</Text></View>
    {player.saved.length ? player.saved.map((track) => <View key={track.id} style={{ minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 11, borderTopWidth: 1, borderColor: c.border, paddingVertical: 9 }}>
      <Link href={`/track/${track.id}`} asChild><Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 }}>
        {isSample(track) ? <Image source={track.artwork} style={{ width: 52, height: 52, borderRadius: 8 }} /> : <View style={{ width: 52, height: 52, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }}><Ionicons name="musical-notes" size={22} color={c.berry} /></View>}
        <View style={{ flex: 1, gap: 3 }}><Text numberOfLines={1} style={{ color: c.ink, fontWeight: '700', fontSize: 15 }}>{track.title}</Text><Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 }}>{track.artistName} · {track.genre}</Text></View>
      </Pressable></Link>
      <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${track.title} from library`} onPress={() => player.toggleSaved(track)} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }}><Ionicons name="heart" size={21} color={c.berry} /></Pressable>
    </View>) : <View style={{ paddingVertical: 34, paddingHorizontal: 22, borderWidth: 1, borderColor: c.border, borderRadius: 18, alignItems: 'center', gap: 13 }}>
      <View style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }}><Ionicons name="library-outline" size={28} color={c.berry} /></View>
      <Text style={{ color: c.ink, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>Your next favorite goes here</Text>
      <Note>Save a track from the player with the heart button and it will appear in this library.</Note>
      <Link href="/discover" asChild><Pressable accessibilityRole="button" style={{ minHeight: 46, borderRadius: 14, backgroundColor: c.berry, justifyContent: 'center', paddingHorizontal: 18 }}><Text style={{ color: c.berryDark, fontWeight: '800' }}>Find something to play</Text></Pressable></Link>
    </View>}
  </MusicPage>
}
