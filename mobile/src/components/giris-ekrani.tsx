// Giriş ve kayıt formu. Giriş yapmamış kişi bunu görür.
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "@/lib/auth";

// Bütün yazı kutularının ortak görünümü.
const girdi = {
  borderWidth: 1,
  borderColor: "#c9d1d9",
  borderRadius: 8,
  padding: 12,
  fontSize: 16,
  color: "#111111",
  backgroundColor: "#ffffff",
} as const;

export function GirisEkrani() {
  const { girisYap, kayitOl } = useAuth();
  // false: giriş formu, true: kayıt formu.
  const [kayitModu, setKayitModu] = useState(false);
  const [email, setEmail] = useState("");
  const [sifre, setSifre] = useState("");
  const [ad, setAd] = useState("");
  const [kilo, setKilo] = useState("70");
  const [sehir, setSehir] = useState("Erzincan");
  const [hata, setHata] = useState<string | null>(null);
  // Cevap beklerken düğmeye tekrar basılmasın.
  const [bekliyor, setBekliyor] = useState(false);

  // Moda göre giriş yapar ya da kayıt olur. Hata varsa ekranda gösterir.
  async function gonder() {
    setHata(null);
    setBekliyor(true);
    const sonuc = kayitModu
      ? await kayitOl({
          email: email.trim(),
          password: sifre,
          name: ad.trim(),
          weightKg: Number(kilo),
          city: sehir.trim(),
        })
      : await girisYap(email.trim(), sifre);
    setBekliyor(false);
    // null başarılı demek, yazı geldiyse hata mesajıdır.
    if (sonuc) setHata(sonuc);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#ffffff" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, gap: 12 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={{ fontSize: 26, fontWeight: "700", color: "#111111" }}>
          Yürüme Arkadaşı
        </Text>
        <Text style={{ color: "#555555", marginBottom: 8 }}>
          {kayitModu ? "Yeni hesap oluştur" : "Giriş yap"}
        </Text>

        {kayitModu && (
          <TextInput style={girdi} placeholder="Ad" placeholderTextColor="#888888" value={ad} onChangeText={setAd} />
        )}

        <TextInput
          style={girdi}
          placeholder="E-posta"
          placeholderTextColor="#888888"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={girdi}
          placeholder="Şifre (en az 6 karakter)"
          placeholderTextColor="#888888"
          secureTextEntry
          value={sifre}
          onChangeText={setSifre}
        />

        {kayitModu && (
          <>
            <TextInput
              style={girdi}
              placeholder="Kilo (kg)"
              placeholderTextColor="#888888"
              keyboardType="numeric"
              value={kilo}
              onChangeText={setKilo}
            />
            <TextInput
              style={girdi}
              placeholder="Şehir"
              placeholderTextColor="#888888"
              value={sehir}
              onChangeText={setSehir}
            />
          </>
        )}

        {hata && <Text style={{ color: "#c0392b" }}>{hata}</Text>}

        <Pressable
          onPress={gonder}
          disabled={bekliyor}
          style={{
            backgroundColor: "#0b6e8a",
            padding: 14,
            borderRadius: 8,
            alignItems: "center",
            opacity: bekliyor ? 0.6 : 1,
          }}
        >
          {bekliyor ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={{ color: "#ffffff", fontWeight: "600", fontSize: 16 }}>
              {kayitModu ? "Kayıt ol" : "Giriş yap"}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => {
            setKayitModu(!kayitModu);
            setHata(null);
          }}
          style={{ alignItems: "center", padding: 8 }}
        >
          <Text style={{ color: "#0b6e8a" }}>
            {kayitModu ? "Hesabın var mı? Giriş yap" : "Hesabın yok mu? Kayıt ol"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}