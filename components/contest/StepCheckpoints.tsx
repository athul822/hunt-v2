import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  useColorScheme,
  Alert,
  Image,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { Control, UseFormSetValue, UseFormWatch, FieldErrors } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import { ContestFormData, Checkpoint } from '@/types/contest';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DEFAULT_RADIUS = 30;

interface StepCheckpointsProps {
  control: Control<ContestFormData>;
  errors: FieldErrors<ContestFormData>;
  setValue: UseFormSetValue<ContestFormData>;
  watch: UseFormWatch<ContestFormData>;
}

export function StepCheckpoints({ setValue, watch }: StepCheckpointsProps) {
  const isDark = useColorScheme() === 'dark';

  const checkpoints: Checkpoint[] = watch('checkpoints') || [];
  const checkpointOrder = watch('checkpointOrder') || 'sequential';
  const treasureLat = watch('latitude');
  const treasureLng = watch('longitude');

  // Map picker modal state
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [pendingCoords, setPendingCoords] = useState<{ latitude: number; longitude: number } | null>(null);

  // ── helpers ────────────────────────────────────────────────────────────
  const updateCheckpoint = (idx: number, updates: Partial<Checkpoint>) => {
    const updated = checkpoints.map((cp, i) => (i === idx ? { ...cp, ...updates } : cp));
    setValue('checkpoints', updated);
  };

  const confirmAddCheckpoint = () => {
    if (!pendingCoords) return;
    const newCp: Checkpoint = {
      order: checkpoints.length + 1,
      label: `Checkpoint ${checkpoints.length + 1}`,
      latitude: pendingCoords.latitude,
      longitude: pendingCoords.longitude,
      radius: DEFAULT_RADIUS,
      clue: '',
      verificationType: 'auto',
    };
    setValue('checkpoints', [...checkpoints, newCp]);
    setPendingCoords(null);
    setShowMapPicker(false);
  };

  const deleteCheckpoint = (idx: number) => {
    Alert.alert('Remove Checkpoint', `Remove Checkpoint ${idx + 1}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: () => {
          const updated = checkpoints
            .filter((_, i) => i !== idx)
            .map((cp, i) => ({ ...cp, order: i + 1, label: `Checkpoint ${i + 1}` }));
          setValue('checkpoints', updated);
        },
      },
    ]);
  };

  const moveCheckpoint = (idx: number, dir: 'up' | 'down') => {
    const newIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= checkpoints.length) return;
    const updated = [...checkpoints];
    [updated[idx], updated[newIdx]] = [updated[newIdx], updated[idx]];
    setValue('checkpoints', updated.map((cp, i) => ({ ...cp, order: i + 1, label: `Checkpoint ${i + 1}` })));
  };

  const pickArImage = async (idx: number) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      updateCheckpoint(idx, {
        arAnchorImageUri: asset.uri,
        arAnchorImageBase64: asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : undefined,
      });
    }
  };

  // ── map region ─────────────────────────────────────────────────────────
  const mapRegion: Region = treasureLat && treasureLng
    ? { latitude: treasureLat, longitude: treasureLng, latitudeDelta: 0.01, longitudeDelta: 0.01 }
    : { latitude: 20.5937, longitude: 78.9629, latitudeDelta: 12, longitudeDelta: 12 };

  // ── render ──────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* Hero */}
      <View style={styles.hero}>
        <Text style={styles.heroEmoji}>🗺️</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Build Checkpoint Trail
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Add geo-tagged waypoints players must reach and verify in order
        </Text>
      </View>

      {/* Traversal Mode */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, isDark ? styles.textWhite : styles.textBlack]}>
          Traversal Mode
        </Text>
        <View style={styles.modeRow}>
          {[
            { key: 'sequential', icon: 'git-commit-outline', label: 'Sequential', desc: 'Must follow order 1→2→3' },
            { key: 'any', icon: 'shuffle-outline', label: 'Free Roam', desc: 'Visit in any order' },
          ].map((mode) => {
            const sel = checkpointOrder === mode.key;
            return (
              <TouchableOpacity
                key={mode.key}
                style={[
                  styles.modeCard,
                  isDark ? styles.modeCardDark : styles.modeCardLight,
                  sel && styles.modeCardSel,
                ]}
                onPress={() => setValue('checkpointOrder', mode.key as 'sequential' | 'any')}
                activeOpacity={0.75}
              >
                <Ionicons name={mode.icon as any} size={22} color={sel ? '#FF6B35' : (isDark ? '#666' : '#AAA')} />
                <Text style={[styles.modeLabel, sel ? styles.modeLabelSel : (isDark ? styles.textMuted : styles.textMutedLight)]}>
                  {mode.label}
                </Text>
                <Text style={[styles.modeDesc, isDark ? styles.textMuted : styles.textMutedLight]}>
                  {mode.desc}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Mini Map Overview */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, isDark ? styles.textWhite : styles.textBlack]}>
          Trail Overview
        </Text>
        <View style={styles.miniMapWrapper}>
          <MapView style={styles.miniMap} initialRegion={mapRegion} scrollEnabled={false} zoomEnabled={false}>
            {/* Treasure pin */}
            {treasureLat && treasureLng && (
              <Marker coordinate={{ latitude: treasureLat, longitude: treasureLng }} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={styles.treasurePin}>
                  <Ionicons name="star" size={14} color="#0F0F0F" />
                </View>
              </Marker>
            )}
            {/* Checkpoint pins */}
            {checkpoints.map((cp) => (
              <Marker key={cp.order} coordinate={{ latitude: cp.latitude, longitude: cp.longitude }} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={styles.cpPin}>
                  <Text style={styles.cpPinText}>{cp.order}</Text>
                </View>
              </Marker>
            ))}
            {/* Trail line */}
            {checkpoints.length > 1 && checkpointOrder === 'sequential' && (
              <Polyline
                coordinates={[...checkpoints.map(cp => ({ latitude: cp.latitude, longitude: cp.longitude })),
                  ...(treasureLat && treasureLng ? [{ latitude: treasureLat, longitude: treasureLng }] : [])]}
                strokeColor="#FF6B35"
                strokeWidth={2}
                lineDashPattern={[6, 4]}
              />
            )}
          </MapView>
        </View>
      </View>

      {/* Checkpoint List */}
      <View style={styles.section}>
        <View style={styles.listHeader}>
          <Text style={[styles.sectionLabel, isDark ? styles.textWhite : styles.textBlack]}>
            Checkpoints ({checkpoints.length})
          </Text>
          {checkpoints.length < 2 && (
            <Text style={styles.minHint}>Min. 2 required</Text>
          )}
        </View>

        {checkpoints.map((cp, idx) => (
          <CheckpointCard
            key={cp.order}
            cp={cp}
            idx={idx}
            total={checkpoints.length}
            isDark={isDark}
            onUpdate={(updates) => updateCheckpoint(idx, updates)}
            onMoveUp={() => moveCheckpoint(idx, 'up')}
            onMoveDown={() => moveCheckpoint(idx, 'down')}
            onDelete={() => deleteCheckpoint(idx)}
            onPickArImage={() => pickArImage(idx)}
          />
        ))}

        {/* Add Checkpoint Button */}
        <TouchableOpacity
          style={[styles.addBtn, isDark ? styles.addBtnDark : styles.addBtnLight]}
          onPress={() => { setPendingCoords(null); setShowMapPicker(true); }}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle-outline" size={20} color="#FF6B35" />
          <Text style={styles.addBtnText}>Add Checkpoint</Text>
        </TouchableOpacity>
      </View>

      {/* ── Map Picker Modal ─────────────────────────────────────────── */}
      <Modal visible={showMapPicker} animationType="slide">
        <SafeAreaView style={[styles.pickerModal, isDark ? { backgroundColor: '#0F0F0F' } : { backgroundColor: '#FFF' }]}>
          <View style={styles.pickerHeader}>
            <TouchableOpacity onPress={() => { setShowMapPicker(false); setPendingCoords(null); }}>
              <Ionicons name="close" size={24} color={isDark ? '#FFF' : '#000'} />
            </TouchableOpacity>
            <Text style={[styles.pickerTitle, isDark ? styles.textWhite : styles.textBlack]}>
              Tap to Place Checkpoint
            </Text>
            <TouchableOpacity
              style={[styles.pickerConfirmBtn, !pendingCoords && styles.pickerConfirmDisabled]}
              onPress={confirmAddCheckpoint}
              disabled={!pendingCoords}
            >
              <Text style={styles.pickerConfirmText}>Add</Text>
            </TouchableOpacity>
          </View>

          <MapView
            style={{ flex: 1 }}
            initialRegion={mapRegion}
            showsUserLocation
            onPress={(e) => setPendingCoords(e.nativeEvent.coordinate)}
          >
            {pendingCoords && (
              <Marker coordinate={pendingCoords} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={styles.cpPinPreview}>
                  <Text style={styles.cpPinText}>{checkpoints.length + 1}</Text>
                </View>
              </Marker>
            )}
            {/* Existing checkpoints context */}
            {checkpoints.map((cp) => (
              <Marker key={cp.order} coordinate={{ latitude: cp.latitude, longitude: cp.longitude }} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={styles.cpPinExisting}>
                  <Text style={styles.cpPinTextSm}>{cp.order}</Text>
                </View>
              </Marker>
            ))}
            {treasureLat && treasureLng && (
              <Marker coordinate={{ latitude: treasureLat, longitude: treasureLng }} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={styles.treasurePin}>
                  <Ionicons name="star" size={14} color="#0F0F0F" />
                </View>
              </Marker>
            )}
          </MapView>

          {!pendingCoords && (
            <View style={styles.pickerHint}>
              <Ionicons name="finger-print-outline" size={18} color="#FF6B35" />
              <Text style={styles.pickerHintText}>Tap anywhere on the map to place Checkpoint {checkpoints.length + 1}</Text>
            </View>
          )}
          {pendingCoords && (
            <View style={styles.pickerHint}>
              <Ionicons name="checkmark-circle" size={18} color="#34C759" />
              <Text style={styles.pickerHintText}>
                {pendingCoords.latitude.toFixed(5)}, {pendingCoords.longitude.toFixed(5)} — tap "Add" to confirm
              </Text>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

// ── CheckpointCard sub-component ──────────────────────────────────────────
interface CardProps {
  cp: Checkpoint;
  idx: number;
  total: number;
  isDark: boolean;
  onUpdate: (u: Partial<Checkpoint>) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onPickArImage: () => void;
}

function CheckpointCard({ cp, idx, total, isDark, onUpdate, onMoveUp, onMoveDown, onDelete, onPickArImage }: CardProps) {
  return (
    <View style={[styles.cpCard, isDark ? styles.cpCardDark : styles.cpCardLight]}>
      {/* Card Header */}
      <View style={styles.cpCardHeader}>
        <View style={styles.cpBadge}>
          <Text style={styles.cpBadgeText}>{cp.order}</Text>
        </View>
        <Text style={[styles.cpCoords, isDark ? styles.textMuted : styles.textMutedLight]}>
          {cp.latitude.toFixed(5)}, {cp.longitude.toFixed(5)}
        </Text>
        <View style={styles.cpControls}>
          <TouchableOpacity onPress={onMoveUp} disabled={idx === 0} style={styles.cpCtrlBtn}>
            <Ionicons name="chevron-up" size={16} color={idx === 0 ? '#666' : '#FF6B35'} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onMoveDown} disabled={idx === total - 1} style={styles.cpCtrlBtn}>
            <Ionicons name="chevron-down" size={16} color={idx === total - 1 ? '#666' : '#FF6B35'} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onDelete} style={styles.cpCtrlBtn}>
            <Ionicons name="trash-outline" size={16} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Verification Type */}
      <Text style={[styles.cpFieldLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
        Unlock Method
      </Text>
      <View style={styles.verifyRow}>
        {(['auto', 'ar'] as const).map((vt) => {
          const sel = cp.verificationType === vt;
          return (
            <TouchableOpacity
              key={vt}
              style={[styles.verifyChip, sel ? styles.verifyChipSel : (isDark ? styles.verifyChipDark : styles.verifyChipLight)]}
              onPress={() => onUpdate({ verificationType: vt, arAnchorImageUri: vt === 'auto' ? undefined : cp.arAnchorImageUri })}
              activeOpacity={0.7}
            >
              <Ionicons
                name={vt === 'auto' ? 'radio-outline' : 'scan-outline'}
                size={14}
                color={sel ? '#FF6B35' : (isDark ? '#8E8E93' : '#666')}
              />
              <Text style={[styles.verifyChipText, sel ? { color: '#FF6B35', fontWeight: 'bold' } : (isDark ? styles.textMuted : styles.textMutedLight)]}>
                {vt === 'auto' ? 'Auto Unlock' : 'AR Scan'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* AR fields (conditional) */}
      {cp.verificationType === 'ar' && (
        <View style={styles.arSection}>
          <Text style={[styles.cpFieldLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            AR Anchor Image
          </Text>
          <TouchableOpacity
            style={[styles.arImagePicker, isDark ? styles.arImagePickerDark : styles.arImagePickerLight]}
            onPress={onPickArImage}
            activeOpacity={0.75}
          >
            {cp.arAnchorImageUri ? (
              <Image source={{ uri: cp.arAnchorImageUri }} style={styles.arImagePreview} />
            ) : (
              <>
                <Ionicons name="camera-outline" size={24} color="#FF6B35" />
                <Text style={[styles.arImagePickerText, isDark ? styles.textMuted : styles.textMutedLight]}>
                  Tap to pick anchor image
                </Text>
              </>
            )}
          </TouchableOpacity>
          <Text style={[styles.cpFieldLabel, { marginTop: 10 }, isDark ? styles.textMuted : styles.textMutedLight]}>
            AR Overlay Text
          </Text>
          <TextInput
            style={[styles.cpInput, isDark ? styles.cpInputDark : styles.cpInputLight]}
            placeholder="e.g. 'Well done! Head south..'"
            placeholderTextColor={isDark ? '#555' : '#AAA'}
            value={cp.arText || ''}
            onChangeText={(t) => onUpdate({ arText: t })}
          />
        </View>
      )}

      {/* Clue */}
      <Text style={[styles.cpFieldLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
        Clue (revealed after verification)
      </Text>
      <TextInput
        style={[styles.cpInput, styles.cpInputMulti, isDark ? styles.cpInputDark : styles.cpInputLight]}
        placeholder="What hint do players get after reaching this checkpoint?"
        placeholderTextColor={isDark ? '#555' : '#AAA'}
        value={cp.clue}
        onChangeText={(t) => onUpdate({ clue: t })}
        multiline
        numberOfLines={3}
      />

      {/* Radius */}
      <Text style={[styles.cpFieldLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
        Unlock Radius: {cp.radius}m
      </Text>
      <View style={styles.radiusRow}>
        {[10, 20, 30, 50, 75, 100].map((r) => (
          <TouchableOpacity
            key={r}
            style={[styles.radiusChip, cp.radius === r ? styles.radiusChipSel : (isDark ? styles.radiusChipDark : styles.radiusChipLight)]}
            onPress={() => onUpdate({ radius: r })}
            activeOpacity={0.7}
          >
            <Text style={[styles.radiusChipText, cp.radius === r && { color: '#FF6B35', fontWeight: 'bold' }]}>
              {r}m
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ── styles ─────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: { alignItems: 'center', marginBottom: 24, paddingTop: 8 },
  heroEmoji: { fontSize: 48, marginBottom: 12 },
  heroTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 6 },
  heroSub: { fontSize: 13, textAlign: 'center', lineHeight: 18, paddingHorizontal: 20 },
  section: { marginBottom: 24 },
  sectionLabel: { fontSize: 14, fontWeight: '600', marginBottom: 10 },
  modeRow: { flexDirection: 'row', gap: 10 },
  modeCard: {
    flex: 1, borderRadius: 14, padding: 14, borderWidth: 1.5, alignItems: 'center', gap: 4,
  },
  modeCardDark: { backgroundColor: '#1A1A1A', borderColor: '#2A2A2A' },
  modeCardLight: { backgroundColor: '#FFF', borderColor: '#E5E5E5' },
  modeCardSel: { borderColor: '#FF6B35', backgroundColor: '#FF6B3508' },
  modeLabel: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  modeLabelSel: { color: '#FF6B35' },
  modeDesc: { fontSize: 10, textAlign: 'center', lineHeight: 14 },
  miniMapWrapper: { borderRadius: 16, overflow: 'hidden', height: 160 },
  miniMap: { flex: 1 },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  minHint: { fontSize: 11, color: '#FF9500', fontWeight: '600' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, height: 50, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', marginTop: 4,
  },
  addBtnDark: { borderColor: '#FF6B3566', backgroundColor: '#FF6B3508' },
  addBtnLight: { borderColor: '#FF6B3544', backgroundColor: '#FF6B3506' },
  addBtnText: { color: '#FF6B35', fontSize: 14, fontWeight: '600' },
  // Checkpoint Card
  cpCard: { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1 },
  cpCardDark: { backgroundColor: '#161616', borderColor: '#222' },
  cpCardLight: { backgroundColor: '#FAFAFA', borderColor: '#E5E5E5' },
  cpCardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  cpBadge: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#FF6B35',
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  cpBadgeText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  cpCoords: { flex: 1, fontSize: 11 },
  cpControls: { flexDirection: 'row', gap: 4 },
  cpCtrlBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  cpFieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 4 },
  verifyRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  verifyChip: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5,
  },
  verifyChipSel: { borderColor: '#FF6B35', backgroundColor: '#FF6B3510' },
  verifyChipDark: { borderColor: '#333', backgroundColor: '#1E1E1E' },
  verifyChipLight: { borderColor: '#E0E0E0', backgroundColor: '#F8F8F8' },
  verifyChipText: { fontSize: 12 },
  arSection: { marginBottom: 4 },
  arImagePicker: {
    height: 90, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 4,
  },
  arImagePickerDark: { borderColor: '#FF6B3566', backgroundColor: '#FF6B3508' },
  arImagePickerLight: { borderColor: '#FF6B3544', backgroundColor: '#FF6B3504' },
  arImagePreview: { width: '100%', height: '100%', borderRadius: 10 },
  arImagePickerText: { fontSize: 12 },
  cpInput: {
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 13, marginBottom: 10,
  },
  cpInputMulti: { height: 80, textAlignVertical: 'top' },
  cpInputDark: { backgroundColor: '#1E1E1E', borderColor: '#333', color: '#FFF' },
  cpInputLight: { backgroundColor: '#FFF', borderColor: '#E0E0E0', color: '#1A1A1A' },
  radiusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  radiusChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  radiusChipSel: { borderColor: '#FF6B35', backgroundColor: '#FF6B3510' },
  radiusChipDark: { borderColor: '#333', backgroundColor: '#1E1E1E' },
  radiusChipLight: { borderColor: '#E0E0E0', backgroundColor: '#F5F5F5' },
  radiusChipText: { fontSize: 12, color: '#8E8E93' },
  // Map pins
  treasurePin: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFD700',
    borderWidth: 2, borderColor: '#0F0F0F', alignItems: 'center', justifyContent: 'center',
  },
  cpPin: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#FF6B35',
    borderWidth: 2, borderColor: '#FFF', alignItems: 'center', justifyContent: 'center',
  },
  cpPinPreview: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#FF6B35',
    borderWidth: 2.5, borderColor: '#FFF', alignItems: 'center', justifyContent: 'center',
  },
  cpPinExisting: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: '#8E8E93',
    borderWidth: 1.5, borderColor: '#FFF', alignItems: 'center', justifyContent: 'center',
  },
  cpPinText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  cpPinTextSm: { color: '#FFF', fontWeight: 'bold', fontSize: 10 },
  // Map picker modal
  pickerModal: { flex: 1 },
  pickerHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: '#E5E5E5',
  },
  pickerTitle: { fontSize: 16, fontWeight: '600' },
  pickerConfirmBtn: { backgroundColor: '#FF6B35', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  pickerConfirmDisabled: { backgroundColor: '#CCC' },
  pickerConfirmText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  pickerHint: {
    position: 'absolute', bottom: 32, left: 20, right: 20,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(15,15,15,0.8)', borderRadius: 12, padding: 12,
  },
  pickerHintText: { color: '#FFF', fontSize: 12, flex: 1, lineHeight: 18 },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
