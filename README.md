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

O acesso Google usa o perfil do Supabase. A opção Login UMADEMATS exige uma senha nova em `PORTAL_LIDERA_PASSWORD`, lida somente no servidor. Sem essa variável o acesso com senha fica indisponível. Não reutilize a senha pública do projeto antigo. Esse acesso temporário mostra somente orientações publicadas e não cadastra um perfil. Ao recarregar a tela, será preciso entrar novamente. A proteção dos dados no Supabase depende das políticas RLS.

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
