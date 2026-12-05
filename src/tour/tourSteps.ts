import { router } from 'expo-router';
import { plantSvg } from '../data/plantSvg';

export type PlantStage = keyof typeof plantSvg;

export type TourStep = {
  id: string;
  targetId: string;
  title: string;
  body: string;
  plantStage: PlantStage;
  // navigateTo: called once when stepping FORWARD into this step (handles routing to new screen)
  navigateTo?: () => void;
  // navigateFrom: called once when stepping BACK from this step (handles routing back)
  navigateFrom?: () => void;
};

export function buildTourSteps(gardenId: string): TourStep[] {
  return [
    {
      id: 'home-gardens',
      targetId: 'home-gardens-card',
      title: 'Your gardens',
      body: "Local spots you've joined show up here. Tap any to explore what's growing inside.",
      plantStage: 'seed',
    },
    {
      id: 'home-plant',
      targetId: 'home-first-plant',
      title: "What's blooming?",
      body: 'Polls and discussions from gardens you join appear here. Find your first garden in Discover.',
      plantStage: 'planted',
    },
    {
      id: 'discover',
      targetId: 'discover-header',
      title: 'Discover',
      body: 'Browse local gardens near you. Filter by category and tap Join to follow a spot.',
      plantStage: 'sprout',
      navigateTo: () => router.navigate('/(tabs)/discover' as never),
      navigateFrom: () => router.navigate('/(tabs)/' as never),
    },
    {
      id: 'garden-plants',
      targetId: 'garden-tile-grid',
      title: 'Inside a garden',
      body: "Every garden belongs to a real local spot. These tiles are active conversations your community is growing — tap any to join in.",
      plantStage: 'growing',
      navigateTo: () =>
        router.push({ pathname: '/garden/[gardenId]', params: { gardenId } }),
      navigateFrom: () => router.back(),
    },
    {
      id: 'garden-seedtray',
      targetId: 'garden-seed-tray',
      title: 'Seed tray',
      body: "Community ideas waiting to be planted live here. Upvote the ones you'd love to see the business try.",
      plantStage: 'budding',
    },
    {
      id: 'garden-suggest',
      targetId: 'garden-suggest-btn',
      title: 'Plant a seed',
      body: "Drop your own idea into the seed tray. If the business plants it, it starts growing here.",
      plantStage: 'budding',
    },
  ];
}
