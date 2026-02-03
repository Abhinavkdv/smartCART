import React from 'react';
import { View, Text } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface FeatureItem {
  id: string;
  name: string;
  icon: string;
  emoji: string;
}

const features: FeatureItem[] = [
  { id: '1', name: 'Price Comparison', icon: 'price', emoji: '💰' },
  { id: '2', name: 'Expert Reviews', icon: 'star', emoji: '⭐' },
  { id: '3', name: 'Multiple Stores', icon: 'stores', emoji: '🏪' },
  { id: '4', name: 'Smart Search', icon: 'search', emoji: '🔍' },
];

export const FeatureGrid: React.FC = () => {
  return (
    <View className="px-5 mt-4">
      <View className="flex-row flex-wrap justify-between">
        {features.map((feature, index) => (
          <Animated.View
            key={feature.id}
            entering={FadeInUp.delay(index * 100).springify()}
            className="w-[48%] bg-white/5 rounded-2xl p-4 mb-3 items-center border border-white/10"
          >
            <View className="w-12 h-12 bg-accent-primary/20 rounded-xl items-center justify-center mb-3">
              <Text className="text-2xl">{feature.emoji}</Text>
            </View>
            <Text className="text-white text-sm font-medium text-center">
              {feature.name}
            </Text>
          </Animated.View>
        ))}
      </View>
    </View>
  );
};

export default FeatureGrid;
