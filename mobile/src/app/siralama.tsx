// Sıralama ekranı: son 7 günde en çok adım atanlar, genel ya da şehir içinde.
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { apiFetch } from "@/lib/api";

// Sunucudan gelen her sıralama satırının şekli.
type Satir = {
  sira: number;
  ad: string;
  sehir: string;
  adim: number;
  mesafeM: number;
  benMi: boolean;
};
type Kapsam = "genel" | "sehir";

export default function Siralama() {
  const [kapsam, setKapsam] = useState<Kapsam>("genel");
  const [liste, setListe] = useState<Satir[]>([]);
  const [mesaj, setMesaj] = useState("Yükleniyor...");

  // Sekmeye girince ya da Genel/Şehrim değişince listeyi yeniden çeker.
  useFocusEffect(
    useCallback(() => {
      // Geç gelen eski cevap yeni listenin üstüne yazmasın.
      let iptal = false;
      apiFetch(`/activities/siralama?kapsam=${kapsam}`)
        .then(async (r) => {
          const veri = await r.json();
          if (iptal) return;
          if (!r.ok) return setMesaj("Hata: " + r.status);
          setListe(veri);
          setMesaj(veri.length === 0 ? "Son 7 günde yürüyen yok" : "");
        })
        .catch(() => {
          if (!iptal) setMesaj("Sunucuya ulaşılamadı");
        });
      return () => {
        iptal = true;
      };
    }, [kapsam])
  );

  // Genel ve Şehrim düğmelerini çizer, seçili olan koyu görünür.
  const dugme = (k: Kapsam, yazi: string) => (
    <Pressable
      onPress={() => setKapsam(k)}
      style={{
        flex: 1,
        padding: 12,
        borderRadius: 8,
        alignItems: "center",
        backgroundColor: kapsam === k ? "#0b6e8a" : "#e8edf1",
      }}
    >
      <Text style={{ fontWeight: "600", color: kapsam === k ? "#ffffff" : "#111111" }}>{yazi}</Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#ffffff" }}
      contentContainerStyle={{ padding: 20, paddingTop: 60, paddingBottom: 100, gap: 12 }}
    >
      <Text style={{ fontSize: 26, fontWeight: "700", color: "#111111" }}>Sıralama</Text>
      <Text style={{ color: "#555555" }}>Son 7 günün adımları</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {dugme("genel", "Genel")}
        {dugme("sehir", "Şehrim")}
      </View>
      {mesaj !== "" && <Text style={{ color: "#555555" }}>{mesaj}</Text>}
      {/* Her kişi için bir satır. Kendi satırın renkli görünür. */}
      {liste.map((s) => (
        <View
          key={s.sira}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            padding: 14,
            borderRadius: 8,
            backgroundColor: s.benMi ? "#d5edf3" : "#f4f6f8",
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "700", color: "#111111" }}>{s.sira}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, color: "#111111" }}>{s.benMi ? `${s.ad} (sen)` : s.ad}</Text>
            <Text style={{ color: "#555555" }}>{s.sehir}</Text>
          </View>
          <Text style={{ fontSize: 16, color: "#111111" }}>{s.adim} adım</Text>
        </View>
      ))}
    </ScrollView>
  );
}