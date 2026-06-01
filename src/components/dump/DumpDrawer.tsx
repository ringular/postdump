import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Modal,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as DocumentPicker from 'expo-document-picker';
import {
  PencilSimple,
  Microphone,
  ClipboardText,
  UploadSimple,
  Sparkle,
  ArrowLeft,
  X,
} from 'phosphor-react-native';
import { useTheme, textStyles, spacing, borderRadius } from '@/theme';
import { useGenerateDrafts } from '@/hooks/useGenerateDrafts';
import { useLocalSpeechToText } from '@/hooks/useLocalSpeechToText';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { ideasApi } from '@/api/services/ideas';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const GRID_PAD = spacing.lg;
const GRID_GAP = spacing.sm;
const BUTTON_SIZE = (SCREEN_W - GRID_PAD * 2 - GRID_GAP) / 2;

type DrawerStep = 'pick' | 'type' | 'speak';

interface DumpDrawerProps {
  visible: boolean;
  onClose: () => void;
  /** If true, jump straight to speak mode (long-press shortcut) */
  initialMode?: 'speak' | null;
}

export function DumpDrawer({ visible, onClose, initialMode }: DumpDrawerProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { submitText, submitVoiceTranscript } = useGenerateDrafts();

  const [step, setStep] = useState<DrawerStep>('pick');
  const [textInput, setTextInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<('linkedin' | 'x')[]>(['linkedin', 'x']);

  // Reset state when drawer opens/closes
  useEffect(() => {
    if (visible) {
      if (initialMode === 'speak') {
        setStep('speak');
      } else {
        setStep('pick');
      }
      setTextInput('');
      setSelectedPlatforms(['linkedin', 'x']);
    }
  }, [visible, initialMode]);

  const getSelectedPlatforms = useCallback((): ('linkedin' | 'x')[] => {
    return selectedPlatforms;
  }, [selectedPlatforms]);

  // ── Actions ──

  const handlePaste = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const clip = await Clipboard.getStringAsync();
      if (!clip || !clip.trim()) {
        Alert.alert('Nothing to paste', 'Your clipboard is empty.');
        return;
      }
      submitText(clip.trim(), getSelectedPlatforms());
      onClose();
    } catch (e: any) {
      Alert.alert('Paste failed', e.message);
    }
  }, [submitText, onClose, getSelectedPlatforms]);

  const handleUpload = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const file = result.assets[0];
      setIsUploading(true);

      const uploadResult = await ideasApi.uploadDocument({
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'application/octet-stream',
      });

      const content = uploadResult.extractedText
        ? `Uploaded file: ${uploadResult.fileName}\n\n${uploadResult.extractedText}`
        : `Uploaded file: ${uploadResult.fileName}`;

      submitText(content, getSelectedPlatforms());
      onClose();
    } catch (e: any) {
      Alert.alert('Upload failed', e.message || 'Could not upload file');
    } finally {
      setIsUploading(false);
    }
  }, [submitText, onClose, getSelectedPlatforms]);

  const handleSubmitText = useCallback(() => {
    if (!textInput.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    submitText(textInput.trim(), getSelectedPlatforms());
    setTextInput('');
    onClose();
  }, [textInput, submitText, onClose, getSelectedPlatforms]);

  const handleVoiceComplete = useCallback(
    (transcript: string) => {
      submitVoiceTranscript(transcript, getSelectedPlatforms());
      onClose();
    },
    [submitVoiceTranscript, onClose, getSelectedPlatforms],
  );

  const goBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep('pick');
  }, []);

  // ── Grid buttons ──

  const gridButtons = [
    {
      key: 'type',
      label: 'Type',
      Icon: PencilSimple,
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setStep('type');
      },
    },
    {
      key: 'speak',
      label: 'Speak',
      Icon: Microphone,
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setStep('speak');
      },
    },
    {
      key: 'paste',
      label: 'Paste',
      Icon: ClipboardText,
      onPress: handlePaste,
    },
    {
      key: 'upload',
      label: isUploading ? 'Uploading...' : 'Upload',
      Icon: UploadSimple,
      onPress: handleUpload,
    },
  ];

  // ── Header with optional back ──

  const renderHeader = (title: string, showBack: boolean) => (
    <View style={styles.drawerHeader}>
      {showBack ? (
        <Pressable onPress={goBack} hitSlop={12} style={styles.backBtn}>
          <ArrowLeft size={22} color={theme.colours.text.primary} />
        </Pressable>
      ) : (
        <View style={styles.backBtnPlaceholder} />
      )}
      <Text style={[textStyles.h4, { color: theme.colours.text.primary }]}>
        {title}
      </Text>
      <Pressable onPress={onClose} hitSlop={12}>
        <X size={22} color={theme.colours.text.secondary} />
      </Pressable>
    </View>
  );

  // ── Render step content ──

  const renderContent = () => {
    switch (step) {
      case 'pick':
        return (
          <>
            {renderHeader('New Dump', false)}

            {/* ── Platform toggle ── */}
            <View style={styles.platformToggleRow}>
              <Text style={[textStyles.caption, { color: theme.colours.text.tertiary, marginRight: spacing.sm }]}>
                Draft for:
              </Text>
              {([
                { key: 'both', label: 'Both', platforms: ['linkedin', 'x'] as const },
                { key: 'linkedin', label: 'LinkedIn', platforms: ['linkedin'] as const },
                { key: 'x', label: 'X', platforms: ['x'] as const },
              ] as const).map((pill) => {
                const isActive =
                  selectedPlatforms.length === pill.platforms.length &&
                  selectedPlatforms.every((p) => (pill.platforms as readonly string[]).includes(p));
                return (
                  <Pressable
                    key={pill.key}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedPlatforms([...pill.platforms]);
                    }}
                    style={[
                      styles.platformPill,
                      {
                        backgroundColor: isActive
                          ? theme.brand.primary
                          : 'transparent',
                        borderColor: isActive
                          ? theme.brand.primary
                          : theme.colours.border.default,
                      },
                    ]}>
                    <Text
                      style={[
                        textStyles.caption,
                        {
                          color: isActive ? '#fff' : theme.colours.text.tertiary,
                          fontFamily: 'Outfit_600SemiBold',
                        },
                      ]}>
                      {pill.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Row 1 */}
            <View style={styles.gridRow}>
              {gridButtons.slice(0, 2).map((btn) => (
                <Pressable
                  key={btn.key}
                  onPress={btn.onPress}
                  style={({ pressed }) => [
                    styles.gridButton,
                    {
                      backgroundColor: pressed
                        ? theme.brand.primary + '18'
                        : theme.colours.surface.primary,
                      borderColor: theme.colours.border.default,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}>
                  {isUploading && btn.key === 'upload' ? (
                    <ActivityIndicator size={32} color={theme.brand.primary} />
                  ) : (
                    <btn.Icon
                      size={32}
                      color={theme.brand.primary}
                      weight="fill"
                    />
                  )}
                  <Text
                    style={[
                      textStyles.label,
                      {
                        color: theme.colours.text.primary,
                        marginTop: spacing.xs,
                      },
                    ]}>
                    {btn.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {/* Row 2 */}
            <View style={styles.gridRow}>
              {gridButtons.slice(2, 4).map((btn) => (
                <Pressable
                  key={btn.key}
                  onPress={btn.onPress}
                  style={({ pressed }) => [
                    styles.gridButton,
                    {
                      backgroundColor: pressed
                        ? theme.brand.primary + '18'
                        : theme.colours.surface.primary,
                      borderColor: theme.colours.border.default,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}>
                  {isUploading && btn.key === 'upload' ? (
                    <ActivityIndicator size={32} color={theme.brand.primary} />
                  ) : (
                    <btn.Icon
                      size={32}
                      color={theme.brand.primary}
                      weight="fill"
                    />
                  )}
                  <Text
                    style={[
                      textStyles.label,
                      {
                        color: theme.colours.text.primary,
                        marginTop: spacing.xs,
                      },
                    ]}>
                    {btn.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        );

      case 'type':
        return (
          <View>
            {renderHeader('Type', true)}
            <TextInput
              multiline
              autoFocus
              placeholder="Drop your thoughts here..."
              value={textInput}
              onChangeText={setTextInput}
              placeholderTextColor={theme.colours.text.tertiary}
              style={[
                styles.textArea,
                {
                  color: theme.colours.text.primary,
                  backgroundColor: theme.colours.surface.primary,
                  borderColor: theme.brand.primary,
                  fontFamily: theme.typography.family.body,
                },
              ]}
            />
            <Pressable
              onPress={handleSubmitText}
              disabled={!textInput.trim()}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: textInput.trim()
                    ? theme.brand.primary
                    : theme.colours.border.default,
                  opacity: textInput.trim() ? 1 : 0.5,
                  transform: [
                    { scale: pressed && textInput.trim() ? 0.96 : 1 },
                  ],
                },
              ]}>
              <Sparkle size={16} color="#fff" weight="fill" />
              <Text
                style={[
                  textStyles.label,
                  { color: '#fff', marginLeft: spacing.xxs },
                ]}>
                Dump it
              </Text>
            </Pressable>
          </View>
        );

      case 'speak':
        return (
          <>
            {renderHeader('Speak', true)}
            <VoiceRecorderInline
              onTranscript={handleVoiceComplete}
              theme={theme}
            />
          </>
        );

      default:
        return null;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1, justifyContent: 'flex-end' }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
        <Pressable style={[styles.backdrop, { flex: 1 }]} onPress={onClose} />
        <View
          style={[
            styles.drawerContainer,
            {
              backgroundColor: theme.colours.background.primary,
              borderColor: theme.colours.border.default,
              paddingBottom: insets.bottom + spacing['3xl'],
            },
          ]}>
          {/* Drag handle indicator */}
          <View style={styles.handleRow}>
            <View
              style={[
                styles.handle,
                { backgroundColor: theme.colours.border.default },
              ]}
            />
          </View>
          {renderContent()}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────
// VoiceRecorderInline
// ─────────────────────────────────────────────────────────────────

function VoiceRecorderInline({
  onTranscript,
  theme,
}: {
  onTranscript: (text: string) => void;
  theme: any;
}) {
  const { transcript, isListening, start, stop } =
    useLocalSpeechToText();
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();
  const [isUploading, setIsUploading] = useState(false);

  const handleToggle = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isListening) {
      // Stop both recording and transcription
      const text = await stop();
      const audioUri = await stopRecording();

      // Upload audio in background (fire-and-forget)
      if (audioUri) {
        setIsUploading(true);
        ideasApi.uploadVoice({
          uri: audioUri,
          name: `voice-${Date.now()}.m4a`,
          type: 'audio/m4a',
        }).then((result) => {
          console.log('[voice] uploaded:', result.fileUrl);
        }).catch((uploadErr) => {
          console.warn('[voice] upload failed:', uploadErr);
        }).finally(() => setIsUploading(false));
      }

      if (text && text.trim()) {
        onTranscript(text.trim());
      } else {
        Alert.alert('Nothing captured', 'No speech detected. Try again.');
      }
    } else {
      // Start both
      await start();
      await startRecording();
    }
  }, [isListening, isRecording, start, stop, startRecording, stopRecording, onTranscript]);

  const isActive = isListening || isRecording;

  return (
    <View style={styles.voiceInline}>
      {transcript ? (
        <View
          style={[
            styles.transcriptBox,
            { borderColor: theme.colours.border.default },
          ]}>
          <Text style={[textStyles.body, { color: theme.colours.text.primary }]}>
            {transcript}
          </Text>
          {isUploading && (
            <ActivityIndicator
              size={14}
              color={theme.colours.text.tertiary}
              style={{ marginTop: spacing.sm }}
            />
          )}
        </View>
      ) : (
        <View style={{ alignItems: 'center', marginBottom: spacing.md }}>
          {/* Recording indicator dots */}
          {isRecording && (
            <View style={{ flexDirection: 'row', gap: 4, marginBottom: spacing.sm }}>
              {[0, 1, 2].map((i) => (
                <Animated.View
                  key={i}
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: theme.colours.text.error,
                  }}
                />
              ))}
            </View>
          )}
          <Text
            style={[
              textStyles.bodySm,
              {
                color: isActive ? theme.colours.text.error : theme.colours.text.tertiary,
                textAlign: 'center',
              },
            ]}>
            {isActive ? 'Recording...' : 'Tap the mic to start speaking'}
          </Text>
        </View>
      )}
      <Pressable
        onPress={handleToggle}
        style={({ pressed }) => [
          styles.micButton,
          {
            backgroundColor: isActive
              ? theme.colours.text.error
              : theme.brand.primary,
            transform: [{ scale: pressed ? 0.92 : 1 }],
          },
        ]}>
        <Microphone size={28} color="#fff" weight="fill" />
      </Pressable>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  drawerContainer: {
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: GRID_PAD,
    paddingBottom: spacing['3xl'],
    // Max height so it doesn't cover the whole screen
    maxHeight: SCREEN_H * 0.75,
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
    paddingTop: spacing.xs,
  },
  backBtn: {
    padding: spacing.xs,
  },
  backBtnPlaceholder: {
    width: 38, // match back button width for centering
  },
  gridRow: {
    flexDirection: 'row',
    gap: GRID_GAP,
    marginBottom: GRID_GAP,
  },
  platformToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.xxs,
  },
  platformPill: {
    paddingVertical: spacing.xxs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    marginLeft: spacing.xxs,
  },
  gridButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE * 0.75,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textArea: {
    borderWidth: 2,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: textStyles.body.fontSize,
    lineHeight: 22,
    minHeight: 140,
    textAlignVertical: 'top' as any,
    marginBottom: spacing.md,
  },
  submitBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceInline: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  transcriptBox: {
    width: '100%',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
    minHeight: 60,
  },
  micButton: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
});
