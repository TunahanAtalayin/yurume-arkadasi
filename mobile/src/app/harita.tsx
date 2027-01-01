// Harita ekranı: haritayı gösterir, iki nokta seçtirir.
import { useEffect, useState } from "react";
import { Button, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import * as Location from "expo-location";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  UserLocation,
  type LngLat,
} from "@maplibre/maplibre-react-native";
import { apiFetch } from "@/lib/api";

// Sunucudan gelen rotanın şekli.
type Rota = { noktalar: LngLat[]; mesafeM: number; sureSn: number };
// Kayıtlı rota listesindeki tek satır. Noktalar burada yok, açınca gelir.
type KayitliRota = { _id: string; ad: string; mesafeM: number };

// Harita görüntüsünün adresi. OpenFreeMap: ücretsiz, anahtar istemez.
const HARITA_STILI = "https://tiles.openfreemap.org/styles/liberty";
// Konum gelene kadar gösterilecek yer: Erzincan. Sıra [boylam, enlem].
const ERZINCAN: LngLat = [39.49, 39.75];

// Seçilen noktayı gösteren renkli yuvarlak.
function Isaret({ yer, renk }: { yer: LngLat; renk: string }) {
  return (
    <Marker lngLat={yer}>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: renk,
          borderWidth: 3,
          borderColor: "#ffffff",
        }}
      />
    </Marker>
  );
}

