// Sunucuya giden bütün istekler buradan geçer.
import * as SecureStore from "expo-secure-store";

// Sunucunun adresi. .env.local dosyasından gelir.
export const API = process.env.EXPO_PUBLIC_API_URL;

// Jetonun telefonun şifreli deposundaki adı.
const JETON_ANAHTARI = "jeton";

export function jetonOku() {
  return SecureStore.getItemAsync(JETON_ANAHTARI);
}

export function jetonKaydet(jeton: string) {
  return SecureStore.setItemAsync(JETON_ANAHTARI, jeton);
}

export function jetonSil() {
  return SecureStore.deleteItemAsync(JETON_ANAHTARI);
}

// fetch gibi çalışır, ek olarak adresi başa koyar ve jetonu iliştirir.
export async function apiFetch(yol: string, secenekler: RequestInit = {}) {
  const jeton = await jetonOku();
  const basliklar: Record<string, string> = {
    "Content-Type": "application/json",
    ...((secenekler.headers as Record<string, string>) ?? {}),
  };
  // Giriş yapılmışsa jetonu başlığa ekle.
  if (jeton) basliklar.Authorization = `Bearer ${jeton}`;
  return fetch(`${API}${yol}`, { ...secenekler, headers: basliklar });
}