// Ana ekran: adımı, süreyi ve mesafeyi ölçer, yürüyüş bitince sunucuya kaydeder.
import { useEffect, useState,useRef } from "react";
import { Text, View ,Button} from "react-native";
import { Pedometer } from "expo-sensors";
import * as Location from "expo-location";
import { useKeepAwake } from "expo-keep-awake";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { haversineM } from "@/lib/mesafe";
export default function Index() {
  // Bu ekran açıkken telefon kendiliğinden kapanmaz.
  useKeepAwake();
  const { cikisYap } = useAuth();
  // Üstteki bilgi yazısı.
  const [mesaj, setMesaj] = useState("Yükleniyor...");
  // Uygulama açıldığından beri sensörün saydığı adım.
  const [adim, setAdim] = useState(0);
  const [sensorDurumu, setSensorDurumu] = useState("kontrol ediliyor");
  // Yürüyüş sürüyor mu?
  const [aktif, setAktif] = useState(false);
  // Geçen süre, saniye.
  const [sure, setSure] = useState(0);
  // Başlat'a basılan an, milisaniye.
  const [baslangic, setBaslangic] = useState<number | null>(null);
  // Başlat'a basınca adım kaçtı? Yürüyüşün adımı = adim - adimBaslangic.
  const [adimBaslangic, setAdimBaslangic] = useState(0);
  // Rotanın GPS noktaları.
  const [noktalar, setNoktalar] = useState<[number, number][]>([]); // [boylam, enlem]
  const [konumDurumu, setKonumDurumu] = useState("hazır");
  // GPS dinlemesi. Durdurabilmek için saklanır.
  const konumAbonesi = useRef<Location.LocationSubscription | null>(null);
  // Toplam mesafe, metre.
  const [mesafeM, setMesafeM] = useState(0);
  // Kabul edilen son nokta ve zamanı.
  const sonNokta = useRef<{ koord: [number, number]; zaman: number } | null>(null);
  // Ekran kapanırsa GPS dinlemesini de kapat.
  useEffect(() => () => konumAbonesi.current?.remove(), []);
  useEffect(() => {
    // Ekran açılınca kullanıcının kayıt sayısını getirir.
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
  // Yürüyüş sürerken süreyi saniyede bir günceller.
  if (!aktif || baslangic === null) return;
  const id = setInterval(() => {
    setSure(Math.floor((Date.now() - baslangic) / 1000));
  }, 1000);
  return () => clearInterval(id);
}, [aktif, baslangic]);


// Başlat düğmesi: izin ister, sayaçları sıfırlar, GPS'i dinlemeye başlar.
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
  // Her yeni GPS noktasında aşağıdaki fonksiyon çalışır.
  konumAbonesi.current = await Location.watchPositionAsync(
  { accuracy: Location.Accuracy.High, distanceInterval: 1, timeInterval: 1000 },
  (k) => {
    // 1. süzgeç: 25 metreden fazla şaşabilen noktayı alma.
    if (k.coords.accuracy != null && k.coords.accuracy > 25) return;
    const yeni: [number, number] = [k.coords.longitude, k.coords.latitude];
    const son = sonNokta.current;
    if (son) {
      const d = haversineM(son.koord, yeni);
      const dt = (k.timestamp - son.zaman) / 1000;
      // 2. süzgeç: 2 metreden kısa kıpırtı, dururken GPS'in oynamasıdır.
      if (d < 2) return;
      // 3. süzgeç: saniyede 6 metreden hızlı zıplama gerçek değildir.
      if (dt > 0 && d / dt > 6) return;
      setMesafeM((m) => m + d);
    }
    sonNokta.current = { koord: yeni, zaman: k.timestamp };
    setNoktalar((o) => [...o, yeni]);
  }
);
};



// Bitir düğmesi: GPS'i durdurur, gerçek yürüyüşü sunucuya yollar.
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
        // Kalori yollanmaz, onu sunucu hesaplar.
        steps: Math.max(0, adim - adimBaslangic),
        distanceM: Math.round(mesafeM),
        path:
          // Çizgi için en az 2 nokta gerekir, yoksa rota yollanmaz.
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
