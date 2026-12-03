import { AppText } from "../components/AppText";
import { colors, typography, radius } from "../theme";
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Svg, Path } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import { useTourContext } from './TourContext';
import { plantSvg } from '../data/plantSvg';

// ---------------------------------------------------------------------------
// Spotlight path helpers
// ---------------------------------------------------------------------------

function fullDimPath(w: number, h: number): string {
  return `M 0 0 H ${w} V ${h} H 0 Z`;
}

/**
 * Screen-sized rectangle with an evenodd rounded-rect hole cut out at the
 * target element position (padded by `pad`, corner radius `r`).
 */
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
  dot: { width: 7, height: 7, borderRadius: radius.full, backgroundColor: colors.border },
  active: { width: 14, borderRadius: radius.full, backgroundColor: colors.text.accent },
});

// ---------------------------------------------------------------------------
// Main overlay
// ---------------------------------------------------------------------------

export function TourOverlay() {
  const { isActive, stepIndex, steps, layouts, waitingForTarget, next, back, skip } =
    useTourContext();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();

  // ---- animation values (all stable refs — never recreated during render) ----
  const dimAnim = useRef(new Animated.Value(0)).current;   // whole overlay opacity
  const cardAnim = useRef(new Animated.Value(0)).current;  // card opacity
  const cardSlide = useRef(new Animated.Value(16)).current; // card translateY
  const spotAnim = useRef(new Animated.Value(0)).current;  // spotlight layer opacity
  const plantScale = useRef(new Animated.Value(0.7)).current;
  const plantOpacity = useRef(new Animated.Value(0)).current;

  const prevStageRef = useRef<string | null>(null);
  const prevStepRef = useRef(-1);

  // `visible` lets us fade out the overlay before fully unmounting it.
  const [visible, setVisible] = useState(false);

  // ---- Tour show / hide ----
  useEffect(() => {
    if (isActive) {
      setVisible(true);
      prevStepRef.current = -1;
      prevStageRef.current = null;
      dimAnim.setValue(0);
      Animated.timing(dimAnim, { toValue: 1, duration: 280, useNativeDriver: true }).start();
    } else if (visible) {
      Animated.timing(dimAnim, { toValue: 0, duration: 260, useNativeDriver: true }).start(() =>
        setVisible(false),
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  // ---- Step transitions ----
  useEffect(() => {
    if (!isActive || prevStepRef.current === stepIndex) return;
    prevStepRef.current = stepIndex;

    // Reset spotlight immediately (new step = need a fresh measurement).
    spotAnim.setValue(0);

    // Cross-fade card: fade out → slide reset → fade in.
    Animated.timing(cardAnim, { toValue: 0, duration: 100, useNativeDriver: true }).start(() => {
      cardSlide.setValue(10);
      Animated.parallel([
        Animated.timing(cardAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(cardSlide, { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }),
      ]).start();
    });

    // Animate the plant when its stage changes.
    const newStage = steps[stepIndex]?.plantStage ?? 'seed';
    if (prevStageRef.current === null) {
      // First step — intro animation.
      plantScale.setValue(0.7);
      plantOpacity.setValue(0);
      cardAnim.setValue(0);
      cardSlide.setValue(16);
      Animated.parallel([
        Animated.spring(plantScale, { toValue: 1, tension: 80, friction: 10, useNativeDriver: true }),
        Animated.timing(plantOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(cardAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.spring(cardSlide, { toValue: 0, useNativeDriver: true }),
      ]).start();
    } else if (prevStageRef.current !== newStage) {
      // Plant grew to the next stage — spring it in.
      plantScale.setValue(0.6);
      plantOpacity.setValue(0);
      Animated.parallel([
        Animated.spring(plantScale, { toValue: 1, tension: 100, friction: 10, useNativeDriver: true }),
        Animated.timing(plantOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    }
    prevStageRef.current = newStage;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, isActive]);

  // ---- Spotlight reveal once layout is known ----
  const currentStep = steps[stepIndex];
  const currentLayout = currentStep ? layouts[currentStep.targetId] : undefined;

  useEffect(() => {
    if (!isActive) return;
    if (currentLayout) {
      Animated.timing(spotAnim, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    } else {
      spotAnim.setValue(0);
    }
  // Track individual layout fields so we re-animate after a scroll-then-remeasure,
  // and also reset cleanly on each step change (stepIndex in deps).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isActive,
    stepIndex,
    currentLayout?.x,
    currentLayout?.y,
    currentLayout?.width,
    currentLayout?.height,
  ]);

  if (!visible) return null;

  // ---- Build SVG path ----
  const dimPath = currentLayout
    ? spotlightPath(
        W, H,
        currentLayout.x, currentLayout.y,
        currentLayout.width, currentLayout.height,
        10, 14,
      )
    : fullDimPath(W, H);

  // ---- Card position: opposite vertical half from the highlight ----
  const highlightMidY = currentLayout
    ? currentLayout.y + currentLayout.height / 2
    : H * 0.5;
  const cardAtBottom = highlightMidY < H * 0.52;

  const cardPositionStyle = cardAtBottom
    ? { bottom: insets.bottom + 24 }
    : { top: insets.top + 16 };

  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === steps.length - 1;
  const plantStage = currentStep?.plantStage ?? 'seed';

  return (
    // pointerEvents="box-none": root View passes all touches to its children.
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">

      {/* ── Dim layers (visual only, touch-transparent) ── */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: dimAnim }]}
        pointerEvents="none"
      >
        {/*
          Layer 1 — faint base dim, always present so there's context during navigation
          (while waitingForTarget, before the spotlight appears).
        */}
        <View style={[StyleSheet.absoluteFill, styles.baseDim]} />

        {/*
          Layer 2 — spotlight SVG: evenodd cut-out that deepens the dim outside the
          highlight and leaves the highlighted element gently visible through layer 1.
          Fades in via spotAnim once the layout is measured.
        */}
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: spotAnim }]}
          pointerEvents="none"
        >
          <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
            <Path d={dimPath} fill={colors.overlay.tourSpotlight} fillRule="evenodd" />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* ── Touch absorber — blocks everything except the floating card ── */}
      <Pressable style={StyleSheet.absoluteFill} onPress={() => {}} />

      {/* ── Floating card ── */}
      <Animated.View
        style={[
          styles.card,
          { left: 20, right: 20, ...cardPositionStyle },
          { opacity: cardAnim, transform: [{ translateY: cardSlide }] },
        ]}
      >
        {/* Top row: animated plant + progress dots + title */}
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
            <Dots total={steps.length} current={stepIndex} />
            <AppText style={styles.title} numberOfLines={2}>
              {currentStep?.title ?? ''}
            </AppText>
          </View>
        </View>

        {/* Body */}
        <AppText style={styles.body}>{currentStep?.body ?? ''}</AppText>

        {/* Button row */}
        <View style={styles.btnRow}>
          <Pressable
            onPress={skip}
            hitSlop={8}
            style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Skip tour"
          >
            <AppText style={styles.skipLabel}>Skip</AppText>
          </Pressable>

          <View style={styles.navBtns}>
            {!isFirstStep && (
              <Pressable
                onPress={back}
                hitSlop={8}
                style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Previous step"
              >
                <AppText style={styles.backLabel}>‹ Back</AppText>
              </Pressable>
            )}

            <Pressable
              onPress={next}
              style={({ pressed }) => [styles.nextBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={isLastStep ? 'Get started' : 'Next step'}
            >
              <AppText style={styles.nextLabel}>
                {isLastStep ? 'Get started' : 'Next ›'}
              </AppText>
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
  // Faint always-on dim — provides context even before the spotlight fades in.
  baseDim: {
    backgroundColor: colors.overlay.tourBase,
  },

  // Card
  card: {
    position: 'absolute',
    backgroundColor: colors.bg.card,
    borderRadius: radius.inner,
    padding: 16,
    gap: 12,
    shadowColor: colors.shadow.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 12,
  },

  // Top row
  topRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  artBlock: {
    width: 52,
    height: 62,
    borderRadius: radius.card,
    backgroundColor: colors.state.positiveBg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleCol: {
    flex: 1, minWidth: 0,
    gap: 6,
    paddingTop: 2,
  },
  title: {
    ...typography.titleSmall,
    color: colors.text.primary,
  },

  // Body
  body: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: typography.heading.lineHeight,
  },

  // Buttons
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  skipBtn: {
    flex: 1, minWidth: 0,
    paddingVertical: 10,
    paddingRight: 8,
  },
  skipLabel: {
    ...typography.small,
    color: colors.text.tertiary,
  },
  navBtns: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  backBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.inner,
    backgroundColor: colors.bg.inset,
  },
  backLabel: {
    ...typography.smallStrong,
    color: colors.text.secondary,
  },
  nextBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.inner,
    backgroundColor: colors.brand.forest,
  },
  nextLabel: {
    ...typography.smallStrong,
    color: colors.text.onBrand,
  },
  pressed: { opacity: 0.65 },
});
