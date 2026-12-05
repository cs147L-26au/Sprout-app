import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { router, usePathname } from 'expo-router';
import { buildTourSteps, type TourStep } from './tourSteps';
import { markTourComplete } from './tourStorage';

export type LayoutRect = { x: number; y: number; width: number; height: number };

type TourState = {
  isActive: boolean;
  stepIndex: number;
  steps: TourStep[];
  layouts: Record<string, LayoutRect>;
  waitingForTarget: string | null;
};

export type TourContextValue = TourState & {
  startTour: (gardenId: string) => void;
  next: () => void;
  back: () => void;
  skip: () => void;
  registerTarget: (id: string, rect: LayoutRect) => void;
  unregisterTarget: (id: string) => void;
};

const INITIAL: TourState = {
  isActive: false,
  stepIndex: 0,
  steps: [],
  layouts: {},
  waitingForTarget: null,
};

export const TourCtx = createContext<TourContextValue | null>(null);

export function useTourContext(): TourContextValue {
  const ctx = useContext(TourCtx);
  if (!ctx) throw new Error('useTourContext used outside TourProvider');
  return ctx;
}

export function TourProvider({ children, userId }: { children: React.ReactNode; userId: string }) {
  const pathname = usePathname();
  const [pendingGardenId, setPendingGardenId] = useState<string | null>(null);
  const [state, setStateRaw] = useState<TourState>(INITIAL);
  // Keep a ref in sync so callbacks can read current state synchronously
  // without stale closures — navigation must happen before setState commits.
  const stateRef = useRef<TourState>(INITIAL);

  const set = useCallback((s: TourState) => {
    stateRef.current = s;
    setStateRaw(s);
  }, []);

  const startTour = useCallback((gardenId: string) => {
    // One navigation action owns the restart; don't race Settings' back action.
    set({ ...stateRef.current, isActive: false, waitingForTarget: null });
    setPendingGardenId(gardenId);
    router.navigate('/(tabs)/' as never);
  }, [set]);

  useEffect(() => {
    // Group segments are omitted from usePathname: Home resolves to '/'.
    // Wait until navigation reaches Home before displaying the first tour card.
    if (pendingGardenId === null || pathname !== '/') return;
    const steps = buildTourSteps(pendingGardenId);
    set({
      isActive: true,
      stepIndex: 0,
      steps,
      layouts: {},
      waitingForTarget: steps[0]?.targetId ?? null,
    });
    setPendingGardenId(null);
  }, [pathname, pendingGardenId, set]);

  const next = useCallback(() => {
    const s = stateRef.current;
    if (!s.isActive) return;
    const idx = s.stepIndex + 1;
    if (idx >= s.steps.length) {
      void markTourComplete(userId);
      set({ ...s, isActive: false, waitingForTarget: null });
      router.navigate('/(tabs)/' as never);
      return;
    }
    // Navigate before the state update so the new screen starts loading immediately.
    s.steps[idx].navigateTo?.();
    set({ ...s, stepIndex: idx, waitingForTarget: s.steps[idx].targetId });
  }, [set, userId]);

  const back = useCallback(() => {
    const s = stateRef.current;
    if (!s.isActive || s.stepIndex === 0) return;
    const idx = s.stepIndex - 1;
    // Let the current step handle its own exit navigation.
    s.steps[s.stepIndex]?.navigateFrom?.();
    set({ ...s, stepIndex: idx, waitingForTarget: s.steps[idx]?.targetId ?? null });
  }, [set]);

  const skip = useCallback(() => {
    void markTourComplete(userId);
    set({ ...stateRef.current, isActive: false, waitingForTarget: null });
  }, [set, userId]);

  const registerTarget = useCallback((id: string, rect: LayoutRect) => {
    const s = stateRef.current;
    set({
      ...s,
      layouts: { ...s.layouts, [id]: rect },
      // Unblock if this was the target we were waiting for.
      waitingForTarget: s.waitingForTarget === id ? null : s.waitingForTarget,
    });
  }, [set]);

  const unregisterTarget = useCallback((id: string) => {
    const s = stateRef.current;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [id]: _removed, ...rest } = s.layouts;
    set({ ...s, layouts: rest });
  }, [set]);

  return (
    <TourCtx.Provider
      value={{ ...state, startTour, next, back, skip, registerTarget, unregisterTarget }}
    >
      {children}
    </TourCtx.Provider>
  );
}
