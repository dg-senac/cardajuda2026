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

## APK conectado ao Supabase (ainda não operacional)

No GitHub Actions, **Run workflow → modo: conectado** seleciona o projeto `wogpnfjpcngwjfocmpvy`. As execuções por push continuam em modo demonstrativo; não existe sincronização automática de dados de demonstração com o banco. O workflow verifica se a função responde antes de compilar, mas isso não garante que o banco, permissões e operações estejam corretos.

Na inspeção de 02/12/2026, o projeto estava ativo, porém não havia função `mobile-api`. Após autorização do responsável, a migração foi aplicada e criou as tabelas `mobile_private`; os grants e o RLS das tabelas foram verificados. A função precisa ser publicada com `verify_jwt = false` (autenticação própria da aplicação), e deve possuir um segredo de conexão `DATABASE_URL` somente no ambiente da função. Para outros projetos, revise `supabase/preflight.sql` e a migração `supabase/migrations/20261015_mobile_boundary.sql`: ela altera permissões e padrões de acesso e pode afetar outros clientes do banco. Faça backup, avalie os grants, views e RPCs, e autorize a mudança antes de aplicá-la. Médicos precisam de aprovação individual conforme `supabase/03_aprovar_medico.sql`.

Depois de preparar o banco e o segredo com segurança, publique a função pelo workflow `Publicar API Supabase` e homologue login, isolamento entre contas, gravação e leitura dos dados com contas de teste. Esse workflow aponta explicitamente para o projeto `wogpnfjpcngwjfocmpvy` e requer o secret `SUPABASE_ACCESS_TOKEN` no GitHub; não é necessário configurar `SUPABASE_PROJECT_REF` como variável. Uma resposta OPTIONS bem-sucedida não substitui esses testes. Não coloque segredos no Git, no APK ou no chat.
