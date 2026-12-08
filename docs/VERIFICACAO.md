# Verificação do UrbanCheck

## Prévia da interface

Estas são capturas do aplicativo em execução **no modo local de demonstração**. A fotografia do formulário e suas coordenadas pertencem ao registro ilustrativo. Não são comprovantes de captura por GPS físico ou de persistência no Supabase.

- [Painel com registros e filtros](demonstracao/painel.jpg)
- [Login local](demonstracao/login.jpg)
- [Formulário com fotografia e coordenadas](demonstracao/formulario.jpg)

## Verificado localmente

- `npx tsc --noEmit`: validação de tipos do código React e dos adaptadores.
- `npm run build`: geração da aplicação para distribuição.
- `npx playwright test`: cinco cenários de ponta a ponta no Chromium, com dados isolados.
- `node tests/schema.mjs`: execução repetida da migração, CRUD, isolamento RLS entre dois usuários e restrições de Storage em PostgreSQL local.
- `npx cap sync android`: descoberta dos plugins Camera, Geolocation e LocalNotifications.
- `./gradlew assembleDebug`: compilação local de um APK de demonstração, usando JDK 21 e Android SDK 35.
- Layout nas larguras de 320, 360, 390, 650, 660, 768, 1024, 1280 e 1440 pixels.

## Validação que depende do aluno

1. Comparar o tema, os campos, os nomes e a regra de notificação com o card individual da aula.
2. Criar o projeto Supabase, executar o SQL e configurar somente as credenciais públicas.
3. Testar cadastro, confirmação, login e CRUD com uma conta real. Confirmar a linha gravada e o arquivo no bucket. Testar o isolamento com outra conta.
4. Em um Android físico, confirmar a câmera, o GPS e a notificação após o salvamento. Verificar também a experiência quando a permissão é recusada.
5. Fazer push ao repositório público da equipe e conferir a execução do workflow e seu artefato.

O projeto não contém credenciais de terceiros, screenshots fabricados do Supabase nem um link fictício de repositório.