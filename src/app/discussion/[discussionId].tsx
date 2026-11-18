import { useLocalSearchParams } from "expo-router";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { NavigationCard } from "../../components/NavigationCard";
import { PlantCard } from "../../components/PlantCard";
import { useHomeData, homeGardens } from "../../data/homeGardens";

export default function DetailScreen() {
  const { discussionId } = useLocalSearchParams<{ discussionId: string }>();
  const data = useHomeData();
  const plant = data.plants.find(p => p.id === discussionId && p.kind === "discussion");
  return <PlaceholderScreen title="Discussion" description={plant ? homeGardens.find(g => g.id === plant.restaurantId)?.name ?? "" : "This conversation is not available."}>
    {plant ? <PlantCard plant={plant} detail /> : <NavigationCard href="/" title="Go to Home" />}
  </PlaceholderScreen>;
}
