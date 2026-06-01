/**
 * SlotDetailSheet — Detail view when tapping a scheduled slot in the timeline.
 *
 * Shows full post content with actions:
 *   • Edit (text + media)
 *   • Reschedule (relative date/time presets + custom text input)
 *   • Post now
 *   • Back to Draft (throw back to drafts for refinement)
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme, spacing, borderRadius, textStyles, brand } from '@/theme';
import { Button } from '@/components/ui';
import * as DocumentPicker from 'expo-document-picker';
import { updateDraft } from '@/api/services/drafts';
import { uploadPhoto } from '@/api/services/ideas';

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  const min = String(m).padStart(2, '0');
  const day = d.getDate();
  return `${months[d.getMonth()]} ${day} at ${hour}:${min} ${ampm}`;
}

function QuickTimeButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.quickTimeBtn,
        {
          backgroundColor: active ? brand.coral + '18' : theme.colours.surface.tertiary,
          borderColor: active ? brand.coral : 'transparent',
          borderWidth: active ? 1 : 0,
        },
      ]}>
      <Text
        style={[
          textStyles.caption,
          {
            color: active ? brand.coral : theme.colours.text.secondary,
            fontFamily: theme.typography.family.bodySemi,
          },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface SlotDetailSheetProps {
  visible: boolean;
  slot: {
    id: string;
    draftId: string;
    platform: 'linkedin' | 'x';
    scheduledAt: string;
    status: string;
    draft?: {
      id: string;
      content: string;
      platform: string;
      media?: string;
    };
  };
  onClose: () => void;
  onReschedule: (slotId: string, scheduledAt: string) => void;
  onPostNow: (slotId: string) => void;
  onUnapprove: (draftId: string) => void;
  onDelete: (slotId: string) => void;
  onEdited: () => void;
}

export function SlotDetailSheet({
  visible,
  slot,
  onClose,
  onReschedule,
  onPostNow,
  onUnapprove,
  onDelete,
  onEdited,
}: SlotDetailSheetProps) {
  const { theme } = useTheme();
  const [showCustom, setShowCustom] = useState(false);
  const [customDate, setCustomDate] = useState('');
  const [customTime, setCustomTime] = useState('');
  const [quickTime, setQuickTime] = useState<string | null>(null);

  // ── Edit mode state ──
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(slot.draft?.content || '');
  const [editMediaUrls, setEditMediaUrls] = useState<string[]>(() => {
    if (!slot.draft?.media) return [];
    try {
      const parsed = JSON.parse(slot.draft.media);
      return parsed.urls || [];
    } catch {
      return [];
    }
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!visible) return null;

  const platformColor =
    slot.platform === 'linkedin' ? theme.platform.linkedin : theme.colours.text.primary;
  const platformLabel = slot.platform === 'linkedin' ? 'LinkedIn' : 'X';

  // ── Quick time presets ──
  const handleQuickTime = useCallback(
    (preset: string) => {
      setQuickTime(preset);
      const now = new Date();

      if (preset === 'now') {
        onPostNow(slot.id);
        onClose();
        return;
      }

      let target: Date;
      switch (preset) {
        case '1h':
          target = new Date(now.getTime() + 60 * 60 * 1000);
          break;
        case '3h':
          target = new Date(now.getTime() + 3 * 60 * 60 * 1000);
          break;
        case 'tomorrow-9am':
          target = new Date(now);
          target.setDate(target.getDate() + 1);
          target.setHours(9, 0, 0, 0);
          break;
        case '2d-10am':
          target = new Date(now);
          target.setDate(target.getDate() + 2);
          target.setHours(10, 0, 0, 0);
          break;
        default:
          return;
      }

      onReschedule(slot.id, target.toISOString());
      onClose();
    },
    [slot.id, onReschedule, onPostNow, onClose],
  );

  // ── Custom date/time ──
  const handleCustomDate = () => {
    setShowCustom(true);
    const d = new Date(slot.scheduledAt);
    setCustomDate(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    );
    setCustomTime(
      `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
    );
  };

  const handleCustomSubmit = () => {
    const combined = `${customDate}T${customTime}:00`;
    try {
      const d = new Date(combined);
      if (isNaN(d.getTime())) return;
      onReschedule(slot.id, d.toISOString());
      onClose();
    } catch {
      // ignore invalid dates
    }
  };

  const handleUnapprove = () => {
    onUnapprove(slot.draftId);
    onClose();
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete this slot?',
      'The post will be removed from your schedule. You can re-approve the draft later.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setIsDeleting(true);
            onDelete(slot.id);
            onClose();
          },
        },
      ],
    );
  };

  // ── Edit handlers ──
  const startEditing = () => {
    setEditContent(slot.draft?.content || '');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditContent(slot.draft?.content || '');
  };

  const handleAddMedia = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'video/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets?.[0];
      if (!file) return;

      // Upload the file
      const uploaded = await uploadPhoto({
        uri: file.uri,
        name: file.name || 'image.jpg',
        type: file.mimeType || 'image/jpeg',
      });
      if (uploaded?.imageUrl) {
        setEditMediaUrls((prev) => [...prev, uploaded.imageUrl]);
      }
    } catch (err: any) {
      Alert.alert('Upload failed', err.message || 'Could not upload media');
    }
  };

  const handleRemoveMedia = (url: string) => {
    setEditMediaUrls((prev) => prev.filter((u) => u !== url));
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return;
    setIsSaving(true);
    try {
      await updateDraft(slot.draftId, {
        content: editContent.trim(),
        media: editMediaUrls.length > 0 ? { urls: editMediaUrls } : undefined,
      });
      onEdited();
      setIsEditing(false);
      onClose();
    } catch (err: any) {
      Alert.alert('Save failed', err.message || 'Could not save draft');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardWrap}>
    <View style={[styles.overlay, { backgroundColor: theme.colours.background.overlay }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.colours.background.elevated }]}>
        {/* Drag handle */}
        <View style={[styles.handle, { backgroundColor: theme.colours.border.default }]} />

        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          {/* Platform + time header */}
          <View style={styles.header}>
            <View style={[styles.platformBadge, { backgroundColor: platformColor + '14' }]}>
              <Text
                style={[
                  textStyles.caption,
                  { color: platformColor, fontFamily: theme.typography.family.bodySemi },
                ]}>
                {platformLabel}
              </Text>
            </View>
            <Text style={[textStyles.caption, { color: theme.colours.text.tertiary }]}>
              {formatDateTime(slot.scheduledAt)}
            </Text>
          </View>

          {/* ── Content — edit mode or view mode ── */}
          {isEditing ? (
            <View style={styles.editSection}>
              <TextInput
                value={editContent}
                onChangeText={setEditContent}
                multiline
                placeholder="Edit your post..."
                placeholderTextColor={theme.colours.text.tertiary}
                style={[
                  styles.editTextInput,
                  {
                    backgroundColor: theme.colours.surface.secondary,
                    color: theme.colours.text.primary,
                    borderColor: theme.colours.border.default,
                  },
                ]}
              />

              {/* Media previews */}
              {editMediaUrls.length > 0 && (
                <View style={styles.mediaPreviewRow}>
                  {editMediaUrls.map((url) => (
                    <View key={url} style={styles.mediaPreview}>
                      <Text
                        style={[textStyles.micro, { color: theme.colours.text.secondary }]}
                        numberOfLines={1}>
                        {url.split('/').pop()}
                      </Text>
                      <Pressable onPress={() => handleRemoveMedia(url)}>
                        <Text style={[textStyles.micro, { color: brand.coral }]}>✕ Remove</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              {/* Edit actions */}
              <View style={styles.editActions}>
                <Button
                  title="Add Media"
                  onPress={handleAddMedia}
                  variant="ghost"
                  style={{ flex: 1 }}
                />
                <Button title="Cancel" onPress={cancelEditing} variant="ghost" style={{ flex: 1 }} />
                <Button
                  title={isSaving ? 'Saving...' : 'Save'}
                  onPress={handleSaveEdit}
                  variant="primary"
                  style={{ flex: 1 }}
                  disabled={isSaving}
                />
              </View>
            </View>
          ) : (
            <>
              <View style={[styles.contentBox, { borderColor: theme.colours.border.subtle }]}>
                <Text
                  style={[textStyles.body, { color: theme.colours.text.primary, lineHeight: 24 }]}>
                  {slot.draft?.content || '(no content)'}
                </Text>
              </View>

              {/* Edit button */}
              <Pressable onPress={startEditing} style={styles.editTrigger}>
                <Text style={[textStyles.caption, { color: theme.colours.text.secondary }]}>
                  ✎ Edit
                </Text>
              </Pressable>
            </>
          )}

          {/* ── Quick reschedule presets (hidden in edit mode) ── */}
          {!isEditing && (
            <>
              <Text
                style={[
                  textStyles.label,
                  { color: theme.colours.text.secondary, marginTop: spacing.sm },
                ]}>
                Reschedule
              </Text>
              <View style={styles.quickRow}>
                <QuickTimeButton label="Post now" active={quickTime === 'now'} onPress={() => handleQuickTime('now')} />
                <QuickTimeButton label="+1 hr" active={quickTime === '1h'} onPress={() => handleQuickTime('1h')} />
                <QuickTimeButton label="+3 hr" active={quickTime === '3h'} onPress={() => handleQuickTime('3h')} />
              </View>
              <View style={styles.quickRow}>
                <QuickTimeButton
                  label="Tomorrow 9am"
                  active={quickTime === 'tomorrow-9am'}
                  onPress={() => handleQuickTime('tomorrow-9am')}
                />
                <QuickTimeButton
                  label="+2 days 10am"
                  active={quickTime === '2d-10am'}
                  onPress={() => handleQuickTime('2d-10am')}
                />
                <QuickTimeButton label="Custom..." active={showCustom} onPress={handleCustomDate} />
              </View>

              {/* ── Custom date/time inputs ── */}
              {showCustom && (
                <View style={[styles.customRow, { borderColor: theme.colours.border.subtle }]}>
                  <Text style={[textStyles.caption, { color: theme.colours.text.secondary }]}>
                    Date (YYYY-MM-DD)
                  </Text>
                  <View style={styles.customInputs}>
                    <TextInput
                      value={customDate}
                      onChangeText={setCustomDate}
                      placeholder="2026-05-12"
                      placeholderTextColor={theme.colours.text.tertiary}
                      style={[
                        styles.customInput,
                        {
                          backgroundColor: theme.colours.surface.secondary,
                          color: theme.colours.text.primary,
                          borderColor: theme.colours.border.default,
                        },
                      ]}
                    />
                    <TextInput
                      value={customTime}
                      onChangeText={setCustomTime}
                      placeholder="09:00"
                      placeholderTextColor={theme.colours.text.tertiary}
                      style={[
                        styles.customInput,
                        {
                          backgroundColor: theme.colours.surface.secondary,
                          color: theme.colours.text.primary,
                          borderColor: theme.colours.border.default,
                        },
                      ]}
                    />
                  </View>
                  <Button
                    title="Set"
                    onPress={handleCustomSubmit}
                    variant="primary"
                    style={{ alignSelf: 'flex-end' }}
                  />
                </View>
              )}
            </>
          )}

          {/* ── Actions ── */}
          {!isEditing && (
            <View style={styles.actions}>
              <Button
                title="Delete"
                onPress={handleDelete}
                variant="ghost"
                style={{ flex: 1 }}
              />
              <Button
                title="Back to Draft"
                onPress={handleUnapprove}
                variant="ghost"
                style={{ flex: 1 }}
              />
              <Button title="Close" onPress={onClose} variant="primary" style={{ flex: 1 }} />
            </View>
          )}
        </ScrollView>
      </View>
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardWrap: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 60,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  platformBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing['2xs'],
    borderRadius: borderRadius.sm,
  },
  contentBox: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  editTrigger: {
    alignSelf: 'flex-end',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  // Edit mode styles
  editSection: {
    gap: spacing.md,
  },
  editTextInput: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    fontSize: 16,
    lineHeight: 24,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  mediaPreviewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mediaPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    maxWidth: '100%',
  },
  editActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  quickTimeBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  customRow: {
    borderTopWidth: 1,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  customInputs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    fontSize: 15,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
});