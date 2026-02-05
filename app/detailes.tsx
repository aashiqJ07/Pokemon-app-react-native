// detailes.tsx
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Image,
  TouchableOpacity,
} from "react-native";

interface Stat {
  base_stat: number;
  stat: { name: string };
}

interface Type {
  slot: number;
  type: { name: string };
}

interface Ability {
  ability: { name: string };
  is_hidden: boolean;
}

export default function Detailes() {
  const params = useLocalSearchParams() as { name?: string };
  const name = params.name ?? "";
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any | null>(null);
  const [description, setDescription] = useState<string | null>(null);
  const [evolutions, setEvolutions] = useState<string[]>([]);

  useEffect(() => {
    if (!name) return;
    fetchDetails(name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  async function fetchDetails(pokeName: string) {
    try {
      setLoading(true);
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokeName.toLowerCase()}`);
      if (!res.ok) throw new Error("Pokemon not found");
      const details = await res.json();
      setData(details);

      // fetch species for description & evolution chain
      if (details.species?.url) {
        const sp = await fetch(details.species.url);
        const species = await sp.json();

        // description (flavor text) in english
        const entry = species.flavor_text_entries?.find((e: any) => e.language?.name === "en");
        setDescription(entry ? entry.flavor_text.replace(/\n|\f/g, " ") : null);

        // evolution chain (simple extraction)
        if (species.evolution_chain?.url) {
          try {
            const evoRes = await fetch(species.evolution_chain.url);
            const evoJson = await evoRes.json();
            const names: string[] = [];
            // traverse chain
            let node = evoJson.chain;
            while (node) {
              if (node.species?.name) names.push(node.species.name);
              node = node.evolves_to?.[0];
            }
            setEvolutions(names);
          } catch (er) {
            console.log("evo fetch err", er);
          }
        }
      }
    } catch (e) {
      console.log("detail fetch err", e);
    } finally {
      setLoading(false);
    }
  }

  if (!name) {
    return (
      <View style={styles.center}>
        <Text>No Pokémon name provided.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 8 }}>Loading {name}...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.center}>
        <Text>Could not load Pokémon details.</Text>
      </View>
    );
  }

  const types: Type[] = data.types ?? [];
  const stats: Stat[] = data.stats ?? [];
  const abilities: Ability[] = data.abilities ?? [];
  const artwork = data.sprites?.other?.["official-artwork"]?.front_default ?? data.sprites?.front_default;

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={styles.topRow}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={{ fontWeight: "600" }}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.headerRight}>
          <Text style={styles.title}>{data.name}</Text>
          <View style={{ flexDirection: "row", marginTop: 6 }}>
            {types.map((t) => (
              <View key={t.type.name} style={[styles.typeBadge, { borderColor: "#ddd" }]}>
                <Text style={styles.typeText}>{t.type.name}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.artworkContainer}>
        <Image source={artwork ? { uri: artwork } : undefined} style={styles.largeImage} resizeMode="contain" />
      </View>

      {description ? (
        <Text style={styles.description}>{description}</Text>
      ) : (
        <Text style={styles.description}>No description available.</Text>
      )}

      <View style={styles.infoRow}>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Height</Text>
          <Text style={styles.infoValue}>{data.height}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Weight</Text>
          <Text style={styles.infoValue}>{data.weight}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Base Exp</Text>
          <Text style={styles.infoValue}>{data.base_experience}</Text>
        </View>
      </View>

      <View style={{ marginTop: 16 }}>
        <Text style={styles.sectionTitle}>Stats</Text>
        {stats.map((s) => (
          <View key={s.stat.name} style={styles.statRow}>
            <Text style={{ textTransform: "capitalize", width: 110 }}>{s.stat.name}</Text>
            <View style={styles.statBarBackground}>
              <View style={[styles.statBarFill, { width: `${Math.min(s.base_stat, 100)}%` }]} />
            </View>
            <Text style={{ width: 46, textAlign: "right" }}>{s.base_stat}</Text>
          </View>
        ))}
      </View>

      <View style={{ marginTop: 16 }}>
        <Text style={styles.sectionTitle}>Abilities</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {abilities.map((a) => (
            <View key={a.ability.name} style={styles.abilityBadge}>
              <Text style={{ textTransform: "capitalize" }}>{a.ability.name}{a.is_hidden ? " (hidden)" : ""}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ marginTop: 16 }}>
        <Text style={styles.sectionTitle}>Evolution (simple)</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {evolutions.length ? (
            evolutions.map((n) => (
              <TouchableOpacity key={n} onPress={() => router.push({ pathname: "/detailes", params: { name: n } })}>
                <View style={styles.evoBadge}>
                  <Text style={{ textTransform: "capitalize" }}>{n}</Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={{ color: "#666" }}>No evolution data</Text>
          )}
        </View>
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  topRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  backBtn: { padding: 8, marginRight: 8 },
  headerRight: { flex: 1 },
  title: { fontSize: 28, fontWeight: "700", textTransform: "capitalize" },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, marginRight: 8 },
  typeText: { textTransform: "capitalize", fontWeight: "600" },
  artworkContainer: { alignItems: "center", marginTop: 8, marginBottom: 12 },
  largeImage: { width: 220, height: 220 },
  description: { color: "#444", lineHeight: 20, marginTop: 8 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
  infoBox: { alignItems: "center", flex: 1, padding: 8 },
  infoLabel: { color: "#666" },
  infoValue: { fontWeight: "700", marginTop: 6 },
  sectionTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  statRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  statBarBackground: { flex: 1, height: 10, backgroundColor: "#eee", borderRadius: 6, marginHorizontal: 8, overflow: "hidden" },
  statBarFill: { height: "100%", backgroundColor: "#6cc" },
  abilityBadge: { padding: 8, borderRadius: 10, backgroundColor: "#f2f2f2", marginRight: 8, marginBottom: 8 },
  evoBadge: { padding: 8, borderRadius: 10, backgroundColor: "#f7f7f7", marginRight: 8, marginBottom: 8 },
});
