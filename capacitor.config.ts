import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "dev.adrfeitosa.exilio",
  appName: "Exílio",
  webDir: "dist",
  server: {
    androidScheme: "https"
  },
  plugins: {
    CapacitorHttp: {
      // Usa pilha HTTP nativa do Android (Java/Kotlin): chamadas diretas para API oficial GGG e poe.ninja sem CORS!
      enabled: true
    },
    CapacitorUpdater: {
      // Modo self-hosted via GitHub Pages (ota-manifest.json + exilio-bundle.zip), sem nuvem paga externa
      autoUpdate: false,
      resetWhenUpdate: true,
      autoDeleteFailed: true,
      autoDeletePrevious: true,
      appReadyTimeout: 10000
    }
  },
  android: {
    backgroundColor: "#0a0d14",
    allowMixedContent: false
  }
};

export default config;
