import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";

export default function DiscoverScreen() {
  return (
    <PlaceholderScreen title="Explore gardens" description="Restaurant search, filters, and joining gardens will live here.">
      <NavigationCard href="/garden/bloom-kitchen" title="Bloom Kitchen" description="Explore this sample garden" />
    </PlaceholderScreen>
  );
}
