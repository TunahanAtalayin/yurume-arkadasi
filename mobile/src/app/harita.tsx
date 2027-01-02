// Harita ekranı: haritayı gösterir, iki nokta seçtirir.
import { useEffect, useState } from "react";
import { Button, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import * as Location from "expo-location";
import { useLocalSearchParams } from "expo-router";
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
// Herkesin rotalarındaki tek satır. oyum: verdiğim yıldız, 0 ise oy vermedim.
type PopulerRota = {
  id: string;
  ad: string;
  mesafeM: number;
  puan: number;
  oySayisi: number;
  benimMi: boolean;
  oyum: number;
};
// Rota üzerindeki görüş noktası (view point).
type Gorus = { id: string; konum: LngLat; aciklama: string; ekleyen: string };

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
    // İlandan gelindiyse açılacak rotanın numarası.
  const { acilacak, t } = useLocalSearchParams<{ acilacak?: string; t?: string }>();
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
  // Herkesin rotaları, puana göre sıralı. null: liste kapalı.
  const [populer, setPopuler] = useState<PopulerRota[] | null>(null);

    // Kaç km çevreme bakılsın? 0: mesafeye bakma, hepsi.
  const [yaricapKm, setYaricapKm] = useState(0);
  // Açık olan kayıtlı rotanın numarası. null: kayıtlı rota açık değil.
  const [rotaId, setRotaId] = useState<string | null>(null);
  // Açık rotanın görüş noktaları ve üstüne dokunulan nokta.
  const [gorusler, setGorusler] = useState<Gorus[]>([]);
  const [acikGorus, setAcikGorus] = useState<Gorus | null>(null);
  // Yeni görüş noktası: rotada dokunulan yer, form açık mı, açıklama.
  const [yeniYer, setYeniYer] = useState<LngLat | null>(null);
  const [formAcik, setFormAcik] = useState(false);
  const [aciklama, setAciklama] = useState("");

  // Ekran açılınca konum izni ister, haritayı bulunduğun yere götürür.
  useEffect(() => {
    (async () => {
      try {
        const izin = await Location.requestForegroundPermissionsAsync();
        if (!izin.granted) return;
        setIzinVar(true);
        const k = await Location.getCurrentPositionAsync();
        // İlandan rota açılıyorsa harita rotada kalsın, bulunduğum yere kaymasın.
        if (!acilacak) setMerkez([k.coords.longitude, k.coords.latitude]);
      } catch {
        // Konum alınamazsa harita Erzincan'da kalır.
      }
    })();
  }, []);

  // Kayıtlı rota açıksa dokunulan yer görüş noktası adayıdır.
  // Değilse ilk dokunuş başlangıç, ikinci dokunuş bitiş olur.
  const dokun = (yer: LngLat) => {
    if (rotaId) {
      setYeniYer(yer);
      setAcikGorus(null);
      setHata("");
    } else if (!bas) setBas(yer);
    else if (!bit) setBit(yer);
  };

  const temizle = () => {
    setBas(null);
    setBit(null);
    setRota(null);
    setHata("");
    setAd("");
    setKaydedildi(false);
    setRotaId(null);
    setGorusler([]);
    setAcikGorus(null);
    formuKapat();
  };

  // Görüş noktası ekleme formunu kapatır.
  const formuKapat = () => {
    setYeniYer(null);
    setFormAcik(false);
    setAciklama("");
  };

  // Açık rotaya görüş noktası ekler.
  const gorusEkle = async () => {
    if (!rotaId || !yeniYer) return;
    setBekliyor(true);
    setHata("");
    try {
      const r = await apiFetch("/gorus", {
        method: "POST",
        body: JSON.stringify({
          rotaId,
          boylam: yeniYer[0],
          enlem: yeniYer[1],
          aciklama: aciklama.trim(),
        }),
      });
      const veri = await r.json();
      if (r.ok) {
        setGorusler((eski) => [...eski, veri]);
        setAcikGorus(veri);
        formuKapat();
      } else setHata(String(veri.message ?? "Hata: " + r.status));
    } catch {
      setHata("Sunucuya ulaşılamadı");
    }
    setBekliyor(false);
  };
    // Kayıtlı rotaların listesini açar, açıksa kapatır.
  const listeAcKapat = async () => {
    if (liste) return setListe(null);
    setPopuler(null);
    setHata("");
    try {
      const r = await apiFetch("/rota/benim");
      if (r.ok) setListe(await r.json());
      else setHata("Liste alınamadı, hata: " + r.status);
    } catch {
      setHata("Sunucuya ulaşılamadı");
    }
  };

  // Herkesin rotalarını puana göre açar, açıksa kapatır.
  const populerAcKapat = () => {
    if (populer) return setPopuler(null);
    setListe(null);
    populerGetir(0);
  };

  // Rotaları puana göre getirir. km 0 değilse sadece o kadar çevremdekileri.
  const populerGetir = async (km: number) => {
    setBekliyor(true);
    setHata("");
    try {
      let yol = "/rota/populer";
      if (km > 0) {
        // Telefonun bildiği son konum hemen gelir, yoksa GPS'ten yenisini iste.
        const k =
          (await Location.getLastKnownPositionAsync()) ??
          (await Location.getCurrentPositionAsync());
        yol = `/rota/yakin?boylam=${k.coords.longitude}&enlem=${k.coords.latitude}&yaricapM=${km * 1000}`;
      }
      const r = await apiFetch(yol);
      if (r.ok) {
        setPopuler(await r.json());
        setYaricapKm(km);
      } else setHata("Liste alınamadı, hata: " + r.status);
    } catch {
      setHata("Konum alınamadı ya da sunucuya ulaşılamadı");
    }
    setBekliyor(false);
  };

  // Rotaya 1-5 yıldız verir, dönen yeni ortalamayı listede günceller.
  const oyVer = async (id: string, deger: number) => {
    setBekliyor(true);
    setHata("");
    try {
      const r = await apiFetch(`/rota/${id}/oy`, {
        method: "POST",
        body: JSON.stringify({ deger }),
      });
      const veri = await r.json();
      if (r.ok) {
        setPopuler(
          (eski) =>
            eski?.map((p) =>
              p.id === id
                ? { ...p, puan: veri.puan, oySayisi: veri.oySayisi, oyum: deger }
                : p
            ) ?? null
        );
      } else setHata(String(veri.message ?? "Hata: " + r.status));
    } catch {
      setHata("Sunucuya ulaşılamadı");
    }
    setBekliyor(false);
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
        setPopuler(null);
        // Bu rotanın görüş noktalarını da getir.
        setRotaId(id);
        setAcikGorus(null);
        formuKapat();
        const g = await apiFetch(`/gorus/${id}`);
        setGorusler(g.ok ? await g.json() : []);
      } else setHata("Rota açılamadı, hata: " + r.status);
    } catch {
      setHata("Sunucuya ulaşılamadı");
    }
    setBekliyor(false);
  }; 

    // İlandaki "Rotayı gör"e basılınca o rotayı açar.
  useEffect(() => {
    if (acilacak) rotaAc(acilacak);
  }, [acilacak, t]);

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
      if (r.ok) {
        // Kaydedilen rotanın numarası, hemen görüş noktası eklenebilsin diye saklanır.
        const veri = await r.json();
        setRotaId(veri.id);
        setKaydedildi(true);
      }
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


  const yazi = rotaId
    ? "View point eklemek için rotaya dokun"
    : !bas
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
     
        {/* Rotaya dokununca önce düğme, düğmeye basınca açıklama kutusu çıkar. */}
        {yeniYer && !formAcik && (
          <Button title="View point ekle" onPress={() => setFormAcik(true)} disabled={bekliyor} />
        )}
        {yeniYer && formAcik && (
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
              placeholder="Burada ne görülüyor?"
              placeholderTextColor="#888888"
              maxLength={200}
              value={aciklama}
              onChangeText={setAciklama}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button title="Vazgeç" onPress={formuKapat} disabled={bekliyor} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title={bekliyor ? "Ekleniyor..." : "Kaydet"}
                  onPress={gorusEkle}
                  disabled={bekliyor || aciklama.trim().length < 2}
                />
              </View>
            </View>
          </>
        )}
        {hata !== "" && <Text style={{ color: "#c0392b" }}>{hata}</Text>}
        {bas && bit && !rota && (
          <Button
            title={bekliyor ? "Hesaplanıyor..." : "Rotayı çiz"}
            onPress={rotaCiz}
            disabled={bekliyor}
          />
        )}
        {bas && <Button title="Temizle" onPress={temizle} disabled={bekliyor} />}
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button
              title={liste ? "Kapat" : "Rotalarım"}
              onPress={listeAcKapat}
              disabled={bekliyor}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title={populer ? "Kapat" : "Herkesin rotaları"}
              onPress={populerAcKapat}
              disabled={bekliyor}
            />
          </View>
        </View>
        {/* Herkesin rotaları. Yazıya dokununca haritada açılır, altında yıldızlar. */}
                {/* Ne kadar çevreme bakılsın düğmeleri. Seçili olan koyu görünür. */}
        {populer && (
          <View style={{ flexDirection: "row", gap: 6 }}>
            {[0, 1, 2, 5, 10].map((km) => (
              <Pressable
                key={km}
                onPress={() => populerGetir(km)}
                disabled={bekliyor}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 8,
                  alignItems: "center",
                  backgroundColor: yaricapKm === km ? "#0b6e8a" : "#e8edf1",
                }}
              >
                <Text style={{ color: yaricapKm === km ? "#ffffff" : "#111111" }}>
                  {km === 0 ? "Hepsi" : `${km} km`}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        {populer && (
          <ScrollView style={{ maxHeight: 260 }}>
            {populer.length === 0 && (
              <Text style={{ color: "#555555" }}>
                {yaricapKm === 0 ? "Henüz rota yok" : `${yaricapKm} km çevrende rota yok`}
              </Text>
            )}
            {populer.map((p) => (
              <View
                key={p.id}
                style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: "#e8edf1" }}
              >
                <Pressable onPress={() => rotaAc(p.id)} disabled={bekliyor}>
                  <Text style={{ fontSize: 16, color: "#111111" }}>{p.ad}</Text>
                  <Text style={{ color: "#555555" }}>
                    {(p.mesafeM / 1000).toFixed(2)} km ·{" "}
                    {p.oySayisi > 0 ? `${p.puan} yıldız (${p.oySayisi} oy)` : "henüz oy yok"}
                  </Text>
                </Pressable>
                {/* Kendi rotana oy verilmez. Verdiğin yıldız kadarı dolu görünür. */}
                {p.benimMi ? (
                  <Text style={{ color: "#555555" }}>Senin rotan</Text>
                ) : (
                  <View style={{ flexDirection: "row" }}>
                    {[1, 2, 3, 4, 5].map((yildiz) => (
                      <Pressable
                        key={yildiz}
                        onPress={() => oyVer(p.id, yildiz)}
                        disabled={bekliyor}
                        accessibilityLabel={`${yildiz} yıldız ver`}
                        style={{ paddingVertical: 4, paddingRight: 12 }}
                      >
                        <Text style={{ fontSize: 30, color: yildiz <= p.oyum ? "#e0a000" : "#9aa5ae" }}>
                          {yildiz <= p.oyum ? "★" : "☆"}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        )}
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
        {/* Görüş noktaları: dokununca açıklaması yukarıda görünür. */}
               {gorusler.map((g) => (
          // Dokunma Marker'ın kendisine yazılır, içindeki düğme haritada çalışmıyor.
          <Marker
            key={g.id}
            id={g.id}
            lngLat={g.konum}
            onPress={(e) => {
              // Dokunma alttaki haritaya da geçmesin, yoksa "View point ekle" açılıyor.
              e.stopPropagation();
              setAcikGorus(g);
              formuKapat();
            }}
          >
            <View style={{ backgroundColor: "#ffffff", borderRadius: 20, padding: 8 }}>
              <Text style={{ fontSize: 20 }}>📷</Text>
            </View>
          </Marker>
        ))}
        {/* Yeni eklenecek nokta. */}
        {yeniYer && <Isaret yer={yeniYer} renk="#e0a000" />}
      </Map>
            {/* Dokunulan view point'in kartı. Haritanın üstünde, altta durur. */}
      {acikGorus && (
        <View
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: 110,
            backgroundColor: "#ffffff",
            borderRadius: 12,
            padding: 16,
            gap: 8,
            elevation: 6,
          }}
        >
          {/* Fotoğraf buraya gelecek. */}
          <Text style={{ fontSize: 18, color: "#111111" }}>{acikGorus.aciklama}</Text>
          <Text style={{ color: "#555555" }}>Ekleyen: {acikGorus.ekleyen}</Text>
          <Button title="Kapat" onPress={() => setAcikGorus(null)} />
        </View>
      )}
    </View>
  );
}
