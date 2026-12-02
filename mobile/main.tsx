import { createRoot } from "react-dom/client";
import PrototypeApp from "./PrototypeApp";

/**
 * Entrada do APK. As duas constantes abaixo são trocadas pelo esbuild em tempo
 * de build (scripts/android-config.mjs): o protótipo não embute URL nenhuma.
 */
declare const __SUPABASE_URL__: string;
declare const __DEMO_MODE__: boolean;

createRoot(document.getElementById("root")!).render(
  <PrototypeApp
    mode={__DEMO_MODE__ ? "demo" : "connected"}
    supabaseUrl={__SUPABASE_URL__}
  />,
);
