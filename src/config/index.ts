import Constants from 'expo-constants';

// API Keys loaded from environment variables
const GROQ_API_KEY = Constants.expoConfig?.extra?.groqApiKey || process.env.GROQ_API_KEY || '';
const SERP_API_KEY = Constants.expoConfig?.extra?.serpApiKey || process.env.SERP_API_KEY || '';

interface AppConfig {
  groqApiKey: string;
  serpApiKey: string;
}

export const config: AppConfig = {
  groqApiKey: GROQ_API_KEY,
  serpApiKey: SERP_API_KEY,
};

export const isApiKeyConfigured = (): boolean => {
  const key = config.groqApiKey;
  return Boolean(key && key.length > 0 && key.startsWith('gsk_'));
};

export const isSerpApiConfigured = (): boolean => {
  return config.serpApiKey.length > 0 && !config.serpApiKey.includes('your_');
};
