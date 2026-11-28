import type { PropsWithChildren } from "react";
import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { encoreColors as c } from "@/features/encore/ui/tokens";

export const formatLabel = (value: string) => value.toLowerCase().replaceAll("_", " ");
export const elapsed = (seconds: number) => {
  const time = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`;
};

export function MusicPage({ children, showTopBar = true }: PropsWithChildren<{ showTopBar?: boolean }>) {
  const insets = useSafeAreaInsets();
  return <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 38, gap: 16 }}>
    {showTopBar ? <View style={{ minHeight: 66, paddingTop: Math.max(insets.top, 8), borderBottomWidth: 1, borderBottomColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Link href="/discover" accessibilityLabel="Encore home" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name="pulse" size={24} color={c.berry} /><Text style={{ color: c.ink, fontSize: 23, fontWeight: '800', letterSpacing: -1.4 }}>encore<Text style={{ color: c.berry }}>.</Text></Text>
      </Link>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Link href="/search" accessibilityLabel="Search music" style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="search" size={21} color={c.ink} /></Link>
        <Link href="/studio" asChild><Pressable accessibilityRole="button" style={{ minHeight: 42, paddingHorizontal: 11, borderWidth: 1, borderColor: c.border, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: c.ink, fontSize: 12, fontWeight: '600' }}>Artist Studio</Text><Ionicons name="arrow-up-outline" size={14} color={c.ink} /></Pressable></Link>
      </View>
    </View> : <View style={{ height: Math.max(insets.top, 8) }} />}
    <View style={{ gap: 14, paddingTop: 10 }}>{children}</View>
  </ScrollView>;
}

export function Heading({ children }: PropsWithChildren) {
  return <Text accessibilityRole="header" style={{ color: c.ink, fontSize: 32, fontWeight: "800", letterSpacing: -1.1, fontFamily: 'Space Grotesk' }}>{children}</Text>;
}

export function Action({ label, run, disabled, selected }: { label: string; run: () => void; disabled?: boolean; selected?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, selected }} disabled={disabled} onPress={run}
    style={{ minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 14, backgroundColor: selected ? c.berry : 'transparent', borderColor: selected ? c.berry : c.border, borderWidth: 1, borderRadius: 24, opacity: disabled ? 0.5 : 1 }}>
    <Text style={{ color: selected ? c.berryDark : c.ink, fontWeight: "600" }}>{label}</Text>
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <>
    <Text style={{ color: c.muted }}>{label}</Text>
    <TextInput accessibilityLabel={label} {...props} style={{ minHeight: 48, borderWidth: 1, borderColor: c.border, borderRadius: 12, backgroundColor: c.surface, color: c.ink, paddingHorizontal: 14 }} placeholderTextColor={c.muted} />
  </>;
}

export function Note({ children }: PropsWithChildren) {
  return <Text style={{ color: c.muted }}>{children}</Text>;
}
