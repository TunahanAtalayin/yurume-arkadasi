import { useEffect, useState,useRef } from "react";
import { Text, View ,Button} from "react-native";
import { Pedometer } from "expo-sensors";
import * as Location from "expo-location";
import { useKeepAwake } from "expo-keep-awake";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { haversineM } from "@/lib/mesafe";
export default function Index() {
  useKeepAwake();
  const { cikisYap } = useAuth();
  const [mesaj, setMesaj] = useState("Yükleniyor...");
  const [adim, setAdim] = useState(0);
  const [sensorDurumu, setSensorDurumu] = useState("kontrol ediliyor");
  const [aktif, setAktif] = useState(false);
  const [sure, setSure] = useState(0);
  const [baslangic, setBaslangic] = useState<number | null>(null);
  const [adimBaslangic, setAdimBaslangic] = useState(0);
  const [noktalar, setNoktalar] = useState<[number, number][]>([]); // [boylam, enlem]
  const [konumDurumu, setKonumDurumu] = useState("hazır");
  const konumAbonesi = useRef<Location.LocationSubscription | null>(null);
  const [mesafeM, setMesafeM] = useState(0);
  const sonNokta = useRef<{ koord: [number, number]; zaman: number } | null>(null);
  useEffect(() => () => konumAbonesi.current?.remove(), []);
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


const baslat = async () => {
  const izin = await Location.requestForegroundPermissionsAsync();
  if (!izin.granted) {
    setKonumDurumu("Konum izni verilmedi");
    return;
  }
  setKonumDurumu("Takip ediliyor");
  setNoktalar([]);
  setMesafeM(0);
  sonNokta.current = null;
  setBaslangic(Date.now());
  setAdimBaslangic(adim);
  setSure(0);
  setAktif(true);
  konumAbonesi.current = await Location.watchPositionAsync(
  { accuracy: Location.Accuracy.High, distanceInterval: 1, timeInterval: 1000 },
  (k) => {
    if (k.coords.accuracy != null && k.coords.accuracy > 25) return;
    const yeni: [number, number] = [k.coords.longitude, k.coords.latitude];
    const son = sonNokta.current;
    if (son) {
      const d = haversineM(son.koord, yeni);
      const dt = (k.timestamp - son.zaman) / 1000;
      if (d < 2) return;
      if (dt > 0 && d / dt > 6) return;
      setMesafeM((m) => m + d);
    }
    sonNokta.current = { koord: yeni, zaman: k.timestamp };
    setNoktalar((o) => [...o, yeni]);
  }
);
};



const bitir = async () => {
  setAktif(false);
  konumAbonesi.current?.remove();
  konumAbonesi.current = null;
  setKonumDurumu("Durdu");
  if (baslangic === null) return;

  setMesaj("Kaydediliyor...");
  try {
    const r = await apiFetch("/activities", {
      method: "POST",
      body: JSON.stringify({
        type: "walk",
        startedAt: new Date(baslangic).toISOString(),
        durationSec: Math.max(1, Math.round((Date.now() - baslangic) / 1000)),
        steps: Math.max(0, adim - adimBaslangic),
        distanceM: Math.round(mesafeM),
        path:
          noktalar.length >= 2
            ? { type: "LineString", coordinates: noktalar }
            : undefined,
      }),
    });
    const veri = await r.json();
    setMesaj(r.ok ? `Kaydedildi ✅ ${veri.calories} kcal` : "Hata: " + r.status);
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
    <Text style={{ fontSize: 20, color: "#000000" }}>Konum noktası: {noktalar.length}</Text>
    <Text style={{ fontSize: 20, color: "#000000" }}>Mesafe: {Math.round(mesafeM)} m</Text>
    <Text style={{ color: "#555555" }}>{konumDurumu}</Text>
    <Button title={aktif ? "Bitir" : "Başlat"} onPress={aktif ? bitir : baslat} />
    <Text style={{ color: "#555555" }}>{sensorDurumu}</Text>
    <View style={{ height: 20 }} />
    <Button title="Çıkış yap" onPress={cikisYap} />
  </View>
);
}
