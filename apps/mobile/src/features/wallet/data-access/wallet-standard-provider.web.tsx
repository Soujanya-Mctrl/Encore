import { createSolanaClient } from '@metamask/connect-solana'
import { useEffect, useState, type PropsWithChildren } from 'react'

export function WalletStandardProvider({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void createSolanaClient({
      dapp: { name: 'Encore', url: window.location.origin },
      api: { supportedNetworks: { devnet: 'https://api.devnet.solana.com' } },
    }).then(() => { if (active) setReady(true) }).catch(() => { if (active) setError('MetaMask Solana connection could not be initialized.') })
    return () => { active = false }
  }, [])
  if (error) return children
  return ready ? children : null
}
