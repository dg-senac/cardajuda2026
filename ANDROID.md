# Carda Ajuda — APK de apresentação

O APK gerado pelo GitHub Actions é um **protótipo de demonstração**. Funciona sem servidor ou internet, com dados fictícios em memória: as alterações são perdidas ao fechar ou recarregar o app. Não use para dados pessoais reais, diagnóstico ou decisões clínicas. O arquivo é um APK **debug**, não uma versão de produção.

## Baixar pelo GitHub

1. Abra o repositório no GitHub e selecione **Actions → Gerar APK Android**.
2. Escolha uma execução concluída com sucesso para a branch desejada. Um push inicia o workflow automaticamente; também é possível usar **Run workflow** (disponível após o workflow existir na branch padrão) e selecionar a branch.
3. Em **Artifacts**, baixe `Carda-Ajuda-Android-debug`, descompacte e instale `app-debug.apk` no Android. Pode ser necessário permitir a instalação de aplicativos dessa origem. Os artifacts expiram conforme a política do repositório e exigem acesso à execução.

## Compilação local

Com Node.js 22, Java 21 e Android SDK instalados:

```sh
npm ci
npm run mobile:build
node scripts/android-build.mjs
```

O resultado fica em `android/app/build/outputs/apk/debug/app-debug.apk`. Não configure `MOBILE_SUPABASE_URL` para o modo demonstrativo. A interface local é empacotada pelo Capacitor; não é necessário configurar banco para o APK do workflow.

O código também conserva um modo conectado opcional para desenvolvimento, ativado pela variável pública `MOBILE_SUPABASE_URL` durante o build. Ele depende da Edge Function e de uma configuração segura do Supabase, e **não é o APK de apresentação**. Não coloque credenciais no APK e não utilize um banco real sem revisão de segurança e homologação.
