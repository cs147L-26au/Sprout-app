import { useLocalSearchParams } from "expo-router";
import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { gardens, polls, discussions } from "../../data/navigationPreview";

export default function GardenScreen() {
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  const garden = gardens.find((item) => item.id === gardenId);
  if (!garden) return (
    <PlaceholderScreen title="Garden not found" description="This garden is not available.">
      <NavigationCard href="/" title="Go to Home" />
    </PlaceholderScreen>
  );
  const poll = polls.find((item) => item.id === garden.pollId);
  const discussion = discussions.find((item) => item.id === garden.discussionId);
  return (
    <PlaceholderScreen title={garden.name} description="The garden plots, plants, and seed tray will appear here.">
      {poll && <NavigationCard href={{ pathname: "/poll/[pollId]", params: { pollId: poll.id } }} title={poll.title} description="Open poll" />}
      {discussion && <NavigationCard href={{ pathname: "/discussion/[discussionId]", params: { discussionId: discussion.id } }} title={discussion.title} description="Open discussion" />}
    </PlaceholderScreen>
  );
}
