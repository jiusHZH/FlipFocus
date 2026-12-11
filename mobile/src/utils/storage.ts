import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const memoryFallback = new Map<string, string>();

export const storage = {
  async get(key: string): Promise<string | null> {
    try {
      if (Platform.OS !== 'web') {
        return await SecureStore.getItemAsync(key);
      }
      return window.localStorage.getItem(key) ?? memoryFallback.get(key) ?? null;
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },

  async set(key: string, value: string): Promise<void> {
    memoryFallback.set(key, value);
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(key, value);
      } else {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // The in-memory fallback keeps the current preview session usable.
    }
  },

  async remove(key: string): Promise<void> {
    memoryFallback.delete(key);
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.deleteItemAsync(key);
      } else {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Nothing else is required when persistent browser storage is unavailable.
    }
  },
};
