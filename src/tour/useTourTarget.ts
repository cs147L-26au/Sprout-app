import React, { useCallback, useEffect, useRef } from 'react';
import { Dimensions, type LayoutChangeEvent, View, ScrollView } from 'react-native';
import { useTourContext } from './TourContext';

// In RN 0.88, components are typed as function components. React.ElementRef<C> extracts
// the actual native element instance type (which has measureInWindow, scrollTo, etc.)
type ViewRef = React.ElementRef<typeof View>;
type ScrollViewRef = React.ElementRef<typeof ScrollView>;

/**
 * Register a View as a named tour target.
 *
 * Usage:
 *   const { ref, onLayout } = useTourTarget('my-step');
 *   <View ref={ref} onLayout={onLayout}>…</View>
 *
 * Pass scrollViewRef when the element may be below the visible fold; the hook
 * will scroll it into view before measuring.
 */
export function useTourTarget(
  id: string,
  scrollViewRef?: React.RefObject<ScrollViewRef | null>,
) {
  const { isActive, waitingForTarget, registerTarget, unregisterTarget } = useTourContext();
  const viewRef = useRef<ViewRef | null>(null);

  const measure = useCallback(() => {
    viewRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        registerTarget(id, { x, y, width, height });
      }
    });
  }, [id, registerTarget]);

  // Layout y is relative to the immediate parent, which may be nested in a card.
  const onLayout = useCallback(
    (_e: LayoutChangeEvent) => {
      requestAnimationFrame(measure);
    },
    [measure],
  );

  // When this target becomes the active waiting target:
  //   1. If it's off-screen, scroll it into view first, then re-measure.
  //   2. Otherwise measure immediately so the spotlight appears right away.
  useEffect(() => {
    if (!isActive || waitingForTarget !== id) return;

    const { height: screenH } = Dimensions.get('window');

    viewRef.current?.measureInWindow((x, y, width, height) => {
      const isAbove = y < 60;
      const isBelow = y + height > screenH * 0.82;

      if ((isAbove || isBelow) && scrollViewRef?.current) {
        const scroll = scrollViewRef.current;
        const content = scroll.getInnerViewRef();
        content?.measureInWindow((_contentX: number, contentY: number) => {
          const scrollY = Math.max(0, y - contentY - 120);
          scroll.scrollTo({ y: scrollY, animated: true });
          // Re-measure after the scroll animation settles.
          setTimeout(measure, 380);
        });
      } else {
        measure();
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, waitingForTarget, id]);

  // Clean up when the component unmounts.
  useEffect(() => () => unregisterTarget(id), [id, unregisterTarget]);

  return { ref: viewRef, onLayout };
}
