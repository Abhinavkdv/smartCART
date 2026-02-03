import React from 'react';
import { View, Text, ScrollView, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Header, SearchBar, PromptChips, FeatureGrid } from '../components';
import { promptChips } from '../data/mockData';
import { RootStackParamList, PromptChip } from '../types';

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

interface HomeScreenProps {
  navigation: HomeScreenNavigationProp;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const handleSearch = (query: string) => {
    navigation.navigate('Results', { query });
  };

  const handleChipPress = (chip: PromptChip) => {
    navigation.navigate('Results', { query: chip.query });
  };

  return (
    <LinearGradient
      colors={['#1a1a2e', '#16213e', '#0f0f1a']}
      className="flex-1"
    >
      <StatusBar barStyle="light-content" />
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <Header showLogo centered />

        <SearchBar onSearch={handleSearch} placeholder="Search for products, categories..." />

        {/* Hero Section */}
        <Animated.View
          entering={FadeIn.delay(200).springify()}
          className="px-5 mt-6 mb-8"
        >
          <Text className="text-white text-4xl font-light text-center mb-2">
            Find the
          </Text>
          <Text className="text-white text-5xl font-bold text-center mb-4">
            Best <Text className="text-accent-primary">Deals</Text>
          </Text>
          <Text className="text-white/60 text-center text-base leading-6 px-4">
            Compare prices across multiple stores and read AI-powered reviews to make smarter shopping decisions
          </Text>
        </Animated.View>

        {/* Prompt Chips */}
        <Animated.View entering={FadeInDown.delay(400).springify()}>
          <PromptChips chips={promptChips} onChipPress={handleChipPress} />
        </Animated.View>

        {/* Feature Grid */}
        <Animated.View entering={FadeInDown.delay(600).springify()}>
          <FeatureGrid />
        </Animated.View>

        {/* Footer */}
        <Animated.View
          entering={FadeIn.delay(800).springify()}
          className="mt-8 items-center"
        >
          <View className="flex-row items-center bg-white/5 px-4 py-2 rounded-full">
            <Text className="text-white/40 text-xs">Made with </Text>
            <Text className="text-accent-primary text-xs font-medium">smartCART</Text>
          </View>
        </Animated.View>
      </ScrollView>
    </LinearGradient>
  );
};

export default HomeScreen;
