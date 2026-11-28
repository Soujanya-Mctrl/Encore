import type { ImageSourcePropType } from 'react-native'

export type ListeningSample = {
  kind: 'sample'
  id: string
  title: string
  artistName: string
  genre: string
  durationSeconds: number
  artwork: ImageSourcePropType
  audio: number
  webAudioUrl: string
  originCategory: 'AI_GENERATED'
}

export const listeningSamples: ListeningSample[] = [
  {
    kind: 'sample',
    id: 'sample-lost-in-dreams',
    title: 'Lost in Dreams',
    artistName: 'Encore Sessions',
    genre: 'Downtempo',
    durationSeconds: 24,
    artwork: require('../../../assets/listening/lost-in-dreams.png'),
    audio: require('../../../assets/listening/lost-in-dreams.mp3'),
    webAudioUrl: '/listening/lost-in-dreams.mp3',
    originCategory: 'AI_GENERATED',
  },
  {
    kind: 'sample',
    id: 'sample-soft-circuit',
    title: 'Soft Circuit',
    artistName: 'Encore Sessions',
    genre: 'Deep house',
    durationSeconds: 24,
    artwork: require('../../../assets/listening/soft-circuit.png'),
    audio: require('../../../assets/listening/soft-circuit.mp3'),
    webAudioUrl: '/listening/soft-circuit.mp3',
    originCategory: 'AI_GENERATED',
  },
  {
    kind: 'sample',
    id: 'sample-blue-static',
    title: 'Blue Static',
    artistName: 'Encore Sessions',
    genre: 'Ambient',
    durationSeconds: 24,
    artwork: require('../../../assets/listening/blue-static.png'),
    audio: require('../../../assets/listening/blue-static.mp3'),
    webAudioUrl: '/listening/blue-static.mp3',
    originCategory: 'AI_GENERATED',
  },
]

export type PlayableTrack = import('@encore/contracts').DiscoveryTrack | ListeningSample

export function isSample(track: PlayableTrack): track is ListeningSample {
  return 'kind' in track && track.kind === 'sample'
}
