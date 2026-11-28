import Ionicons from '@expo/vector-icons/Ionicons'
import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { encoreColors as c } from '@/features/encore/ui/tokens'
import { useEncoreAccount } from '@/features/music/account'
import { useMusic } from '@/features/music/player'
import { Heading, MusicPage, Note } from '@/features/music/ui'

export default function Profile() {
  const { account, busy, error, signIn, signOut } = useEncoreAccount()
  const { saved } = useMusic()
  return <MusicPage>
    <View style={{ gap: 5, paddingTop: 10 }}><Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>YOUR ENCORE</Text><Heading>{account?.user.displayName || 'Your profile'}</Heading></View>
    <View style={{ alignItems: 'center', gap: 9, padding: 22, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface }}>
      <View style={{ width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceHover }}><Ionicons name="person-outline" size={34} color={c.berry} /></View>
      <Text style={{ color: c.ink, fontSize: 20, fontWeight: '700' }}>{account?.user.displayName || 'Guest listener'}</Text>
      <Text style={{ color: c.muted, textAlign: 'center', lineHeight: 20 }}>{account ? `${account.user.roles.join(' · ')} · Encore account` : 'Sign in to manage your creator and supporter account.'}</Text>
      {account ? <Pressable accessibilityRole="button" onPress={() => void signOut()} disabled={busy} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 18 }}><Text style={{ color: c.muted, fontWeight: '700' }}>{busy ? 'Signing out…' : 'Sign out'}</Text></Pressable> : <Pressable accessibilityRole="button" onPress={() => void signIn()} disabled={busy} style={{ minHeight: 48, minWidth: 184, borderRadius: 14, backgroundColor: c.berry, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, opacity: busy ? .55 : 1 }}><Text style={{ color: c.berryDark, fontWeight: '800' }}>{busy ? 'Opening sign-in…' : 'Sign in with Pollar'}</Text></Pressable>}
      {error ? <Text accessibilityRole="alert" style={{ color: '#F0849D', textAlign: 'center' }}>{error}</Text> : null}
    </View>
    <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: c.border, borderRadius: 16, backgroundColor: c.surface, padding: 15 }}><Stat value={String(saved.length)} label="Saved tracks" /><Stat value="Devnet" label="Network" /><Stat value="v1" label="Passports" /></View>
    <View style={{ gap: 9 }}><Text style={{ color: c.ink, fontSize: 19, fontWeight: '700', marginBottom: 2 }}>Your Encore</Text>
      <Menu href="/wallet" icon="wallet-outline" title="Connect MetaMask wallet" detail="Solana devnet" />
      <Menu href="/passes" icon="ticket-outline" title="Passes & receipts" detail="Supporter collection" />
      <Menu href="/studio" icon="musical-notes-outline" title="Artist Studio" detail="Upload and manage releases" />
      <Menu href="/rights" icon="shield-checkmark-outline" title="Rights workspace" detail="Clearance and permissions" />
      <Menu href="/settings" icon="options-outline" title="Settings" detail="Preferences and network" />
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: 15, backgroundColor: c.surface }}><Ionicons name="lock-closed-outline" size={18} color={c.berry} /><Note>Pollar signs you into Encore. MetaMask connects your Solana wallet. Each connection is shown separately so you can tell which account is active.</Note></View>
  </MusicPage>
}

function Stat({ value, label }: { value: string; label: string }) { return <View style={{ flex: 1, alignItems: 'center', gap: 4 }}><Text style={{ color: c.ink, fontSize: 18, fontWeight: '700' }}>{value}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{label}</Text></View> }

function Menu({ href, icon, title, detail }: { href: '/wallet' | '/passes' | '/studio' | '/rights' | '/settings'; icon: React.ComponentProps<typeof Ionicons>['name']; title: string; detail: string }) {
  return <Link href={href} asChild><Pressable accessibilityRole="button" style={{ minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13, borderRadius: 15, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface }}>
    <Ionicons name={icon} size={21} color={c.berry} /><View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.ink, fontSize: 14, fontWeight: '700' }}>{title}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{detail}</Text></View><Ionicons name="chevron-forward" size={17} color={c.muted} />
  </Pressable></Link>
}
