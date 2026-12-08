<<<<<<< HEAD
# UrbanCheck

Aplicativo de cidadania para registrar problemas urbanos com fotografia e localização. A interface usa React, TypeScript e Tailwind CSS v4. O mesmo projeto roda no navegador e no Android com Capacitor 7.

**Não é necessário acessar as opções A ou B do portal da aula.** Esta implementação usa o exemplo UrbanCheck; o protótipo e o card individual do aluno não foram fornecidos. Os endereços e as ocorrências de demonstração são ilustrativos. O aplicativo não envia solicitações à prefeitura.

Na demonstração disponibilizada, abra **Ajuda > Arquivos do projeto** para baixar o código-fonte ou o APK de teste. O APK fornecido usa armazenamento local. Para enviar dados ao seu Supabase, configure as variáveis e gere um novo APK.

## Abrir no VS Code

1. Instale **Node.js 22 LTS** e Git. A versão mínima para o Vite incluído é Node 20.19.
2. No VS Code, use **Arquivo > Abrir Pasta** e selecione a pasta que contém `package.json`. Se recebeu um ZIP, extraia-o primeiro.
3. Abra **Terminal > Novo Terminal** e execute:

```sh
npm ci
npm run dev
```

4. Abra **o endereço “Local” impresso no terminal**, normalmente `http://localhost:5173`. Mantenha esse terminal aberto. Para parar, use `Ctrl+C`.

**Não abra `src/App.tsx` ou o `index.html` pelo Live Server.** O Vite é quem compila o JSX e o Tailwind. Não é necessário criar um `.env` para experimentar a demonstração.

Também estão incluídas tarefas do VS Code: depois de **Terminal > Executar Tarefa > UrbanCheck: instalar dependências**, use **F5 > UrbanCheck no navegador**. A configuração de depuração usa o Google Chrome; com outro navegador, abra o endereço Local normalmente.

## Testar sem credenciais

O primeiro acesso abre o painel de Ana Martins com seis ocorrências de exemplo. Imagens, fonte e ilustração estão no projeto; a página inicial não precisa de serviços externos. Apenas o mapa de ruas usa a internet (OpenStreetMap).

1. Clique em **Nova ocorrência**, use a câmera ou envie uma fotografia, preencha título, categoria e descrição.
2. Em **Continuar**, informe o endereço e selecione **Usar meu GPS**. As coordenadas e a precisão aparecem no formulário. Se a permissão for negada, é possível informar as coordenadas manualmente, sem simular uma leitura de GPS.
3. Opcionalmente, habilite **Notificar neste dispositivo ao salvar**. A solicitação de permissão ocorre somente a pedido do usuário.
4. Salve e abra o registro. **Editar ocorrência** permite mudar os dados, a fotografia e a situação; **Excluir** pede confirmação.
5. Use os filtros por situação, categoria, busca e ordenação. Em **Mapa**, clique em um ponto ou selecione um registro na lista.
6. No menu do perfil, use **Sair da conta** para testar login e cadastro. Uma nova conta local começa sem os registros da demonstração.

No modo local, os registros e as imagens ficam no IndexedDB do navegador. As senhas locais são derivadas com PBKDF2, salt aleatório e SHA-256. Essa alternativa de demonstração **não equivale a autenticação de produção**, não sincroniza entre dispositivos e não comprova o uso do Supabase. Limpar os dados do site remove o conteúdo local.

Consulte as [capturas da interface e o roteiro de verificação](docs/VERIFICACAO.md).

## Conectar o Supabase

1. Crie seu projeto Supabase. Em **Authentication > Sign In / Providers**, habilite **Email**. Se a confirmação de e-mail estiver ligada, o usuário precisa confirmar a mensagem antes de entrar.
2. No **SQL Editor**, execute todo o arquivo [`supabase/schema.sql`](supabase/schema.sql). Use um projeto novo ou confirme a compatibilidade com tabelas já existentes.
3. Na pasta raiz, copie `.env.example` para `.env.local`. No PowerShell: `Copy-Item .env.example .env.local`. No macOS/Linux: `cp .env.example .env.local`.
4. No painel **Connect** do projeto, copie a URL e a chave **publishable** para esse arquivo:

```dotenv
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=SUA_CHAVE_PUBLICA
VITE_SUPABASE_TABLE=ocorrencias
VITE_SUPABASE_BUCKET=ocorrencias-fotos
```

5. Reinicie `npm run dev`. Com a configuração preenchida, o aplicativo exige sessão do Supabase, sem fallback silencioso para dados locais. Cadastre-se, confirme o e-mail quando solicitado e entre. Configure a **Site URL** do projeto para o endereço do seu site na seção de URLs de autenticação; no Android, após confirmar o e-mail, volte ao aplicativo e entre com a senha.
6. Registre uma ocorrência. Veja a linha em **Table Editor > ocorrencias** e a imagem em **Storage > ocorrencias-fotos > UUID do usuário**.

**Nunca coloque `service_role`, uma chave secreta ou a senha do banco no aplicativo.** Variáveis `VITE_*` são públicas no bundle. O arquivo `.env.local` está ignorado pelo Git.

