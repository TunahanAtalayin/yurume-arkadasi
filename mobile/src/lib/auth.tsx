// Kim giriş yapmış bilgisini tutar. Ekranlar useAuth() ile buna ulaşır.
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import * as SecureStore from "expo-secure-store";
import { apiFetch, jetonKaydet, jetonOku, jetonSil } from "./api";

const KULLANICI_ANAHTARI = "kullanici";

export type Kullanici = {
  id: string;
  email: string;
  name: string;
  weightKg: number;
  city: string;
};

type KayitVerisi = {
  email: string;
  password: string;
  name: string;
  weightKg?: number;
  city?: string;
};

// useAuth() çağıran ekranların kullanabileceği şeyler.
type AuthDegerleri = {
  yukleniyor: boolean;
  kullanici: Kullanici | null;
  girisYap: (email: string, password: string) => Promise<string | null>;
  kayitOl: (veri: KayitVerisi) => Promise<string | null>;
  cikisYap: () => Promise<void>;
};

const AuthContext = createContext<AuthDegerleri | null>(null);

// Uygulamayı sarar ve giriş bilgisini içerideki ekranlara dağıtır.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [yukleniyor, setYukleniyor] = useState(true);
  const [kullanici, setKullanici] = useState<Kullanici | null>(null);

  // Uygulama açılınca telefonda kayıtlı giriş varsa geri yükler.
  useEffect(() => {
    (async () => {
      try {
        const jeton = await jetonOku();
        const kayitli = await SecureStore.getItemAsync(KULLANICI_ANAHTARI);
        if (jeton && kayitli) setKullanici(JSON.parse(kayitli));
      } catch {}
      setYukleniyor(false);
    })();
  }, []);

  // Başarılıysa null, hata varsa hata mesajı döner
  async function istek(yol: string, govde: object): Promise<string | null> {
    try {
      const r = await apiFetch(yol, { method: "POST", body: JSON.stringify(govde) });
      const j = await r.json();
      if (!r.ok) {
        // Kural hatalarında sunucu birden çok mesajı liste olarak yollar.
        const m = j?.message;
        return Array.isArray(m) ? m.join(", ") : m ?? "Bir hata oldu";
      }
      // Başarılı: jetonu ve kullanıcıyı şifreli depoya yaz.
      await jetonKaydet(j.access_token);
      await SecureStore.setItemAsync(KULLANICI_ANAHTARI, JSON.stringify(j.user));
      setKullanici(j.user);
      return null;
    } catch {
      return "Sunucuya ulaşılamadı";
    }
  }

  const girisYap = (email: string, password: string) =>
    istek("/auth/login", { email, password });

  const kayitOl = (veri: KayitVerisi) => istek("/auth/register", veri);

  // Çıkış: telefondaki jetonu ve kullanıcıyı siler.
  async function cikisYap() {
    await jetonSil();
    await SecureStore.deleteItemAsync(KULLANICI_ANAHTARI);
    setKullanici(null);
  }

  return (
    <AuthContext.Provider value={{ yukleniyor, kullanici, girisYap, kayitOl, cikisYap }}>
      {children}
    </AuthContext.Provider>
  );
}

// Giriş bilgisine ulaşmanın kısa yolu.
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth, AuthProvider içinde kullanılmalı");
  return ctx;
}