export default function Harita() {
  // Haritanın ortası ve konum izni.
  const [merkez, setMerkez] = useState<LngLat>(ERZINCAN);
  const [izinVar, setIzinVar] = useState(false);
  // Seçilen iki nokta.
  const [bas, setBas] = useState<LngLat | null>(null);
  const [bit, setBit] = useState<LngLat | null>(null);
    // Çizilen rota, bekleme durumu ve hata yazısı.
  const [rota, setRota] = useState<Rota | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState("");
    // Rotaya verilen isim ve kaydedildi mi bilgisi.
  const [ad, setAd] = useState("");
  const [kaydedildi, setKaydedildi] = useState(false);
    // Kayıtlı rotalar. null: liste kapalı.
  const [liste, setListe] = useState<KayitliRota[] | null>(null);

  // Ekran açılınca konum izni ister, haritayı bulunduğun yere götürür.
  useEffect(() => {
    (async () => {
      try {
        const izin = await Location.requestForegroundPermissionsAsync();
        if (!izin.granted) return;
        setIzinVar(true);
        const k = await Location.getCurrentPositionAsync();
        setMerkez([k.coords.longitude, k.coords.latitude]);
      } catch {
        // Konum alınamazsa harita Erzincan'da kalır.
      }
    })();
  }, []);

  // İlk dokunuş başlangıç, ikinci dokunuş bitiş olur.
  const dokun = (yer: LngLat) => {
    if (!bas) setBas(yer);
    else if (!bit) setBit(yer);
  };

  const temizle = () => {
    setBas(null);
    setBit(null);
    setRota(null);
    setHata("");
    setAd("");
    setKaydedildi(false);
  };
    // Kayıtlı rotaların listesini açar, açıksa kapatır.
  const listeAcKapat = async () => {
    if (liste) return setListe(null);
    setHata("");
    try {
      const r = await apiFetch("/rota/benim");
      if (r.ok) setListe(await r.json());
      else setHata("Liste alınamadı, hata: " + r.status);
    } catch {
      setHata("Sunucuya ulaşılamadı");
    }
  };

  // Listeden seçilen rotayı noktalarıyla getirir ve haritada gösterir.
  const rotaAc = async (id: string) => {
    setBekliyor(true);
    setHata("");
    try {
      const r = await apiFetch(`/rota/${id}`);
      const veri = await r.json();
      if (r.ok) {
        const n: LngLat[] = veri.noktalar;
        setRota({ noktalar: n, mesafeM: veri.mesafeM, sureSn: veri.sureSn });
        // İlk nokta başlangıç, son nokta bitiş.
        setBas(n[0]);
        setBit(n[n.length - 1]);
        setMerkez(n[0]);
        // Zaten kayıtlı, isim kutusu tekrar çıkmasın.
        setAd(veri.ad);
        setKaydedildi(true);
        setListe(null);
      } else setHata("Rota açılamadı, hata: " + r.status);
    } catch {
      setHata("Sunucuya ulaşılamadı");
    }
    setBekliyor(false);
  }; 

  // Çizilen rotayı isimle sunucuya kaydeder.
  const rotaKaydet = async () => {
    if (!bas || !bit) return;
    setBekliyor(true);
    setHata("");
    try {
      const r = await apiFetch("/rota", {
        method: "POST",
        body: JSON.stringify({
          ad: ad.trim(),
          basBoylam: bas[0],
          basEnlem: bas[1],
          bitBoylam: bit[0],
          bitEnlem: bit[1],
        }),
      });
      if (r.ok) setKaydedildi(true);
      else setHata("Kaydedilemedi, hata: " + r.status);
    } catch {
      setHata("Sunucuya ulaşılamadı");
    }
    setBekliyor(false);
  };

  // Seçilen iki noktayı sunucuya yollar, dönen yolu saklar.
  const rotaCiz = async () => {
    if (!bas || !bit) return;
    setBekliyor(true);
    setHata("");
    try {
      const r = await apiFetch("/rota/hesapla", {
        method: "POST",
        body: JSON.stringify({
          basBoylam: bas[0],
          basEnlem: bas[1],
          bitBoylam: bit[0],
          bitEnlem: bit[1],
        }),
      });
      const veri = await r.json();
      if (r.ok) setRota(veri);
      else setHata(String(veri.message ?? "Hata: " + r.status));
    } catch {
      setHata("Sunucuya ulaşılamadı");
    }
    setBekliyor(false);
  };


  const yazi = !bas
    ? "Başlangıç için haritaya dokun"
    : !bit
      ? "Şimdi bitiş noktasına dokun"
      : "İki nokta seçildi";

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ paddingTop: 50, paddingHorizontal: 16, paddingBottom: 10, gap: 8 }}>
        <Text style={{ fontSize: 18, fontWeight: "700", color: "#111111" }}>{yazi}</Text>
               {rota && (
          <Text style={{ fontSize: 16, color: "#111111" }}>
            {(rota.mesafeM / 1000).toFixed(2)} km, yaklaşık {Math.round(rota.sureSn / 60)} dakika
          </Text>
        )}
                {/* Rota çizildiyse isim kutusu ve kaydet düğmesi. */}
        {rota && !kaydedildi && (
          <>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: "#c9d1d9",
                borderRadius: 8,
                padding: 10,
                fontSize: 16,
                color: "#111111",
              }}
              placeholder="Rotaya isim ver"
              placeholderTextColor="#888888"
              maxLength={60}
              value={ad}
              onChangeText={setAd}
            />
            <Button
              title={bekliyor ? "Kaydediliyor..." : "Rotayı kaydet"}
              onPress={rotaKaydet}
              disabled={bekliyor || ad.trim().length < 2}
            />
          </>
        )}
        {kaydedildi && <Text style={{ color: "#1f7a4d" }}>Kayıtlı rota: {ad} ✅</Text>}
        {hata !== "" && <Text style={{ color: "#c0392b" }}>{hata}</Text>}
        {bas && bit && !rota && (
          <Button
            title={bekliyor ? "Hesaplanıyor..." : "Rotayı çiz"}
            onPress={rotaCiz}
            disabled={bekliyor}
          />
        )}
        {bas && <Button title="Temizle" onPress={temizle} disabled={bekliyor} />}
        <Button
          title={liste ? "Listeyi kapat" : "Kayıtlı rotalarım"}
          onPress={listeAcKapat}
          disabled={bekliyor}
        />
        {/* Kayıtlı rotalar. Satıra dokununca haritada açılır. */}
        {liste && (
          <ScrollView style={{ maxHeight: 220 }}>
            {liste.length === 0 && <Text style={{ color: "#555555" }}>Henüz kayıtlı rotan yok</Text>}
            {liste.map((k) => (
              <Pressable
                key={k._id}
                onPress={() => rotaAc(k._id)}
                disabled={bekliyor}
                style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: "#e8edf1" }}
              >
                <Text style={{ fontSize: 16, color: "#111111" }}>{k.ad}</Text>
                <Text style={{ color: "#555555" }}>{(k.mesafeM / 1000).toFixed(2)} km</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
      <Map
        style={{ flex: 1 }}
        mapStyle={HARITA_STILI}
        onPress={(e) => dokun(e.nativeEvent.lngLat)}
      >
        <Camera center={merkez} zoom={14} />
        {/* Bulunduğun yerdeki mavi nokta. */}
        {izinVar && <UserLocation />}
                {/* Rota çizgisi: noktalar sırayla birleştirilir. */}
        {rota && (
          <GeoJSONSource
            id="rota"
            data={{
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates: rota.noktalar },
            }}
          >
            <Layer
              id="rota-cizgi"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{ "line-color": "#0b6e8a", "line-width": 6 }}
            />
          </GeoJSONSource>
        )}
        {bas && <Isaret yer={bas} renk="#1f7a4d" />}
        {bit && <Isaret yer={bit} renk="#c0392b" />}
      </Map>
    </View>
  );
}