### Banco e fotografias

- A tabela utiliza `user_id`, protocolo gerado pelo banco, título, descrição, categoria, situação, endereço, latitude, longitude, URL pública, caminho do arquivo e timestamps.
- O RLS permite ler, criar, editar e excluir apenas registros do próprio usuário. Visitantes não têm acesso à tabela.
- O bucket possui leitura pública das fotos por URL, conforme o enunciado. Listagem e alteração de objetos são restritas pela pasta do usuário. **Quem conhece a URL pública pode ver a foto**, mesmo sem login. Não fotografe rostos, documentos ou placas.
- O formulário aceita JPG/PNG/WebP de até 10 MB, redimensiona e recodifica em JPEG, sem metadados EXIF. O bucket limita o resultado a 5 MB.
- No cadastro, o upload precede a gravação da linha. Se o banco rejeitar a escrita, o arquivo recém-enviado é removido. Ao trocar a imagem, a foto anterior é removida depois da atualização bem-sucedida. Ao excluir, o aplicativo também solicita a exclusão do objeto e informa eventuais falhas de limpeza.
- No modo Supabase, somente uma sessão de Auth permite abrir painel e mapa. As políticas no banco, e não a interface, garantem a autorização.

## Recursos do dispositivo

| Recurso | Android | Navegador |
| --- | --- | --- |
| Câmera | `@capacitor/camera`, câmera do sistema ou galeria | `getUserMedia`, prévia ao vivo, captura em canvas ou upload |
| Localização | `@capacitor/geolocation`, permissão em tempo de uso | API de geolocalização pelo plugin, com timeout e tratamento de recusa |
| Notificações | `@capacitor/local-notifications`, canal `ocorrencias` | Web Notifications quando disponíveis e autorizadas |

Regra adotada na ausência do card individual: **após uma gravação bem-sucedida, notificar a pessoa que optou pela confirmação no dispositivo**. Não há notificação de sucesso em caso de falha no banco. Sem permissão, a confirmação visual continua disponível no aplicativo.

O Android usa o aplicativo de câmera do sistema, sem salvar cópias na galeria e sem pedir acesso amplo ao armazenamento. GPS e notificações têm permissões declaradas em `android/app/src/main/AndroidManifest.xml`.

**Câmera e GPS no navegador exigem localhost ou HTTPS.** `http://192.168...` acessado pelo celular geralmente não é um contexto seguro. Para testar hardware, prefira o APK ou um endereço HTTPS. O navegador interno de uma plataforma de aula pode bloquear permissões; abra o aplicativo em uma aba própria.

## Gerar o APK

O projeto Android já está incluído. Para compilar localmente, instale Android Studio, **JDK 21**, SDK Platform 35 e as ferramentas de build do Android. Configure `JAVA_HOME` e `ANDROID_HOME` conforme sua instalação.

```sh
npm ci
npm run build
npx cap sync android
npx cap open android
```

No Android Studio, use **Build > Generate App Bundles or APKs > Generate APKs**. No terminal, na pasta `android`, execute `./gradlew assembleDebug` (macOS/Linux) ou `.\gradlew.bat assembleDebug` (Windows). O arquivo fica em `android/app/build/outputs/apk/debug/app-debug.apk`.

Ao mudar o código web ou `.env.local`, repita o build e o `cap sync`. Um APK de demonstração não recebe credenciais de nuvem depois de instalado: gere outro build com as variáveis corretas.

### GitHub Actions

O arquivo [`.github/workflows/android.yml`](.github/workflows/android.yml) verifica TypeScript, o SQL/RLS, os fluxos no navegador, compila a interface, sincroniza os plugins, executa `assembleDebug` e publica o APK como artefato. A esteira roda em pushes e pull requests para `main` e aceita execução manual.

1. Crie um repositório público na sua conta do GitHub. Não publique `.env.local`.
2. Em **Settings > Secrets and variables > Actions > Variables**, configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Se personalizou nomes, inclua `VITE_SUPABASE_TABLE` e `VITE_SUPABASE_BUCKET`. Sem variáveis, a esteira gera o modo demonstração.
3. No projeto com Git iniciado, adicione seu remoto e envie a branch. Substitua `SEU_USUARIO` e `SEU_REPOSITORIO` pelos seus dados:

```sh
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git push -u origin main
```

Se extraiu um ZIP sem a pasta `.git`, antes use `git init -b main`, `git add .` e `git commit -m "feat: adicionar UrbanCheck"`. Se já existe um remoto, confira `git remote -v` antes de alterá-lo.

4. Em **Actions > UrbanCheck Android APK**, abra uma execução bem-sucedida. Baixe **UrbanCheck-debug-APK** em **Artifacts**, extraia o ZIP e instale o APK no dispositivo de desenvolvimento. É um APK de debug para avaliação, não uma distribuição assinada para a Play Store.

Não há publicação automática em uma conta GitHub de terceiros. O envio e a disponibilização pública dependem das suas credenciais e permissões no repositório.

