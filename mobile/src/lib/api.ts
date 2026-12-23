import * as SecureStore from "expo-secure-store";

export const API = process.env.EXPO_PUBLIC_API_URL;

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

export async function apiFetch(yol: string, secenekler: RequestInit = {}) {
  const jeton = await jetonOku();
  const basliklar: Record<string, string> = {
    "Content-Type": "application/json",
    ...((secenekler.headers as Record<string, string>) ?? {}),
  };
  if (jeton) basliklar.Authorization = `Bearer ${jeton}`;
  return fetch(`${API}${yol}`, { ...secenekler, headers: basliklar });
}