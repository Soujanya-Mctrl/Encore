import { Platform } from 'react-native'

// HeroUI reads Platform.constants on import. React Native Web omits that object.
Platform.constants ??= {}
