import { homeGardens } from "../../data/homeGardens";
import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";

export default function DiscoverScreen() {
  return (
    <PlaceholderScreen title="Explore gardens" description="Restaurant search, filters, and joining gardens will live here.">
      {homeGardens.map(garden => <NavigationCard key={garden.id} href={{ pathname: "/garden/[gardenId]", params: { gardenId: garden.id } }} title={garden.name} description={garden.categories} />)}
    </PlaceholderScreen>
  );
}
