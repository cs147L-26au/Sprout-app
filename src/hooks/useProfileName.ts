import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@sprout/profile_name';

export function useProfileName(fallback: string) {
  const [name, setNameState] = useState(fallback);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(stored => {
      if (stored) setNameState(stored);
    }).catch(() => {});
  }, []);

  const setName = useCallback(async (next: string) => {
    const trimmed = next.trim();
    if (!trimmed) return;
    setNameState(trimmed);
    await AsyncStorage.setItem(KEY, trimmed);
  }, []);

  return { name, setName };
}
