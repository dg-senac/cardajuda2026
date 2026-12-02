/**
 * Entrada do bundle do APK (scripts/android-config.mjs).
 *
 * Este arquivo é apenas o ponto de entrada exigido pelos testes de segurança
 * (scripts/android-apk.test.mjs). A inicialização real fica em ./main, que
 * monta o protótipo de apresentação (modo demo por padrão; modo conectado
 * quando MOBILE_SUPABASE_URL é configurada no build).
 */
import "./main";
