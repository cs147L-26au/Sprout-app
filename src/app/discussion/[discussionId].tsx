import { useLocalSearchParams } from "expo-router";
import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { discussions } from "../../data/navigationPreview";

export default function DiscussionScreen() {
  const { discussionId } = useLocalSearchParams<{ discussionId: string }>();
  const discussion = discussions.find((item) => item.id === discussionId);
  return (
    <PlaceholderScreen title={discussion?.title ?? "Discussion not found"} description={discussion ? "Watering, replies, and the reply composer will appear here." : "This discussion is not available."}>
      {!discussion && <NavigationCard href="/" title="Go to Home" />}
    </PlaceholderScreen>
  );
}
