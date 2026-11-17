import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";

export default function HomeScreen() {
  return (
    <PlaceholderScreen title="Your gardens" description="Your communities and their latest conversations will appear here.">
      <NavigationCard href="/garden/cafe-camille" title="Café Camille" description="Open this sample garden" />
      <NavigationCard href="/poll/halloween-menu" title="Halloween menu poll" description="Open a poll directly from Home" />
      <NavigationCard href="/discussion/seasonal-soup" title="Seasonal soup and sandwich combo" description="Open a discussion directly from Home" />
    </PlaceholderScreen>
  );
}