Para disponibilizar downloads no seu próprio site, após fazer commit execute `node scripts/package-delivery.mjs`. Isso exporta somente arquivos versionados, sem credenciais locais. Depois de gerar um APK **sem credenciais de nuvem**, `node scripts/package-delivery.mjs --demo-apk` inclui também esse APK. Faça o build web após gerar os downloads. A seção de downloads não aparece se os artefatos não estiverem disponíveis e não é exibida no aplicativo nativo. A pasta gerada `public/downloads` não faz parte do Git. Remova-a antes de compilar outro APK para não incorporar os pacotes de distribuição à aplicação nativa.

## Trabalho em equipe

Distribuam as sprints entre branches como `feat/autenticacao`, `feat/captura` e `feat/ocorrencias`. Façam commits pequenos e descritivos, abram pull requests para `main` e solicitem revisão de outro integrante. O template em `.github/pull_request_template.md` orienta as verificações. Não criem commits fictícios em nome de colegas.

## Adaptar o card individual

| Item do card | Onde ajustar |
| --- | --- |
| Tema, categorias e campos | `src/lib/types.ts`, `src/components/ReportForm.tsx`, `src/lib/seed.ts` e SQL |
| Nome da tabela | `VITE_SUPABASE_TABLE` e referências à tabela, sequência e políticas em `supabase/schema.sql` |
| Nome do bucket | `VITE_SUPABASE_BUCKET` e referências ao bucket e às políticas de Storage no SQL |
| Regra obrigatória de notificação | `src/lib/device.ts` e ação de salvar em `src/App.tsx` |
| Identidade visual | `src/index.css`, `src/components/UI.tsx`, `public/favicon.svg` e `public/images` |

## Testes

```sh
npx tsc --noEmit
node tests/schema.mjs
npx playwright install --with-deps chromium
npx playwright test
npm run build
```

Os testes de navegador usam um servidor isolado, sem Supabase, na porta 4174. Verificam listagem, filtros, busca, estados vazios, criação com foto e GPS, persistência, edição, exclusão, login, cadastro, rotas protegidas, câmera de teste, mapa, notificações internas e layout de celular. O teste SQL roda PostgreSQL local com PGlite e fixtures dos esquemas `auth` e `storage`, executa a migração duas vezes e valida o acesso entre duas contas. **Esses testes não substituem a validação no seu projeto Supabase e no seu Android físico.**

## Checklist para entregar

- [ ] Repositório público com o código, `supabase/schema.sql` e `.github/workflows/android.yml`.
- [ ] Os nomes da tabela e do bucket e a regra do aplicativo correspondem ao seu card individual.
- [ ] Execução do GitHub Actions concluída e APK baixado.
- [ ] Captura de tela do login, sem exibir senha.
- [ ] Captura do formulário do Android com fotografia própria e coordenadas reais, antes de registrar.
- [ ] Captura do Table Editor mostrando o registro, seu protocolo e as coordenadas.
- [ ] Captura do Storage mostrando o JPEG correspondente na pasta do usuário.
- [ ] Teste com uma segunda conta: ela não visualiza os registros da primeira.

As telas de demonstração não são comprovantes de gravação na nuvem. Oculte tokens, e-mails pessoais e a localização da sua residência nas evidências que publicar.

## Se não abrir

| Sintoma | Verificação |
| --- | --- |
| `package.json` não encontrado | Abra a pasta correta, não a pasta acima nem apenas `src`. |
| `npm` não reconhecido | Instale o Node e reabra completamente o VS Code. |
| `npm.ps1` bloqueado | No Windows use `npm.cmd ci` e `npm.cmd run dev` ou um terminal Prompt de Comando; não é preciso desativar as políticas do sistema. |
| Página branca com Live Server | Pare o Live Server e abra o endereço do **Vite**. |
| Porta 5173 ocupada | Use a porta mostrada no terminal ou `npm run dev -- --port 5174`. |
| Desenvolvimento em contêiner | Use `npm run dev -- --host 0.0.0.0` e encaminhe a porta na aba **Portas**. |
| Login falha na nuvem | Verifique o projeto, a chave pública, a confirmação de e-mail e se reiniciou o Vite. |
| Banco ou bucket não encontrado | Execute o SQL e confira a correspondência dos nomes nas variáveis. |
| GPS ou câmera recusados | Verifique HTTPS/localhost, permissões do navegador/aplicativo e o GPS do aparelho. |
| Ruas não aparecem no mapa | Os tiles do OpenStreetMap precisam de internet. A lista, os pontos e as coordenadas permanecem disponíveis. |

## Créditos visuais

Ilustração da cidade gerada para o UrbanCheck. Fotografias demonstrativas do Pexels: [pavimentação, Zülfü Demir](https://www.pexels.com/photo/damaged-asphalt-road-20518249/), [iluminação, Muhammed Hanefi](https://www.pexels.com/photo/street-lamp-at-dusk-with-a-scenic-sky-38086003/) e [limpeza urbana, Mike Bird](https://www.pexels.com/photo/a-pile-of-trash-in-an-urban-area-6316243/). Ícones Lucide, fonte DM Sans e cartografia OpenStreetMap com atribuição no mapa.
=======
# ProjetoFinal_18
>>>>>>> fb97f7b5da20230611d67b599310d72708eb0216
