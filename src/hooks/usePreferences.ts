import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BADGE_KEY = '@sprout/activity_badge';

export function useActivityBadge() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(BADGE_KEY).then(val => {
      if (val === 'false') setEnabled(false);
    }).catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setEnabled(prev => {
      const next = !prev;
      void AsyncStorage.setItem(BADGE_KEY, String(next));
      return next;
    });
  }, []);

  return { enabled, toggle };
}
