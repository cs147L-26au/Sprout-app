import { useLocalSearchParams } from "expo-router";
import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { polls } from "../../data/navigationPreview";

export default function PollScreen() {
  const { pollId } = useLocalSearchParams<{ pollId: string }>();
  const poll = polls.find((item) => item.id === pollId);
  return (
    <PlaceholderScreen title={poll?.title ?? "Poll not found"} description={poll ? "Poll options, voting, and results will appear here." : "This poll is not available."}>
      {!poll && <NavigationCard href="/" title="Go to Home" />}
    </PlaceholderScreen>
  );
}
