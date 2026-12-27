# Portal UMADEMATS • v1.11

## O que foi verificado

Testes em Chromium automatizado com a compilação de produção do Next.js. Cada cenário abre um contexto novo. O WebGL foi desativado para testar o modo alternativo das correntes. Os números são amostras de laboratório com renderização por software. Eles não medem a GPU de celulares reais ou a experiência no Safari.

## Abertura da capa

No celular, o portal começa a carregar o MP4 de 860 kB durante a abertura do aplicativo e aproveita o mesmo elemento no card do Lidera. O vídeo fica mudo e pausado quando a aba está oculta ou quando o card assume a tela. Se houver erro de mídia, o portal tenta carregar mais uma vez. A imagem de capa de 16 kB cobre a espera. A partir de 768 px permanece a apresentação configurada no Admin.

Intervalo entre a inclusão da capa no documento e o evento de reprodução do vídeo, medido com MutationObserver e playing. Esse intervalo não inclui o carregamento inicial do site.

| Tela | Condição | Intervalo |
|---|---|---:|
| 320 × 568 | Normal | 61 ms |
| 390 × 844 | Normal | 90 ms |
| 390 × 844 | CPU 3× mais lenta, 400 kB/s e 120 ms de latência | 79 ms |

Essas medições foram feitas antes do último ajuste gráfico na loja. A rede limitada também atrasou a própria abertura do portal, o que deu mais tempo ao pré-carregamento. Na amostra de rede limitada, a capa apareceu após 8,87 s e o vídeo começou após 8,95 s desde a navegação.

- Bloqueio simulado de reprodução automática no celular. O vídeo iniciou após um toque.
- Movimento reduzido e economia de dados testados separadamente. Nos dois casos, foi exibida a capa estática sem requisição do MP4.
- As quatro imagens de Quem somos passaram de cerca de 6,4 MB para 463 kB no total, em WebP local. O banner personalizado do Admin continua tendo prioridade sobre o padrão.

## Rolagem

Amostras por configuração com rolagem programática de 1,8 s na abertura e 2,2 s em cada seção seguinte. Valores em quadros por segundo, calculados pela frequência de requestAnimationFrame. A medição representa a cadência de atualização da página, não a taxa do vídeo. A sequência não simula a inércia do dedo na tela.

| Tela | Abertura | Loja | Correntes | Quem somos |
|---|---:|---:|---:|---:|
| 390 × 844 | 51 | 49 | 51 | 28 |
| 1366 × 768 | 30 | 41 | 57 | 59 |
| 768 × 1024 | 33 | 12 | 10 | 43 |
| 412 × 915 com CPU 3× mais lenta | 16 | 18 | 22 | 25 |

Na rodada final, o vídeo iniciou 92 ms após a capa em 390 px e 986 ms depois em 412 px com CPU limitada. Nos dois celulares, o vídeo encaixou no card e voltou a tocar ao retornar ao topo. Todas as fotos carregaram e nenhuma largura apresentou rolagem horizontal indevida.

## Leitura dos resultados

A bola do pinball passou a usar transformações em navegadores compatíveis, evitando recalcular o layout a cada quadro. A faixa ondulada foi limitada a duas vezes a resolução CSS e o grão da galáxia dispensa a mistura de camadas. As medições são individuais e variam conforme a carga da máquina. Elas não demonstram um ganho causal para cada ajuste.

A fluidez ainda varia, especialmente com CPU limitada e no perfil de tablet, que registrou intervalos de até 383 ms na loja e nas correntes. Não há garantia de 60 quadros por segundo ou reprodução instantânea. Para confirmar o desempenho em produção, vale repetir com cache frio no Safari de um iPhone e no Chrome de um Android de entrada, medindo também a versão 3D com GPU ativa. Se o navegador bloquear o vídeo, a imagem de capa permanece disponível.
