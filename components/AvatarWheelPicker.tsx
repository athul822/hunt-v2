import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  FlatList,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface AvatarWheelPickerProps {
  avatars: string[];
  selectedAvatar: string;
  onSelectAvatar: (avatar: string) => void;
  isDark: boolean;
}

const ITEM_WIDTH = 80;
const INDICATOR_SIZE = 80;
const CONTAINER_HEIGHT = 106;

export function AvatarWheelPicker({
  avatars,
  selectedAvatar,
  onSelectAvatar,
  isDark,
}: AvatarWheelPickerProps) {
  const windowWidth = Dimensions.get('window').width;
  // Fallback initial container width accounting for screen and card padding
  const [containerWidth, setContainerWidth] = useState(windowWidth - 88);

  const selectedIndex = avatars.indexOf(selectedAvatar);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0;

  // React 19 lazy initializer for Animated.Value
  const [scrollX] = useState(() => new Animated.Value(activeIndex * ITEM_WIDTH));
  const flatListRef = useRef<FlatList<string>>(null);

  const spacerWidth = Math.max(0, (containerWidth - ITEM_WIDTH) / 2);

  const onLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    if (width > 0 && Math.abs(width - containerWidth) > 1) {
      setContainerWidth(width);
    }
  };

  // Center on current avatar on mount
  useEffect(() => {
    const targetIdx = avatars.indexOf(selectedAvatar);
    const safeIdx = targetIdx >= 0 ? targetIdx : 0;
    scrollX.setValue(safeIdx * ITEM_WIDTH);

    const timer = setTimeout(() => {
      flatListRef.current?.scrollToOffset({
        offset: safeIdx * ITEM_WIDTH,
        animated: false,
      });
    }, 50);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScrollUpdate = useCallback(
    (offsetX: number) => {
      const index = Math.round(offsetX / ITEM_WIDTH);
      const clampedIndex = Math.max(0, Math.min(avatars.length - 1, index));
      if (avatars[clampedIndex] && avatars[clampedIndex] !== selectedAvatar) {
        onSelectAvatar(avatars[clampedIndex]);
      }
    },
    [avatars, onSelectAvatar, selectedAvatar]
  );

  const onScrollEvent = useMemo(
    () =>
      Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        {
          useNativeDriver: true,
          listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
            handleScrollUpdate(event.nativeEvent.contentOffset.x);
          },
        }
      ),
    [scrollX, handleScrollUpdate]
  );

  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    handleScrollUpdate(event.nativeEvent.contentOffset.x);
  };

  const onScrollEndDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    handleScrollUpdate(event.nativeEvent.contentOffset.x);
  };

  const scrollToItem = (index: number) => {
    const clamped = Math.max(0, Math.min(avatars.length - 1, index));
    onSelectAvatar(avatars[clamped]);
    flatListRef.current?.scrollToOffset({
      offset: clamped * ITEM_WIDTH,
      animated: true,
    });
  };

  const handleStepLeft = () => {
    if (activeIndex > 0) {
      scrollToItem(activeIndex - 1);
    }
  };

  const handleStepRight = () => {
    if (activeIndex < avatars.length - 1) {
      scrollToItem(activeIndex + 1);
    }
  };

  const renderItem = ({ item, index }: { item: string; index: number }) => {
    const inputRange = [
      (index - 2) * ITEM_WIDTH,
      (index - 1) * ITEM_WIDTH,
      index * ITEM_WIDTH,
      (index + 1) * ITEM_WIDTH,
      (index + 2) * ITEM_WIDTH,
    ];

    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.65, 0.82, 1.15, 0.82, 0.65],
      extrapolate: 'clamp',
    });

    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0.25, 0.55, 1, 0.55, 0.25],
      extrapolate: 'clamp',
    });

    const unselectedBgOpacity = scrollX.interpolate({
      inputRange: [
        (index - 1) * ITEM_WIDTH,
        (index - 0.5) * ITEM_WIDTH,
        index * ITEM_WIDTH,
        (index + 0.5) * ITEM_WIDTH,
        (index + 1) * ITEM_WIDTH,
      ],
      outputRange: [1, 0.4, 0, 0.4, 1],
      extrapolate: 'clamp',
    });

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => scrollToItem(index)}
        style={styles.itemWrapper}
      >
        <Animated.View
          style={[
            styles.itemInner,
            {
              transform: [{ scale }],
              opacity,
            },
          ]}
        >
          {/* Unselected subtle circle background that fades out when centered */}
          <Animated.View
            style={[
              styles.unselectedPill,
              isDark ? styles.pillDark : styles.pillLight,
              { opacity: unselectedBgOpacity },
            ]}
          />
          <Text style={styles.itemEmoji}>{item}</Text>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.wrapper} onLayout={onLayout}>
      {/* Center Fixed Selection Indicator Background Glow */}
      <View
        pointerEvents="none"
        style={[
          styles.centerIndicatorGlow,
          {
            left: (containerWidth - INDICATOR_SIZE) / 2,
          },
        ]}
      />

      {/* Animated.FlatList for native onScroll driver */}
      <Animated.FlatList
        ref={flatListRef as any}
        data={avatars}
        keyExtractor={(item) => item}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={ITEM_WIDTH}
        snapToAlignment="start"
        decelerationRate="fast"
        bounces={true}
        nestedScrollEnabled={true}
        directionalLockEnabled={true}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.listContent,
          { paddingHorizontal: spacerWidth },
        ]}
        getItemLayout={(_, index) => ({
          length: ITEM_WIDTH,
          offset: ITEM_WIDTH * index,
          index,
        })}
        onScroll={onScrollEvent}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onMomentumScrollEnd}
        onScrollEndDrag={onScrollEndDrag}
      />

      {/* Center Fixed Selection Indicator Border Frame (fixed in the middle) */}
      <View
        pointerEvents="none"
        style={[
          styles.centerIndicatorFrame,
          {
            left: (containerWidth - INDICATOR_SIZE) / 2,
          },
        ]}
      >
        <View style={styles.centerIndicatorInnerRing} />
        {/* Subtle accent indicator tick at top */}
        <View style={styles.topTick} />
      </View>

      {/* Left Step Arrow Button */}
      {activeIndex > 0 && (
        <TouchableOpacity
          style={[
            styles.chevronButton,
            styles.chevronLeft,
            isDark ? styles.chevronDark : styles.chevronLight,
          ]}
          onPress={handleStepLeft}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
        >
          <Ionicons
            name="chevron-back"
            size={18}
            color={isDark ? '#AAAAAA' : '#555555'}
          />
        </TouchableOpacity>
      )}

      {/* Right Step Arrow Button */}
      {activeIndex < avatars.length - 1 && (
        <TouchableOpacity
          style={[
            styles.chevronButton,
            styles.chevronRight,
            isDark ? styles.chevronDark : styles.chevronLight,
          ]}
          onPress={handleStepRight}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
        >
          <Ionicons
            name="chevron-forward"
            size={18}
            color={isDark ? '#AAAAAA' : '#555555'}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: CONTAINER_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginVertical: 6,
  },
  listContent: {
    alignItems: 'center',
  },
  centerIndicatorGlow: {
    position: 'absolute',
    top: (CONTAINER_HEIGHT - INDICATOR_SIZE) / 2,
    width: INDICATOR_SIZE,
    height: INDICATOR_SIZE,
    borderRadius: INDICATOR_SIZE / 2,
    backgroundColor: 'rgba(255, 107, 53, 0.15)',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 6,
    zIndex: 0,
  },
  centerIndicatorFrame: {
    position: 'absolute',
    top: (CONTAINER_HEIGHT - INDICATOR_SIZE) / 2,
    width: INDICATOR_SIZE,
    height: INDICATOR_SIZE,
    borderRadius: INDICATOR_SIZE / 2,
    borderWidth: 3.5,
    borderColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  centerIndicatorInnerRing: {
    width: INDICATOR_SIZE - 12,
    height: INDICATOR_SIZE - 12,
    borderRadius: (INDICATOR_SIZE - 12) / 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 53, 0.25)',
  },
  topTick: {
    position: 'absolute',
    top: -5,
    width: 10,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FF6B35',
  },
  itemWrapper: {
    width: ITEM_WIDTH,
    height: CONTAINER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInner: {
    width: ITEM_WIDTH,
    height: ITEM_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemEmoji: {
    fontSize: 42,
  },
  unselectedPill: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
  },
  pillDark: {
    borderColor: '#2A2A2A',
    backgroundColor: '#1E1E1E',
  },
  pillLight: {
    borderColor: '#E5E5E5',
    backgroundColor: '#F5F5F3',
  },
  chevronButton: {
    position: 'absolute',
    top: (CONTAINER_HEIGHT - 32) / 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  chevronLeft: {
    left: 2,
  },
  chevronRight: {
    right: 2,
  },
  chevronDark: {
    backgroundColor: 'rgba(26, 26, 26, 0.88)',
    borderWidth: 1,
    borderColor: '#333333',
  },
  chevronLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
});
