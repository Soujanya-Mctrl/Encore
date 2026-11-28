import Ionicons from '@expo/vector-icons/Ionicons'
import { createSolanaClient, type SolanaClient } from '@metamask/connect-solana'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { EncoreApiStatus } from '@/features/encore/encore-api-status'
import { encoreColors as c } from '@/features/encore/ui/tokens'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useEncoreAccount } from '@/features/music/account'

export function WalletFeatureEntry() {
  const [client, setClient] = useState<SolanaClient | null>(null)
  const [address, setAddress] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const encoreAccount = useEncoreAccount()
  useEffect(() => {
    let active = true
    void createSolanaClient({
      dapp: { name: 'Encore', url: window.location.origin },
      api: { supportedNetworks: { devnet: 'https://api.devnet.solana.com' } },
    }).then((solana) => { if (active) setClient(solana) }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not initialize MetaMask for Solana.')
    })
    return () => { active = false }
  }, [])

  async function connect() {
    if (!client) return
    setBusy(true); setError('')
    try {
      const wallet = client.getWallet()
      const connectFeature = wallet.features['standard:connect'] as { connect: () => Promise<{ accounts: { address: string }[] }> }
      const result = await connectFeature.connect()
      const account = result.accounts.find((entry) => entry.address.length > 0)
      if (!account) throw new Error('MetaMask did not return a Solana account. Open the extension and enable its Solana account first.')
      setAddress(account.address)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not connect MetaMask to Solana.')
    } finally { setBusy(false) }
  }

  async function disconnect() {
    if (!client) return
    setBusy(true); setError('')
    try { await client.disconnect(); setAddress(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not disconnect MetaMask.') }
    finally { setBusy(false) }
  }

  return <ShellUiPage>
    <View style={{ gap: 8, paddingVertical: 14 }}>
      <Text style={{ color: c.muted, fontSize: 12, letterSpacing: 1.1, fontWeight: '700' }}>SOLANA DEVNET</Text>
      <Text style={{ color: c.ink, fontSize: 32, fontWeight: '800', letterSpacing: -1 }}>Your wallet</Text>
      <Text style={{ color: c.muted, lineHeight: 21 }}>Connect the Solana account from your MetaMask browser extension. Encore only asks MetaMask to approve a signature or transaction when you choose an action.</Text>
    </View>
    <EncoreApiStatus />
    <View style={{ padding: 18, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}><View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: c.surfaceHover, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="wallet-outline" size={22} color={c.berry} /></View><View style={{ flex: 1 }}><Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>MetaMask · Solana</Text><Text style={{ color: c.muted, fontSize: 12, marginTop: 2 }}>Extension wallet connection</Text></View></View>
      {address ? <><Text selectable style={{ color: c.ink, fontFamily: 'monospace', fontSize: 13, lineHeight: 20 }}>{address}</Text><Pressable accessibilityRole="button" onPress={() => void disconnect()} disabled={busy} style={{ minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', opacity: busy ? .5 : 1 }}><Text style={{ color: c.ink, fontWeight: '700' }}>{busy ? 'Disconnecting…' : 'Disconnect wallet'}</Text></Pressable></> : <Pressable accessibilityRole="button" onPress={() => void connect()} disabled={!client || busy} style={{ minHeight: 50, borderRadius: 14, backgroundColor: c.berry, alignItems: 'center', justifyContent: 'center', opacity: !client || busy ? .55 : 1 }}><Text style={{ color: c.berryDark, fontWeight: '800' }}>{busy ? 'Connecting…' : client ? 'Connect MetaMask' : 'Preparing wallet…'}</Text></Pressable>}
    </View>
    {error ? <Text accessibilityRole="alert" style={{ color: '#F0849D', lineHeight: 20 }}>{error}</Text> : null}
    <View style={{ padding: 16, borderRadius: 16, borderWidth: 1, borderColor: c.border, gap: 7 }}><Text style={{ color: c.ink, fontWeight: '700' }}>Encore account sign-in</Text><Text style={{ color: c.muted, lineHeight: 20 }}>Pollar handles the verified Encore account session. Connect the wallet here, then sign in to Encore to link your account and load your artist or supporter data.</Text><Pressable accessibilityRole="button" onPress={() => void encoreAccount.signIn()} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: c.berry, fontWeight: '700' }}>Continue with Pollar →</Text></Pressable>{encoreAccount.account ? <Text style={{ color: c.muted, fontSize: 12 }}>Signed in as {encoreAccount.account.user.displayName}</Text> : null}</View>
    <Text style={{ color: c.muted, fontSize: 12, lineHeight: 18 }}>Use the MetaMask browser extension with its Solana account enabled. MetaMask’s mobile app currently does not connect to Solana devnet.</Text>
  </ShellUiPage>
}
