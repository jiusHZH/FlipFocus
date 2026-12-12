import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Circle, G, Path, Rect, Svg } from 'react-native-svg';

import { useAuth } from '../context/AuthContext';
import { useFocusData } from '../context/DataContext';
import { colors, radius, type } from '../theme';
import { Hiker, Pine } from './Forest';
import { Button, Card, ErrorBanner, FormInput } from './ui';

function Traveller() {
  return (
    <View style={styles.portrait}>
      <Svg width="100%" height="100%" viewBox="0 0 100 126" preserveAspectRatio="xMidYMid slice">
        <Rect width="100" height="126" fill="#DCF2D9" />
        <Circle cx="76" cy="24" r="16" fill="#FFFEEF" />
        <Path d="M0 45L36 12L77 58L100 38V126H0Z" fill="#A8D0A1" />
        <Path d="M12 34L36 12L53 31L38 23L33 28L29 22Z" fill="#FFFFEB" />
        <Pine x={6} y={93} size={.65} color={colors.primaryLight} />
        <Pine x={92} y={99} size={.55} color={colors.primary} />
        <Path d="M0 93Q53 68 100 87V126H0Z" fill="#A3CE7C" />
        <Path d="M0 99Q51 112 100 90V126H0Z" fill="#74AD64" />
        <G transform="translate(-150 -245)"><Hiker /></G>
      </Svg>
    </View>
  );
}

function Barcode() {
  return (
    <View style={styles.barcode} accessible={false}>
      {[2,1,3,1,1,2,4,1,2,1,4,2,1,1,3,1,3,2,1,1,2,4,1,2,3,1,1,4,2,1,3,1,1,2,3,2,1,3,1,4].map((width, i) => (
        <View key={i} style={{ flex: width, backgroundColor: colors.textPrimary }} />
      ))}
    </View>
  );
}

function Settings({ onSaved }: { onSaved: () => void }) {
  const { apiUrl, updateApiUrl } = useAuth();
  const { refreshData } = useFocusData();
  const [url, setUrl] = useState(apiUrl);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await updateApiUrl(url);
      if (url.trim().replace(/\/$/, '') === apiUrl) await refreshData();
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this API address.');
      setSaving(false);
    }
  }

  return (
    <View style={styles.settingsForm}>
      <FormInput label="API Base URL" value={url} autoCapitalize="none" autoCorrect={false} keyboardType="url" onChangeText={setUrl} />
      <ErrorBanner message={error} />
      <Button label="Save & Refresh" loading={saving} onPress={save} />
    </View>
  );
}

export function Passport() {
  const { user } = useAuth();
  const { summary } = useFocusData();
  const [expanded, setExpanded] = useState(false);
  const stage = summary?.planetStage;
  const narrow = useWindowDimensions().width < 365;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Traveller />
        <View style={styles.info}>
          <View style={styles.identity}>
            <Text style={[styles.name, narrow && { fontSize: 15 }]}>{user?.name}</Text>
            <View style={styles.badge}><Ionicons name="leaf" color={colors.primary} size={16} /></View>
          </View>
          <Text style={styles.email}>{user?.email}</Text>
          {stage && <Text style={[styles.stage, narrow && { fontSize: 12 }]}>Lv.{stage.level} {stage.name}</Text>}
          <Barcode />
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.tag}>#FlipFocus</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="API Settings" accessibilityState={{ expanded }}
          onPress={() => setExpanded(!expanded)} style={styles.toggle}>
          <Ionicons name="settings-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.settingsLabel}>API Settings</Text>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} color={colors.primary} size={14} />
        </Pressable>
      </View>
      {expanded && <Settings onSaved={() => setExpanded(false)} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, paddingBottom: 0, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 12 },
  portrait: { width: '29%', maxWidth: 98, aspectRatio: 100 / 126, borderRadius: radius.md, overflow: 'hidden' },
  info: { flex: 1, gap: 5 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { ...type.heading, fontWeight: '700', flex: 1, letterSpacing: -.3 },
  badge: { borderRadius: radius.pill, width: 28, height: 28, backgroundColor: colors.bgMintAccent, alignItems: 'center', justifyContent: 'center' },
  email: { fontSize: 12, color: colors.textSecondary, lineHeight: 16 },
  stage: { color: colors.primary, fontSize: 13, fontWeight: '600', marginTop: 4 },
  barcode: { flexDirection: 'row', height: 16, gap: 2, maxWidth: 218, opacity: .7, marginTop: 7 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.borderSubtle },
  tag: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  toggle: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 5 },
  settingsLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '500' },
  settingsForm: { paddingBottom: 16 },
});
