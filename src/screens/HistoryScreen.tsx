import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassCard, StarIcon, CloseIcon } from '../components';
import { Colors, Gradients, Spacing, Typography, Shadows, BorderRadius } from '../theme';

// Mock Data matching Tech Arch Schema
const MOCK_HISTORY = [
  {
    id: '1',
    gestureText: 'Hello',
    translatedText: 'Hello',
    confidence: 0.98,
    timestamp: Date.now() - 1000 * 60 * 5, // 5 mins ago
    isFavorite: true,
  },
  {
    id: '2',
    gestureText: 'Thank You',
    translatedText: 'Thank You',
    confidence: 0.95,
    timestamp: Date.now() - 1000 * 60 * 60, // 1 hour ago
    isFavorite: false,
  },
  {
    id: '3',
    gestureText: 'Help',
    translatedText: 'I need help',
    confidence: 0.92,
    timestamp: Date.now() - 1000 * 60 * 60 * 24, // 1 day ago
    isFavorite: true,
  },
  {
    id: '4',
    gestureText: 'Nice to meet you',
    translatedText: 'Nice to meet you',
    confidence: 0.89,
    timestamp: Date.now() - 1000 * 60 * 60 * 48, // 2 days ago
    isFavorite: false,
  },
];

const HistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState(MOCK_HISTORY);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    // Simulate fetching data
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  const toggleFavorite = (id: string) => {
    setHistory(prev =>
      prev.map(item =>
        item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
      )
    );
  };

  const deleteItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const filteredData = filter === 'all' 
    ? history 
    : history.filter(item => item.isFavorite);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 1000 * 60 * 60 * 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString();
  };

  const renderItem = ({ item, index }: { item: typeof MOCK_HISTORY[0]; index: number }) => (
    <Animated.View
      entering={FadeInDown.delay(index * 100).springify()}
      style={styles.itemContainer}
    >
      <GlassCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.timestamp}>{formatDate(item.timestamp)}</Text>
          <View style={styles.actions}>
            <TouchableOpacity 
              onPress={() => toggleFavorite(item.id)}
              style={styles.actionButton}
            >
              <StarIcon size={20} filled={item.isFavorite} color={item.isFavorite ? Colors.accent.gold : Colors.neutral.gray400} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => deleteItem(item.id)}
              style={styles.actionButton}
            >
              <CloseIcon size={20} color={Colors.neutral.gray400} />
            </TouchableOpacity>
          </View>
        </View>
        
        <Text style={styles.translationText}>{item.translatedText}</Text>
        <Text style={styles.gestureText}>Gesture: {item.gestureText}</Text>
        
        <View style={styles.confidenceContainer}>
          <View style={[styles.confidenceDot, { 
            backgroundColor: item.confidence > 0.9 ? Colors.success : 
                           item.confidence > 0.7 ? Colors.warning : Colors.error 
          }]} />
          <Text style={styles.confidenceText}>{Math.round(item.confidence * 100)}% Confidence</Text>
        </View>
      </GlassCard>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={Gradients.darkBackground}
        style={StyleSheet.absoluteFill}
      />
      
      <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <Text style={styles.title}>History</Text>
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'favorites' && styles.filterButtonActive]}
            onPress={() => setFilter('favorites')}
          >
            <Text style={[styles.filterText, filter === 'favorites' && styles.filterTextActive]}>Favorites</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredData}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary[400]} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No history found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography.fontSize['3xl'],
    fontWeight: '700',
    color: Colors.neutral.white,
    marginBottom: Spacing.md,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  filterButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  filterButtonActive: {
    backgroundColor: Colors.primary[500],
    borderColor: Colors.primary[500],
  },
  filterText: {
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral.gray300,
    fontWeight: '600',
  },
  filterTextActive: {
    color: Colors.neutral.white,
  },
  listContent: {
    padding: Spacing.md,
  },
  itemContainer: {
    marginBottom: Spacing.md,
  },
  card: {
    padding: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  timestamp: {
    fontSize: Typography.fontSize.xs,
    color: Colors.neutral.gray400,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionButton: {
    padding: Spacing.xs,
  },
  translationText: {
    fontSize: Typography.fontSize.xl,
    fontWeight: '600',
    color: Colors.neutral.white,
    marginBottom: Spacing.xs,
  },
  gestureText: {
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral.gray300,
    marginBottom: Spacing.sm,
  },
  confidenceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  confidenceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  confidenceText: {
    fontSize: Typography.fontSize.xs,
    color: Colors.neutral.gray400,
  },
  emptyContainer: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: Typography.fontSize.base,
    color: Colors.neutral.gray500,
  },
});

export default HistoryScreen;
