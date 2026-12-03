import AsyncStorage from '@react-native-async-storage/async-storage';

// The old device-wide marker must not skip onboarding for a different account.
const tourKey = (userId: string) => `sprout:tour:v1:${userId}:complete`;

export async function hasCompletedTour(userId: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(tourKey(userId))) === '1';
  } catch {
    return false;
  }
}

export async function markTourComplete(userId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(tourKey(userId), '1');
  } catch {}
}

export async function resetTour(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(tourKey(userId));
  } catch {}
}
