import { useEffect, useState } from "react";
import { Text, View ,Button} from "react-native";
import { Pedometer } from "expo-sensors";

import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function Index() {
  const { cikisYap } = useAuth();
  const [mesaj, setMesaj] = useState("Yükleniyor...");
  const [adim, setAdim] = useState(0);
  const [sensorDurumu, setSensorDurumu] = useState("kontrol ediliyor");
  const [aktif, setAktif] = useState(false);
  const [sure, setSure] = useState(0);
  const [baslangic, setBaslangic] = useState<number | null>(null);
  const [adimBaslangic, setAdimBaslangic] = useState(0);
  useEffect(() => {
    apiFetch("/activities")
      .then((r) => r.json())
      .then((veri) => setMesaj(`Sunucuda ${veri.length} aktivite var`))
      .catch(() => setMesaj("Sunucuya ulaşılamadı"));
  }, []);

  //Adım sayar sensörünü kontrol eder adım sayısını adim state'ine yazar
  useEffect(() => {
  let abone: { remove: () => void } | undefined;
  (async () => {
    const var_mi = await Pedometer.isAvailableAsync();
    if (!var_mi) { setSensorDurumu("Bu cihazda adım sensörü yok"); return; }
    const izin = await Pedometer.requestPermissionsAsync();
    if (!izin.granted) { setSensorDurumu("İzin verilmedi"); return; }
    setSensorDurumu("Sayıyor");
    abone = Pedometer.watchStepCount((s) => setAdim(s.steps));
  })();
  return () => abone?.remove();
  }, []);


  useEffect(() => {
  if (!aktif || baslangic === null) return;
  const id = setInterval(() => {
    setSure(Math.floor((Date.now() - baslangic) / 1000));
  }, 1000);
  return () => clearInterval(id);
}, [aktif, baslangic]);


  const baslat = () => {
  setBaslangic(Date.now());
  setAdimBaslangic(adim);
  setSure(0);
  setAktif(true);
  };

  const bitir = () => {
    setAktif(false);
  };  


  const kaydet = async () => {
  try {
    const r = await apiFetch("/activities", {
      method: "POST",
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
    <Text style={{ fontSize: 20, color: "#000000" }}>Adım: {adim}</Text>
    <Text style={{ fontSize: 20, color: "#000000" }}>Süre: {sure} sn</Text>
    <Text style={{ fontSize: 20, color: "#000000" }}>Yürüyüş adımı: {adim - adimBaslangic}</Text>
    <Button title={aktif ? "Bitir" : "Başlat"} onPress={aktif ? bitir : baslat} />
    <Text style={{ color: "#555555" }}>{sensorDurumu}</Text>
    <Button title="Test aktivitesi kaydet" onPress={kaydet} />
    <View style={{ height: 20 }} />
    <Button title="Çıkış yap" onPress={cikisYap} />
  </View>
);
}
