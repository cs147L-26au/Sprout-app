import { useState } from "react";
import { Text, TextInput } from "react-native";
import { PlaceholderScreen } from "../components/PlaceholderScreen";
import { NavigationCard } from "../components/NavigationCard";
import { homeGardens, joinedGardens, useHomeData, gardenSummary } from "../data/homeGardens";
import { typography } from "../theme/typography";
import { colors } from "../theme/colors";

export default function GardensScreen() {
  const data = useHomeData();
  const [query, setQuery] = useState("");
  const matches = (name: string) => name.toLowerCase().includes(query.trim().toLowerCase());
  const joined = joinedGardens(data).filter(g => matches(g.name));
  const available = homeGardens.filter(g => !data.joinedIds.includes(g.id) && matches(g.name));
  return <PlaceholderScreen title="Your gardens" description="Your communities, all in one place.">
    <TextInput accessibilityLabel="Search gardens" placeholder="Search gardens" value={query} onChangeText={setQuery} style={{ ...typography.body, padding: 14, backgroundColor: colors.bg.card, borderRadius: 12 }} />
    {joined.map(g => <NavigationCard key={g.id} href={{ pathname: "/garden/[gardenId]", params: { gardenId: g.id } }} title={g.name} description={gardenSummary(data, g.id).blooms} />)}
    {joined.length === 0 && <Text style={typography.body}>{query ? "No joined gardens match your search." : "You haven't joined any gardens yet."}</Text>}
    {available.length > 0 && <Text accessibilityRole="header" style={typography.heading}>More gardens to join</Text>}
    {available.map(g => <NavigationCard key={g.id} href={{ pathname: "/garden/[gardenId]", params: { gardenId: g.id } }} title={g.name} description={g.categories} />)}
  </PlaceholderScreen>;
}
