import AsyncStorage from '@react-native-async-storage/async-storage';

const TOUR_KEY = 'sprout:tour:v1:complete';

export async function hasCompletedTour(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(TOUR_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markTourComplete(): Promise<void> {
  try {
    await AsyncStorage.setItem(TOUR_KEY, '1');
  } catch {}
}

export async function resetTour(): Promise<void> {
  try {
    await AsyncStorage.removeItem(TOUR_KEY);
  } catch {}
}
