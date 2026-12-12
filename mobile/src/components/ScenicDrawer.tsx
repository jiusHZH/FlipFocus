import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, shadows } from '../theme';

interface DrawerProps extends React.PropsWithChildren {
  landscape: React.ReactNode;
  overlay?: React.ReactNode;
  auth?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function ScenicDrawer({ landscape, overlay, children, auth, refreshing = false, onRefresh }: DrawerProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
      >
        <View style={[styles.scene, { minHeight: (auth ? 278 : 225) + insets.top, paddingTop: insets.top }]}>
          <View style={styles.backdrop}>{landscape}</View>
          {overlay}
        </View>
        <View style={[styles.sheet, auth && { paddingBottom: Math.max(insets.bottom, 18) }]}>
          <View style={styles.inner}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgSurface },
  content: { flexGrow: 1 },
  scene: { flexGrow: 1, alignItems: 'center' },
  backdrop: { ...StyleSheet.absoluteFill, bottom: -radius.drawer },
  sheet: {
    ...shadows.drawer, backgroundColor: colors.bgSurface, alignItems: 'center',
    borderTopLeftRadius: radius.drawer, borderTopRightRadius: radius.drawer, paddingHorizontal: 24,
  },
  inner: { maxWidth: 414, width: '100%' },
});
