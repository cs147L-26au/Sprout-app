import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Svg, Path } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import { useTourContext } from './TourContext';
import { plantSvg } from '../data/plantSvg';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

// ---------------------------------------------------------------------------
// Spotlight path helpers
// ---------------------------------------------------------------------------

function fullDimPath(w: number, h: number): string {
  return `M 0 0 H ${w} V ${h} H 0 Z`;
}

function spotlightPath(
  sw: number, sh: number,
  x: number, y: number, w: number, h: number,
  pad: number, r: number,
): string {
  const lx = Math.max(0, x - pad);
  const ly = Math.max(0, y - pad);
  const lw = Math.min(w + pad * 2, sw - lx);
  const lh = Math.min(h + pad * 2, sh - ly);
  const cr = Math.min(r, lw / 2, lh / 2);
  const rx = lx + lw;
  const by = ly + lh;
  return [
    `M 0 0 H ${sw} V ${sh} H 0 Z`,
    `M ${lx + cr} ${ly}`,
    `H ${rx - cr} Q ${rx} ${ly} ${rx} ${ly + cr}`,
    `V ${by - cr} Q ${rx} ${by} ${rx - cr} ${by}`,
    `H ${lx + cr} Q ${lx} ${by} ${lx} ${by - cr}`,
    `V ${ly + cr} Q ${lx} ${ly} ${lx + cr} ${ly} Z`,
  ].join(' ');
}

// ---------------------------------------------------------------------------
// Progress dots
// ---------------------------------------------------------------------------

function Dots({ total, current }: { total: number; current: number }) {
  return (
    <View style={dotStyles.row}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[dotStyles.dot, i === current && dotStyles.active]} />
      ))}
    </View>
  );
}

const dotStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  dot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.border },
  active: { width: 14, borderRadius: 3.5, backgroundColor: colors.text.accent },
});

// ---------------------------------------------------------------------------
// Main overlay
// ---------------------------------------------------------------------------

