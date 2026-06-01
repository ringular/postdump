// ============================================================
// Sample Posts — Browse & like posts to calibrate AI taste
// ============================================================
import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '@/store';
import { useTheme } from '@/theme';
import { SAMPLE_POSTS } from '@/data/sample-posts';
import type { SamplePost } from '@/data/sample-posts';
import type { LikedPost } from '@/store/slices/toneSlice';
import { ArrowLeft } from 'phosphor-react-native';

const ALL = 'All';
const PLATFORMS = [ALL, 'linkedin', 'x'] as const;
const STYLES = [ALL, 'storytelling', 'data-driven', 'direct', 'thoughtful', 'humorous'] as const;

export default function SamplePostsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const likedPosts = useAppStore((s) => s.likedPosts);
  const likePost = useAppStore((s) => s.likePost);
  const unlikePost = useAppStore((s) => s.unlikePost);

  const [platformFilter, setPlatformFilter] = useState<typeof PLATFORMS[number]>('All');
  const [styleFilter, setStyleFilter] = useState<typeof STYLES[number]>('All');

  const filtered = SAMPLE_POSTS.filter((p) => {
    if (platformFilter !== ALL && p.platform !== platformFilter) return false;
    if (styleFilter !== ALL && p.style !== styleFilter) return false;
    return true;
  });

  const isLiked = (id: string) => likedPosts.some((p: LikedPost) => p.id === id);

  const handleToggle = (post: SamplePost) => {
    if (isLiked(post.id)) {
      unlikePost(post.id);
    } else {
      likePost({
        id: post.id,
        content: post.content,
        platform: post.platform,
        style: post.style,
      });
    }
  };

  const likedCount = likedPosts.length;

  const colours = theme?.colours ?? {
    surface: { primary: '#111', secondary: '#1a1a1a' },
    text: { primary: '#fff', secondary: '#aaa', tertiary: '#666', inverse: '#000' },
    border: { default: '#333' },
  };
  const brand = theme?.brand ?? { primary: '#FF6B6B' };
  const borderRadius = theme?.borderRadius ?? { sm: 6, md: 10, lg: 14, full: 999 };

  return (
    <View style={[s.root, { backgroundColor: colours.surface.primary }]}>
      {/* Header navbar */}
      <View style={s.navbar}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={s.backBtn}>
          <ArrowLeft size={24} color={colours.text.primary} weight="bold" />
        </Pressable>
        <Text style={[s.title, { color: colours.text.primary }]}>Sample Posts</Text>
        {likedCount > 0 && (
          <View style={[s.likedBadge, { backgroundColor: brand.primary }]}>
            <Text style={[s.likedBadgeText, { color: '#fff' }]}>
              {likedCount} liked
            </Text>
          </View>
        )}
      </View>
      <Text style={[s.subtitle, { color: colours.text.secondary }]}>
        Like posts that match your style. The AI learns from these.
      </Text>

      {/* Platform filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow} contentContainerStyle={s.filterContent}>
        {PLATFORMS.map((pf) => (
          <Pressable
            key={pf}
            onPress={() => setPlatformFilter(pf)}
            style={[
              s.chip,
              {
                backgroundColor: platformFilter === pf ? brand.primary : colours.surface.secondary,
                borderColor: platformFilter === pf ? brand.primary : colours.border.default,
              },
            ]}>
            <Text style={[s.chipText, {
              color: platformFilter === pf ? '#fff' : colours.text.secondary,
            }]}>
              {pf === ALL ? 'All' : pf === 'linkedin' ? 'LinkedIn' : 'X'}
            </Text>
          </Pressable>
        ))}
        {/* Divider bullet */}
        <Text style={[s.divider, { color: colours.text.tertiary }]}>·</Text>
        {/* Style filter */}
        {STYLES.map((st) => (
          <Pressable
            key={st}
            onPress={() => setStyleFilter(st)}
            style={[
              s.chip,
              {
                backgroundColor: styleFilter === st ? brand.primary : colours.surface.secondary,
                borderColor: styleFilter === st ? brand.primary : colours.border.default,
              },
            ]}>
            <Text style={[s.chipText, {
              color: styleFilter === st ? '#fff' : colours.text.secondary,
            }]}>
              {st === ALL ? 'All styles' : st}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Post cards */}
      <ScrollView contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
        {filtered.map((post) => {
          const liked = isLiked(post.id);
          return (
            <View
              key={post.id}
              style={[s.card, { backgroundColor: colours.surface.secondary, borderColor: colours.border.default }]}>
              {/* Platform + style badges */}
              <View style={s.cardMeta}>
                <View style={[s.platformBadge, {
                  backgroundColor: post.platform === 'linkedin' ? '#0077B5' : '#1DA1F2',
                }]}>
                  <Text style={s.platformBadgeText}>
                    {post.platform === 'linkedin' ? 'LI' : 'X'}
                  </Text>
                </View>
                <Text style={[s.styleLabel, { color: colours.text.tertiary }]}>
                  {post.label}
                </Text>
                {/* Like button */}
                <Pressable
                  onPress={() => handleToggle(post)}
                  hitSlop={12}
                  style={[
                    s.likeBtn,
                    {
                      backgroundColor: liked ? brand.primary : 'transparent',
                      borderColor: liked ? brand.primary : colours.text.tertiary,
                    },
                  ]}>
                  <Text style={[s.likeIcon, { color: liked ? '#fff' : colours.text.secondary }]}>
                    {liked ? '♥' : '♡'}
                  </Text>
                </Pressable>
              </View>

              {/* Post body */}
              <Text style={[s.postBody, { color: colours.text.primary }]} numberOfLines={12}>
                {post.content}
              </Text>

              {/* Liked indicator */}
              {liked && (
                <View style={[s.likedTag, { backgroundColor: brand.primary + '1A' }]}>
                  <Text style={[s.likedTagText, { color: brand.primary }]}>
                    ♥ Liked — AI will learn from this style
                  </Text>
                </View>
              )}
            </View>
          );
        })}

        {filtered.length === 0 && (
          <Text style={[s.empty, { color: colours.text.tertiary }]}>
            No posts match the selected filters.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
  },
  backBtn: { padding: 4 },
  title: { fontSize: 20, fontWeight: '700', flex: 1 },
  subtitle: { fontSize: 13, lineHeight: 18, marginBottom: 8, paddingHorizontal: 20 },
  likedBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  likedBadgeText: { fontSize: 12, fontWeight: '600' },
  filterRow: { maxHeight: 44, marginBottom: 8 },
  filterContent: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  divider: { marginHorizontal: 4, fontSize: 14 },
  list: { paddingHorizontal: 20, paddingBottom: 40, gap: 12 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  platformBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  platformBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  styleLabel: { fontSize: 12, fontWeight: '500', flex: 1 },
  likeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeIcon: { fontSize: 18 },
  postBody: { fontSize: 14, lineHeight: 21 },
  likedTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  likedTagText: { fontSize: 11, fontWeight: '600' },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 14 },
});
