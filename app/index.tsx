// Index.tsx
import { Link } from "expo-router";
import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ActivityIndicator,
  FlatList,
  TextInput,
  RefreshControl,
  TouchableOpacity,
} from "react-native";

interface PokemonType {
  type: {
    name: string;
    url: string;
  };
}

interface Pokemon {
  name: string;
  image: string | null;
  imageBack: string | null;
  types: PokemonType[];
}

const colorByType: Record<string, string> = {
  normal: "#A8A77A",
  fire: "#EE8130",
  water: "#6390F0",
  electric: "#F7D02C",
  grass: "#7AC74C",
  ice: "#96D9D6",
  fighting: "#C22E28",
  poison: "#A33EA1",
  ground: "#E2BF65",
  flying: "#A98FF3",
  psychic: "#F95587",
  bug: "#A6B91A",
  rock: "#B6A136",
  ghost: "#735797",
  dragon: "#6F35FC",
  dark: "#705746",
  steel: "#8787CE",
  fairy: "#D685AD",
};

export default function Index() {
  const [pokemons, setPokemons] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchPokemons();
  }, []);

  async function fetchPokemons() {
    try {
      setLoading(true);
      const response = await fetch("https://pokeapi.co/api/v2/pokemon?limit=151");
      const data = await response.json();
      const detailedPokemons = await Promise.all(
        data.results.map(async (p: { name: string; url: string }) => {
          const res = await fetch(p.url);
          const details = await res.json();
          return {
            name: details.name,
            image: details.sprites?.other?.["official-artwork"]?.front_default ?? details.sprites?.front_default ?? null,
            imageBack: details.sprites?.back_default ?? null,
            types: details.types ?? [],
          } as Pokemon;
        })
      );
      setPokemons(detailedPokemons);
    } catch (e) {
      console.log("fetch error:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await fetchPokemons();
  }

  const toggleFavorite = (name: string) => {
    setFavorites((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pokemons;
    return pokemons.filter((p) => p.name.toLowerCase().includes(q));
  }, [pokemons, query]);

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 10 }}>Loading Pokémon...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pokédex</Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          placeholder="Search by name (e.g. pikachu)"
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
          autoCapitalize="none"
          clearButtonMode="while-editing"
        />
        <TouchableOpacity
          style={styles.clearBtn}
          onPress={() => {
            setQuery("");
          }}
        >
          <Text style={{ fontWeight: "600" }}>Clear</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        data={filtered}
        keyExtractor={(item) => item.name}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => {
          const typeName = item.types?.[0]?.type?.name ?? "normal";
          const baseColor = colorByType[typeName] ?? "#777777";
          const backgroundColor = baseColor.length === 7 ? `${baseColor}22` : baseColor; // subtle tint

          return (
            <Link
              href={{ pathname: "/detailes", params: { name: item.name } }}
              key={item.name}
            >
              <View style={[styles.card, { backgroundColor }]}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.name}>{item.name}</Text>
                    <View style={styles.typeRow}>
                      {item.types.map((t, idx) => (
                        <View key={t.type.name + idx} style={[styles.typeBadge, { borderColor: colorByType[t.type.name] ?? "#000" }]}>
                          <Text style={styles.typeText}>{t.type.name}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  <View style={styles.imagesColumn}>
                    <Image
                     source={ item.image ? { uri: item.image } : { uri: "https://tse2.mm.bing.net/th/id/OIP.-ilqcP-KziePI5uMZY6h0wHaEK?pid=Api&P=0&h=180" } }
                      style={styles.artwork}
                      resizeMode="contain"
                    />
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Image
                      source={ item.imageBack ? { uri: item.imageBack } : { uri: "https://tse2.mm.bing.net/th/id/OIP.-ilqcP-KziePI5uMZY6h0wHaEK?pid=Api&P=0&h=180" } }
                      style={{ width: 64, height: 64, marginRight: 12 }}
                      resizeMode="contain"
                    />
                    <Text style={styles.smallText}>Tap card for details</Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => toggleFavorite(item.name)}
                    style={styles.favBtn}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontSize: 18 }}>{favorites[item.name] ? "❤️" : "🤍"}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Link>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    paddingTop: 24,
    paddingBottom: 12,
    backgroundColor: "#fff",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#ddd",
    alignItems: "center",
  },
  headerTitle: { fontSize: 22, fontWeight: "700" },
  searchRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    alignItems: "center",
  },
  searchInput: {
    flex: 1,
    backgroundColor: "#f2f2f2",
    padding: 10,
    borderRadius: 10,
  },
  clearBtn: {
    marginLeft: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#eee",
    borderRadius: 8,
  },
  card: {
    borderRadius: 16,
    padding: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 20, fontWeight: "700", textTransform: "capitalize" },
  typeRow: { flexDirection: "row", marginTop: 8, flexWrap: "wrap" },
  typeBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 6,
  },
  typeText: { fontSize: 13, textTransform: "capitalize", fontWeight: "600" },
  imagesColumn: { width: 120, alignItems: "center", justifyContent: "center" },
  artwork: { width: 100, height: 100 },
  cardFooter: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  smallText: { color: "#666" },
  favBtn: { padding: 6 },
});
