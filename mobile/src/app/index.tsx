import { useEffect, useState } from "react";
import { Text, View ,Button} from "react-native";

const API = "http://192.168.1.129:3000";

export default function Index() {
  const [mesaj, setMesaj] = useState("Yükleniyor...");

  useEffect(() => {
    fetch(`${API}/activities`)
      .then((r) => r.json())
      .then((veri) => setMesaj(`Sunucuda ${veri.length} aktivite var`))
      .catch(() => setMesaj("Sunucuya ulaşılamadı"));
  }, []);

  const kaydet = async () => {
  try {
    const r = await fetch(`${API}/activities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "walk",
        startedAt: new Date().toISOString(),
        durationSec: 300,
        steps: 450,
        distanceM: 350,
        calories: 20,
        path: {
          type: "LineString",
          coordinates: [[39.49, 39.75], [39.491, 39.751]],
        },
      }),
    });
    setMesaj(r.ok ? "Kaydedildi ✅" : "Hata: " + r.status);
  } catch {
    setMesaj("Sunucuya ulaşılamadı");
  }
};
return (
  <View
    style={{
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "#ffffff",
    }}
  >
    <Text style={{ fontSize: 24, color: "#000000" }}>{mesaj}</Text>
    <Button title="Test aktivitesi kaydet" onPress={kaydet} />
  </View>
);
}