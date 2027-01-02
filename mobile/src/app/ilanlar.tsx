// İlanlar ekranı: kendi şehrindeki yürüyüş ilanları, ilan açma ve katılma.
import { useCallback, useState } from "react";
import { Alert, Button, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { apiFetch } from "@/lib/api";

// Sunucudan gelen ilanın şekli.
type Ilan = {
  id: string;
  baslik: string;
  yer: string;
  zaman: string;
  aciklama: string;
  acan: string;
  benimMi: boolean;
  katilanSayisi: number;
  katildimMi: boolean;
  // Eklenen rota, yoksa null.
  rota: { id: string; ad: string; mesafeM: number } | null;
};
// Seçilebilecek kayıtlı rotalarım.
type KayitliRota = { _id: string; ad: string; mesafeM: number };
  


// Formdaki yazı kutularının ortak görünümü.
const kutu = {
  borderWidth: 1,
  borderColor: "#c9d1d9",
  borderRadius: 8,
  padding: 12,
  fontSize: 16,
  color: "#111111",
} as const;

// Bugünden itibaren kaç gün sonrası: 0 bugün, 1 yarın, sonrası "5 Oca" gibi.
function gunYazisi(kacGunSonra: number) {
  if (kacGunSonra === 0) return "Bugün";
  if (kacGunSonra === 1) return "Yarın";
  const t = new Date();
  t.setDate(t.getDate() + kacGunSonra);
  return t.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

export default function Ilanlar() {
  const [liste, setListe] = useState<Ilan[]>([]);
  const [mesaj, setMesaj] = useState("Yükleniyor...");
  const [bekliyor, setBekliyor] = useState(false);
  // Yeni ilan formu.
  const [formAcik, setFormAcik] = useState(false);
  const [baslik, setBaslik] = useState("");
  const [yer, setYer] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [gun, setGun] = useState(1);
  const [saat, setSaat] = useState("18:00");
    // Kayıtlı rotalarım ve ilana seçilen rota. null: rota yok.
  const [rotalarim, setRotalarim] = useState<KayitliRota[]>([]);
  const [rotaId, setRotaId] = useState<string | null>(null);
  const router = useRouter();

  // Formu açar ya da kapatır. Açarken kayıtlı rotaları getirir.
  const formAcKapat = async () => {
    setFormAcik(!formAcik);
    if (formAcik) return;
    try {
      const r = await apiFetch("/rota/benim");
      if (r.ok) setRotalarim(await r.json());
    } catch {
      // Rotalar gelmezse ilan yine rotasız açılabilir.
    }
  };

  const yukle = useCallback(async () => {
    try {
      const r = await apiFetch("/ilan");
      if (!r.ok) return setMesaj("Hata: " + r.status);
      const veri: Ilan[] = await r.json();
      setListe(veri);
      setMesaj(veri.length === 0 ? "Şehrinde açık ilan yok, ilkini sen aç" : "");
    } catch {
      setMesaj("Sunucuya ulaşılamadı");
    }
  }, []);

  // Sekmeye her girildiğinde listeyi yeniler.
  useFocusEffect(
    useCallback(() => {
      yukle();
    }, [yukle])
  );

  // İsteği yollar, olursa listeyi yeniler ve true döner. Hatayı ekranda gösterir.
  const yolla = async (yol: string, method: "POST" | "DELETE", govde?: object) => {
    setBekliyor(true);
    let oldu = false;
    try {
      const r = await apiFetch(yol, { method, body: govde && JSON.stringify(govde) });
      if (r.ok) {
        oldu = true;
        await yukle();
      } else {
        const veri = await r.json();
        setMesaj(String(veri.message ?? "Hata: " + r.status));
      }
    } catch {
      setMesaj("Sunucuya ulaşılamadı");
    }
    setBekliyor(false);
    return oldu;
  };

  const ilanAc = async () => {
    // Saat 18:00 biçiminde mi? 24:30 gibi olmayan saatleri de eler.
    const s = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(saat.trim());
    if (!s) return setMesaj("Saati 18:00 gibi yaz");
    const zaman = new Date();
    zaman.setDate(zaman.getDate() + gun);
    zaman.setHours(Number(s[1]), Number(s[2]), 0, 0);

    const oldu = await yolla("/ilan", "POST", {
      baslik: baslik.trim(),
      yer: yer.trim(),
      aciklama: aciklama.trim(),
      zaman: zaman.toISOString(),
            // undefined ise hiç yollanmaz, ilan rotasız olur.
      rotaId: rotaId ?? undefined,
    });
    // Sadece başarılıysa formu boşalt, hata varsa yazdıkların kalsın.
    if (oldu) {
      setFormAcik(false);
      setBaslik("");
      setYer("");
      setAciklama("");
      setRotaId(null);
    }
  };

  // Silmeden önce sorar, yanlışlıkla basılabilir.
  const silSor = (i: Ilan) =>
    Alert.alert("İlan silinsin mi?", i.baslik, [
      { text: "Vazgeç", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => yolla(`/ilan/${i.id}`, "DELETE") },
    ]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#ffffff" }}
      contentContainerStyle={{ padding: 20, paddingTop: 60, paddingBottom: 100, gap: 12 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ fontSize: 26, fontWeight: "700", color: "#111111" }}>İlanlar</Text>
      <Button
        title={formAcik ? "Vazgeç" : "Yeni ilan"}
        onPress={formAcKapat}
        disabled={bekliyor}
      />

      {formAcik && (
        <View style={{ gap: 10 }}>
          <TextInput
            style={kutu}
            placeholder="Başlık: Sabah yürüyüşü"
            placeholderTextColor="#888888"
            maxLength={80}
            value={baslik}
            onChangeText={setBaslik}
          />
          <TextInput
            style={kutu}
            placeholder="Buluşma yeri: Kale girişi"
            placeholderTextColor="#888888"
            maxLength={100}
            value={yer}
            onChangeText={setYer}
          />
          {/* Gün seçimi: bugünden başlayarak 7 gün. */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((g) => (
              <Pressable
                key={g}
                onPress={() => setGun(g)}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 8,
                  backgroundColor: gun === g ? "#0b6e8a" : "#e8edf1",
                }}
              >
                <Text style={{ color: gun === g ? "#ffffff" : "#111111" }}>{gunYazisi(g)}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            style={kutu}
            placeholder="Saat: 18:00"
            placeholderTextColor="#888888"
            maxLength={5}
            value={saat}
            onChangeText={setSaat}
          />
          <TextInput
            style={kutu}
            placeholder="Not (istersen)"
            placeholderTextColor="#888888"
            maxLength={300}
            multiline
            value={aciklama}
            onChangeText={setAciklama}
          />
          

                    {/* Kayıtlı rotalarımdan birini ekle. Seçiliye tekrar basınca kalkar. */}
          {rotalarim.length > 0 && <Text style={{ color: "#555555" }}>Rota ekle (istersen)</Text>}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {rotalarim.map((k) => (
              <Pressable
                key={k._id}
                onPress={() => setRotaId(rotaId === k._id ? null : k._id)}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 8,
                  backgroundColor: rotaId === k._id ? "#0b6e8a" : "#e8edf1",
                }}
              >
                <Text style={{ color: rotaId === k._id ? "#ffffff" : "#111111" }}>
                  {k.ad} ({(k.mesafeM / 1000).toFixed(1)} km)
                </Text>
              </Pressable>
            ))}
          </View>


     
          <Button
            title={bekliyor ? "Açılıyor..." : "İlanı aç"}
            onPress={ilanAc}
            disabled={bekliyor || baslik.trim().length < 3 || yer.trim().length < 2}
          />
        </View>
      )}

      {mesaj !== "" && <Text style={{ color: "#555555" }}>{mesaj}</Text>}

      {liste.map((i) => (
        <View
          key={i.id}
          style={{ borderWidth: 1, borderColor: "#c9d1d9", borderRadius: 8, padding: 16, gap: 6 }}
        >
          <Text style={{ fontSize: 18, fontWeight: "700", color: "#111111" }}>{i.baslik}</Text>
          <Text style={{ fontSize: 16, color: "#0b6e8a" }}>
            {new Date(i.zaman).toLocaleString("tr-TR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
          <Text style={{ fontSize: 16, color: "#111111" }}>Buluşma: {i.yer}</Text>
          {i.aciklama !== "" && <Text style={{ color: "#111111" }}>{i.aciklama}</Text>}
          <Text style={{ color: "#555555" }}>
            {i.benimMi ? "Senin ilanın" : `Açan: ${i.acan}`} · {i.katilanSayisi} kişi katılıyor
          </Text>

                      {/* Rotalı ilan: dokununca Harita sekmesinde açılır. t, aynı rotaya ikinci basışta da açılsın diye. */}
          {i.rota && (
            <Button
              title={`Rotayı gör: ${i.rota.ad} (${(i.rota.mesafeM / 1000).toFixed(1)} km)`}
              color="#1f7a4d"
              onPress={() =>
                router.navigate({
                  pathname: "/harita",
                  params: { acilacak: i.rota!.id, t: String(Date.now()) },
                })
              }
            />
          )}

          {/* Kendi ilanını silersin, başkasınınkine katılır ya da vazgeçersin. */}
          {i.benimMi ? (
            <Button title="Sil" color="#c0392b" onPress={() => silSor(i)} disabled={bekliyor} />
          ) : (
            <Button
              title={i.katildimMi ? "Vazgeç" : "Katılıyorum"}
              onPress={() => yolla(`/ilan/${i.id}/katil`, i.katildimMi ? "DELETE" : "POST")}
              disabled={bekliyor}
            />
          )}
        </View>
      ))}
    </ScrollView>
  );
}