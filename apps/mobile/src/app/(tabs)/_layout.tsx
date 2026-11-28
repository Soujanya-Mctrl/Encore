import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { encoreColors as c } from '@/features/encore/ui/tokens'

export default function Layout() {
  const insets = useSafeAreaInsets()
  return <Tabs tabBar={({ state, navigateToTab }) => {
    const routeName = state.routes[state.index]?.name
    const active = routeName === 'player' ? 'discover' : routeName
    const items = [
      { name: 'discover', label: 'Home', icon: 'home-outline', selected: 'home' },
      { name: 'search', label: 'Search', icon: 'search', selected: 'search' },
      { name: 'library', label: 'Library', icon: 'library-outline', selected: 'library' },
      { name: 'profile', label: 'Profile', icon: 'person-outline', selected: 'person' },
    ] as const
    return <View style={{ backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, 8) }}>
      <View style={{ minHeight: 70, marginHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: '#1C1823', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 5, paddingVertical: 4 }}>
        {items.map((item) => {
          const selected = active === item.name
          return <Pressable key={item.name} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected }} onPress={() => { const route = state.routes.find((entry) => entry.name === item.name); if (route) navigateToTab(route.key) }} style={{ flex: 1, minHeight: 58, borderRadius: 14, backgroundColor: selected ? '#25212D' : 'transparent', justifyContent: 'center', alignItems: 'center', gap: 2 }}>
              <Ionicons name={(selected ? item.selected : item.icon) as React.ComponentProps<typeof Ionicons>['name']} size={22} color={selected ? c.berry : c.muted} />
              <Text style={{ color: selected ? c.berry : c.muted, fontSize: 11, fontWeight: selected ? '700' : '500' }}>{item.label}</Text>
          </Pressable>
        })}
      </View>
    </View>
  }} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg }, tabBarHideOnKeyboard: true }}>
    <Tabs.Screen name="discover" options={{ title: 'Discover' }} />
    <Tabs.Screen name="search" options={{ title: 'Search' }} />
    <Tabs.Screen name="library" options={{ title: 'Library' }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    <Tabs.Screen name="wallet" options={{ href: null }} />
    <Tabs.Screen name="passes" options={{ href: null }} />
    <Tabs.Screen name="portfolio" options={{ href: null }} />
    <Tabs.Screen name="player" options={{ href: null }} />
    <Tabs.Screen name="tools" options={{ href: null }} />
    <Tabs.Screen name="settings" options={{ href: null }} />
  </Tabs>
}
