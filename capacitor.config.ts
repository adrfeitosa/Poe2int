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
    }
  },
  android: {
    backgroundColor: "#0a0d14",
    allowMixedContent: false
  }
};

export default config;
