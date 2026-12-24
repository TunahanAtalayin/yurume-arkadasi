// Uygulamanın dış kabuğu: giriş yapılmış mı diye bakıp hangi ekranın açılacağını seçer.
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { GirisEkrani } from '@/components/giris-ekrani';
import { AuthProvider, useAuth } from '@/lib/auth';

// Açılış ekranı hazır olmadan kapanmasın.
SplashScreen.preventAutoHideAsync();

// Giriş yapan sekmeleri, yapmayan giriş formunu görür.
function Icerik() {
  const { yukleniyor, kullanici } = useAuth();
  // Telefonda kayıtlı giriş okunurken boş kalır.
  if (yukleniyor) return null;
  return kullanici ? <AppTabs /> : <GirisEkrani />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      {/* Giriş bilgisi içerideki bütün ekranlara buradan dağıtılır. */}
      <AuthProvider>
        <Icerik />
      </AuthProvider>
    </ThemeProvider>
  );
}