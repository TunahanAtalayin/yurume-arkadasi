// İstatistik ekranı: bugün, son 7 gün, son 30 gün ve seri.
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { apiFetch } from "@/lib/api";

// Sunucudan gelen toplamların şekli.
type Toplam = {
  yuruyus: number;
  adim: number;
  mesafeM: number;
  sureSn: number;
  kalori: number;
};
type Ozet = { bugun: Toplam; hafta: Toplam; ay: Toplam; streak: number };

// Tek bir dönemin toplamlarını gösteren kutu.
function Kart({ baslik, t }: { baslik: string; t: Toplam }) {
  return (
    <View style={{ borderWidth: 1, borderColor: "#c9d1d9", borderRadius: 8, padding: 16, gap: 4 }}>
      <Text style={{ fontSize: 18, fontWeight: "700", color: "#111111" }}>{baslik}</Text>
      <Text style={{ fontSize: 16, color: "#111111" }}>{t.adim} adım</Text>
      <Text style={{ fontSize: 16, color: "#111111" }}>{(t.mesafeM / 1000).toFixed(2)} km</Text>
      <Text style={{ fontSize: 16, color: "#111111" }}>{Math.round(t.sureSn / 60)} dakika</Text>
      <Text style={{ fontSize: 16, color: "#111111" }}>{t.kalori} kcal</Text>
      <Text style={{ color: "#555555" }}>{t.yuruyus} yürüyüş</Text>
    </View>
  );
}

export default function Istatistik() {
  const [ozet, setOzet] = useState<Ozet | null>(null);
  const [mesaj, setMesaj] = useState("Yükleniyor...");

  // Sekmeye her girildiğinde sayıları yeniden çeker.
  useFocusEffect(
    useCallback(() => {
      apiFetch("/activities/ozet")
        .then(async (r) => {
          if (!r.ok) return setMesaj("Hata: " + r.status);
          setOzet(await r.json());
          setMesaj("");
        })
        .catch(() => setMesaj("Sunucuya ulaşılamadı"));
    }, [])
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#ffffff" }}
      contentContainerStyle={{ padding: 20, paddingTop: 60, paddingBottom: 100, gap: 12 }}
    >
      <Text style={{ fontSize: 26, fontWeight: "700", color: "#111111" }}>İstatistik</Text>
      {mesaj !== "" && <Text style={{ color: "#555555" }}>{mesaj}</Text>}
      {ozet && (
        <>
          <Text style={{ fontSize: 20, color: "#0b6e8a", fontWeight: "700" }}>
            Seri: {ozet.streak} gün
          </Text>
          <Kart baslik="Bugün" t={ozet.bugun} />
          <Kart baslik="Son 7 gün" t={ozet.hafta} />
          <Kart baslik="Son 30 gün" t={ozet.ay} />
        </>
      )}
    </ScrollView>
  );
}