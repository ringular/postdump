import React, { useState, useRef, useCallback } from 'react';
import { Tabs, router } from 'expo-router';
import { View, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { spacing, borderRadius, brand } from '@/theme/tokens';
import { FileText, CalendarBlank, Plus } from 'phosphor-react-native';
import * as Haptics from 'expo-haptics';
import { DumpDrawer } from '@/components/dump/DumpDrawer';

export default function TabsLayout() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  // Drawer state
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [drawerInitialMode, setDrawerInitialMode] = useState<'speak' | null>(null);

  const openDrawer = useCallback((mode?: 'speak') => {
    setDrawerInitialMode(mode ?? null);
    setDrawerVisible(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerVisible(false);
    setDrawerInitialMode(null);
  }, []);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            borderTopColor: theme.colours.border.default,
            backgroundColor: theme.colours.background.secondary,
            height: 64 + insets.bottom,
            paddingBottom: Math.max(8, insets.bottom),
          },
          tabBarActiveTintColor: theme.brand.primary,
          tabBarInactiveTintColor: theme.colours.text.tertiary,
          tabBarLabelStyle: {
            fontFamily: theme.typography.family.bodyMedium,
            fontSize: 11,
            marginTop: spacing.xxs,
          },
        }}>
        <Tabs.Screen
          name="drafts"
          options={{
            title: 'Drafts',
            tabBarIcon: ({ color, size }: any) => (
              <FileText size={size ?? 24} color={color} weight="fill" />
            ),
          }}
        />
        <Tabs.Screen
          name="dump"
          options={{
            title: 'Dump',
            tabBarIcon: () => null,
            tabBarButton: () => {
              return (
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    router.navigate('/(tabs)/dump');
                    openDrawer();
                  }}
                  onLongPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    router.navigate('/(tabs)/dump');
                    openDrawer('speak');
                  }}
                  delayLongPress={400}
                  android_ripple={{ borderless: false, radius: 28 }}
                  style={styles.centerButtonContainer}>
                  <View
                    style={[
                      styles.centerButtonInner,
                      { backgroundColor: theme.brand.primary },
                    ]}>
                    <Plus size={28} color="#fff" weight="bold" />
                  </View>
                </Pressable>
              );
            },
          }}
        />
        <Tabs.Screen
          name="schedule"
          options={{
            title: 'Schedule',
            tabBarIcon: ({ color, size }: any) => (
              <CalendarBlank size={size ?? 24} color={color} weight="fill" />
            ),
          }}
        />
      </Tabs>

      {/* Dump drawer — overlays on top of any tab */}
      <DumpDrawer
        visible={drawerVisible}
        onClose={closeDrawer}
        initialMode={drawerInitialMode}
      />
    </>
  );
}

const styles = StyleSheet.create({
  centerButtonContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -20,
  },
  centerButtonInner: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: brand.deepSlate,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
    borderWidth: 3,
    borderColor: brand.deepSlateDark,
  },
});
