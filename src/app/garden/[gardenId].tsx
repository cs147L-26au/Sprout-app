import { useEffect } from "react";
import { useLocalSearchParams } from "expo-router";
import { Pressable, Text } from "react-native";
import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { PlantCard } from "../../components/PlantCard";
import { homeGardens, useHomeData, homeActions, gardenSummary } from "../../data/homeGardens";
import { typography } from "../../theme/typography";
import { colors } from "../../theme/colors";

export default function GardenScreen() {
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  const data = useHomeData();
  const garden = homeGardens.find(item => item.id === gardenId);
  useEffect(() => { if (garden) homeActions.visit(garden.id); }, [garden]);
  if (!garden) return <PlaceholderScreen title="Garden not found" description="This garden is not available."><NavigationCard href="/" title="Go to Home" /></PlaceholderScreen>;
  const joined = data.joinedIds.includes(garden.id);
  const plants = data.plants.filter(p => p.restaurantId === garden.id);
  return <PlaceholderScreen title={garden.name} description={gardenSummary(data, garden.id).blooms}>
    <Pressable accessibilityRole="button" onPress={() => homeActions.toggleMembership(garden.id)} style={{ padding: 16, borderRadius: 12, backgroundColor: colors.bg.card }}>
      <Text style={typography.button}>{joined ? "Leave garden" : "Join garden"}</Text>
    </Pressable>
    {plants.map(plant => <PlantCard key={plant.id} plant={plant} />)}
    {plants.length === 0 && <Text style={typography.body}>No conversations yet.</Text>}
    {data.seeds.filter(s => s.restaurantId === garden.id).map(seed => <Text key={seed.id} style={typography.body}>Seed · {seed.text}</Text>)}
    {data.blooms.filter(b => b.restaurantId === garden.id).map(bloom => <Text key={bloom.id} style={typography.body}>Bloom · {bloom.title}</Text>)}
  </PlaceholderScreen>;
}
