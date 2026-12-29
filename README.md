# Portal UMADEMATS 2027

Portal em Next.js com a página inicial, a loja, o Lidera e a leitura bíblica. O histórico deste projeto é independente do repositório anterior.

## Desenvolvimento

Use Node.js 22 ou 24. Execute `npm ci` e `npm run dev`. Abra http://localhost:3000. Para produção, execute `npm run build` e `npm start`.

## Configuração

Para /admin e /estoque, consulte portal_admin_password no Supabase Vault (mínimo de 12 caracteres). A migração portal_admin_vault_session gera a senha inicial. Alterá-la invalida as sessões. Mantenha PORTAL_PRESENCE_PASSWORD no servidor para o contador de presença.

O cliente em `lib/supabaseClient.ts` mantém a URL e a chave pública anônima do Supabase original. O banco é compartilhado com o portal anterior. As políticas RLS em `supabase/migrations` verificam a sessão administrativa no banco. Os dois painéis usam `/api/admin-session` do portal 2027. O domínio antigo encaminha essa rota para `https://testenovaumademats.vercel.app` pelo `vercel.json` de `ladingpageumademats`. Se mudar o domínio ou o contrato da API, atualize os dois projetos e teste login, consultas e saída em ambos. Autorize a nova URL de retorno no Supabase para o login Google.

## Prévias

- `/mobile.html` e `/desktop.html` abrem a página inicial.
- `/loja-mobile.html` e `/loja-desktop.html` abrem a loja. As imagens 6 e 7 são versões provisórias das camisetas.
- `/previa-lidera` redireciona para `/lideraumademats`. As prévias usam a autenticação do portal e apenas as orientações publicadas no Supabase.

## Lidera

A partir da v1.33, /api/lidera consulta a função lidera-catalogo. O login Google exige uma sessão validada pelo Supabase e um cadastro em lidera_logins. Não há aprovação manual de líderes. A senha compartilhada usa um verificador bcrypt privado no banco e dá acesso temporário, sem criar perfil. Ao recarregar, entre novamente. Os arquivos internos recebem URLs assinadas por duas horas. Links externos seguem as permissões do provedor.

Para configurar outro ambiente, aplique lidera_access, cadastre um verificador bcrypt 2a com custo 11 ou maior em portal_private.lidera_access (coluna verifier, linha singleton) por um canal de administração seguro e publique lidera-catalogo. Nunca versionar o verificador ou a senha. A função verifica as credenciais internamente e precisa aceitar requisições sem JWT para o login por senha. Valide o catálogo na aplicação antes de aplicar lidera_catalog_private e atualizar lidera-arquivo. A função de arquivos continua atendendo o Admin com uma sessão válida.


### Retorno do Google no Lidera

Em Supabase → Authentication → URL Configuration → Redirect URLs, autorize a rota exata de cada domínio de produção, incluindo `https://testenovaumademats.vercel.app/lideraumademats`. O portal solicita a origem atual seguida de `/lideraumademats`. Se a URL não estiver autorizada, o Supabase pode redirecionar para o Site URL padrão, inclusive localhost. Preserve os demais retornos do projeto compartilhado. O fluxo PKCE exige concluir o acesso no mesmo navegador. Para validar, abra a rota em uma janela privada, entre com o Google e verifique o cadastro ou a biblioteca e a remoção do código da barra de endereço.

## Games Umademats

O card acessa `/games`, que o Next.js serve a partir de `public/games/index.html`.
O código de RunnerMats e FlappyMats veio de [Jogo-Mascote](https://github.com/mblarson/Jogo-Mascote/tree/288c6c615b6c573cf814e6c3bcad166764f64ec0).
A manutenção é feita diretamente neste projeto, sem submódulo ou segundo deploy.
Use os mesmos comandos do portal (`npm run dev` ou `npm run build` e `npm start`).

- `public/games/game.js` contém a lógica dos dois modos e o acesso ao ranking.
- `index.html` e `game.css` nessa pasta controlam as telas e os estilos.
- `manifest.json` e `sw.js` mantêm a instalação e o cache restritos ao jogo.
  Ao adicionar recursos offline, atualize a lista de arquivos e a versão do cache.
- Os rankings começaram vazios no Supabase do Portal Umademats. A migração em
  `supabase/migrations` define a tabela privada `umademats_games.scores` e as
  funções `games_top10` e `games_submit`. Os modos `runner` e `flappy` têm
  classificações separadas. O jogo mostra os três melhores e envia resultados
  que podem entrar no top 10. O servidor valida os campos e a nota de corte,
  mas a pontuação é calculada no navegador.
- Sem conexão, o recorde é local e as partidas offline não são sincronizadas.

## Jornada Bíblica integrada · v1.22

Os dois atalhos abrem `/jornadabiblica`. O código em `jornada/` veio do commit `ae50584` de mblarson/JORNADABIBLICA. O portal gera `public/jornadabiblica/` antes de iniciar o Next ou compilar para produção. Após editar o jogo durante o desenvolvimento, rode `npm run build:jornada` e atualize a página.

O jogo mantém o projeto Supabase, o usuário Google, as tabelas `jb_profiles` e `jb_worlds` e os identificadores originais de capítulos. A sessão PKCE é separada do Lidera. O retorno autorizado em `/lideraumademats` encaminha a resposta à Jornada quando há um login do jogo pendente na mesma aba. A configuração do navegador usa somente a chave publicável, com acesso protegido por RLS.

O endereço antigo tem armazenamento local próprio. Para transferir leituras pendentes, abra o jogo antigo no dispositivo original com internet, entre com a mesma conta, importe as leituras locais se necessário e aguarde “Sincronizado”. Depois entre no portal com essa conta.

Para validar, rode `npm ci --prefix jornada` e `npm test --prefix jornada`. Com o portal rodando em localhost:3000 e Chromium instalado em /usr/bin/chromium, rode `npm run test:login --prefix jornada` (ou defina TEST_ORIGIN para outra porta). O teste simula a autenticação e o banco. Os scripts SQL da Jornada são usados no banco temporário dos testes. Não reaplique migrações em produção.

Para reverter esta integração, reimplante a tag `v1.21.4` do portal. O banco permanece o mesmo.