export function TourOverlay() {
  const { isActive, stepIndex, steps, layouts, next, back, skip } = useTourContext();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();

  // Animation values
  const dimAnim  = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;
  const spotAnim = useRef(new Animated.Value(0)).current;
  const plantScale   = useRef(new Animated.Value(0.8)).current;
  const plantOpacity = useRef(new Animated.Value(0)).current;

  // displayedIdx is what actually drives the card's rendered content.
  // It lags behind stepIndex: we fade everything out, THEN update it, THEN fade in.
  // This prevents visible content from changing while the card is still on screen.
  const [displayedIdx, setDisplayedIdx] = useState(0);
  const displayedIdxRef = useRef(0); // readable inside async callbacks

  const prevStageRef = useRef<string | null>(null);
  const [visible, setVisible] = useState(false);

  // ---- Tour show / hide ------------------------------------------------
  useEffect(() => {
    if (isActive) {
      setVisible(true);
      displayedIdxRef.current = 0;
      setDisplayedIdx(0);
      prevStageRef.current = null;
      dimAnim.setValue(0);
      cardAnim.setValue(0);
      spotAnim.setValue(0);
      plantScale.setValue(0.75);
      plantOpacity.setValue(0);

      // Intro: dim in, then card + plant in
      Animated.timing(dimAnim, { toValue: 1, duration: 260, useNativeDriver: true }).start(() => {
        const stage = steps[0]?.plantStage ?? 'seed';
        prevStageRef.current = stage;
        Animated.parallel([
          Animated.timing(cardAnim, { toValue: 1, duration: 240, useNativeDriver: true }),
          Animated.timing(plantOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
          Animated.timing(plantScale, {
            toValue: 1, duration: 300,
            easing: Easing.out(Easing.back(1.1)),
            useNativeDriver: true,
          }),
        ]).start();
      });
    } else if (visible) {
      Animated.timing(dimAnim, { toValue: 0, duration: 240, useNativeDriver: true }).start(() =>
        setVisible(false),
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  // ---- Step transitions -----------------------------------------------
  // Core insight: fade out card + spotlight FIRST, then swap all visual state
  // (content, card position, spotlight path) while everything is invisible,
  // then fade back in. This prevents any visible snapping or content jumping.
  useEffect(() => {
    if (!isActive || stepIndex === displayedIdxRef.current) return;

    const newStage = steps[stepIndex]?.plantStage ?? 'seed';
    const stageChanged = prevStageRef.current !== null && prevStageRef.current !== newStage;

    // Phase 1: fade out card + spotlight
    Animated.parallel([
      Animated.timing(cardAnim, { toValue: 0, duration: 110, useNativeDriver: true }),
      Animated.timing(spotAnim, { toValue: 0, duration: 80,  useNativeDriver: true }),
    ]).start(() => {
      // Phase 2: swap content while invisible
      displayedIdxRef.current = stepIndex;
      setDisplayedIdx(stepIndex);
      prevStageRef.current = newStage;

      if (stageChanged) {
        plantScale.setValue(0.7);
        plantOpacity.setValue(0);
      }

      // Phase 3: fade card back in
      Animated.timing(cardAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();

      // Plant pops in if stage changed
      if (stageChanged) {
        Animated.parallel([
          Animated.timing(plantOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
          Animated.timing(plantScale, {
            toValue: 1, duration: 260,
            easing: Easing.out(Easing.back(1.1)),
            useNativeDriver: true,
          }),
        ]).start();
      }
      // Spotlight fades in once the new target's layout is registered (see effect below)
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, isActive]);

  // ---- Spotlight reveal -----------------------------------------------
  // Keyed to displayedIdx so it only fires after the content has swapped.
  const displayedStep   = steps[displayedIdx];
  const displayedLayout = displayedStep ? layouts[displayedStep.targetId] : undefined;

  useEffect(() => {
    if (!isActive) return;
    if (displayedLayout) {
      Animated.timing(spotAnim, { toValue: 1, duration: 240, useNativeDriver: true }).start();
    } else {
      // No layout yet — waiting for the new screen to register its target.
      // spotAnim is already 0 from the phase-1 fade-out above.
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isActive,
    displayedIdx,
    displayedLayout?.x,
    displayedLayout?.y,
    displayedLayout?.width,
    displayedLayout?.height,
  ]);

  if (!visible) return null;

  // Build SVG path from DISPLAYED layout (stable during transition)
  const dimPath = displayedLayout
    ? spotlightPath(W, H,
        displayedLayout.x, displayedLayout.y,
        displayedLayout.width, displayedLayout.height,
        10, 14)
    : fullDimPath(W, H);

  // Card position from DISPLAYED layout (stable during transition)
  const highlightMidY = displayedLayout
    ? displayedLayout.y + displayedLayout.height / 2
    : H * 0.5;
  const cardAtBottom = highlightMidY < H * 0.52;
  const cardPositionStyle = cardAtBottom
    ? { bottom: insets.bottom + 24 }
    : { top: insets.top + 16 };

  const isFirstStep = displayedIdx === 0;
  const isLastStep  = displayedIdx === steps.length - 1;
  const plantStage  = displayedStep?.plantStage ?? 'seed';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">

      {/* Dim layers */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: dimAnim }]}
        pointerEvents="none"
      >
        <View style={[StyleSheet.absoluteFill, styles.baseDim]} />
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: spotAnim }]}
          pointerEvents="none"
        >
          <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
            <Path d={dimPath} fill="rgba(10, 18, 10, 0.50)" fillRule="evenodd" />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* Touch absorber */}
      <Pressable style={StyleSheet.absoluteFill} onPress={() => {}} />

      {/* Floating card */}
      <Animated.View
        style={[
          styles.card,
          { left: 20, right: 20, ...cardPositionStyle },
          { opacity: cardAnim },
        ]}
      >
        <View style={styles.topRow}>
          <Animated.View
            style={[
              styles.artBlock,
              { transform: [{ scale: plantScale }], opacity: plantOpacity },
            ]}
          >
            <SvgXml xml={plantSvg[plantStage]} width={36} height={44} />
          </Animated.View>

          <View style={styles.titleCol}>
            <Dots total={steps.length} current={displayedIdx} />
            <Text style={styles.title} numberOfLines={2}>
              {displayedStep?.title ?? ''}
            </Text>
          </View>
        </View>

        <Text style={styles.body}>{displayedStep?.body ?? ''}</Text>

        <View style={styles.btnRow}>
          {/* Skip always on the left — disappears on the last step */}
          {!isLastStep ? (
            <Pressable
              onPress={skip}
              hitSlop={8}
              style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Skip tour"
            >
              <Text style={styles.skipLabel}>Skip</Text>
            </Pressable>
          ) : (
            <View />
          )}

          <View style={styles.navBtns}>
            {!isFirstStep && (
              <Pressable
                onPress={back}
                hitSlop={8}
                style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Previous step"
              >
                <Text style={styles.backLabel}>‹ Back</Text>
              </Pressable>
            )}
            <Pressable
              onPress={next}
              style={({ pressed }) => [styles.nextBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={isLastStep ? 'Get started' : 'Next step'}
            >
              <Text style={styles.nextLabel}>
                {isLastStep ? 'Get started' : 'Next →'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  baseDim: { backgroundColor: 'rgba(10, 18, 10, 0.18)' },

  card: {
    position: 'absolute',
    backgroundColor: colors.bg.card,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 12,
  },

  topRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  artBlock: {
    width: 52, height: 62, borderRadius: 12,
    backgroundColor: colors.state.positiveBg,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  titleCol: { flex: 1, gap: 6, paddingTop: 2 },
  title: { ...typography.titleSmall, color: colors.text.primary },

  body: { ...typography.body, color: colors.text.secondary, lineHeight: 22 },

  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  skipBtn: { paddingVertical: 10, paddingHorizontal: 4 },
  skipLabel: { ...typography.small, color: colors.text.tertiary },
  navBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: {
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 10, backgroundColor: colors.bg.inset,
  },
  backLabel: { ...typography.smallStrong, color: colors.text.secondary },
  nextBtn: {
    paddingHorizontal: 20, paddingVertical: 11,
    borderRadius: 10, backgroundColor: colors.brand.forest,
  },
  nextLabel: { ...typography.bodyStrong, color: colors.text.onBrand },
  pressed: { opacity: 0.65 },
});
