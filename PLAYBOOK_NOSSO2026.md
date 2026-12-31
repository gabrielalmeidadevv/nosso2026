# Playbook Nosso 2026 — O que Funcionou para Vender no Mesmo Dia

> Documento gerado em **31/12/2026 às 14h46 (-03)** com base nos resultados reais do lançamento do **Nosso 2026** (`https://nosso2026.timbas.app`). Serve como manual reutilizável para próximas datas sazonais (**Dia dos Namorados, Dia das Mães, Dia dos Pais, Aniversários, Natal e Virada 2027→2028**).

---

## 1. Placar Financeiro Parcial (31/12/2026 às 14h46)

| Canal / Item | Gasto Efetivo até 14h46 | Cliques / Visitas | Compras Atribuídas | Retorno Líquido |
| :--- | :---: | :---: | :---: | :---: |
| **Meta Ads (`Nosso 2026 - Virada R$10`)** | R$ 41,64 | 23 cliques (CPC R$ 1,81 / CTR 1,98%) | 3 | — |
| **TikTok Promover (`Pedido 7725480989140534023`)** | R$ 4,67 | 25 cliques / 19 visitas (CPC R$ 0,18) | 1 *(estimada: 4ª venda Stripe)* | — |
| **Total Nosso 2026 (Anúncios rodando)** | **R$ 46,31** | **48 cliques** | **4 vendas** | **R$ 39,52 líquidos** (R$ 40,00 brutos) |

* **Taxa Stripe Pix:** apenas **R$ 0,12 por venda** (1,2% → R$ 9,88 líquidos em cada R$ 10,00).
* **Conversão do checkout:** **4 de 4 checkouts pagos no Pix (100% de conversão no pagamento, média de ~1 minuto entre abrir e pagar)** e **recompra espontânea** (mesmo cliente fez 2 páginas seguidas em 28 minutos!).
* **Saldo pré-pago ainda rodando hoje (31/12):** **R$ 48,03** no Meta Ads + **R$ 25,33** no TikTok Promover (**R$ 73,36** restantes para a tarde/noite da virada).
* **Custo anterior de validação (RetroZap, pausado):** R$ 21,60 no Meta Ads (0 vendas externas — principal aprendizado abaixo).

---

## 2. As 8 Coisas que Fizemos Certo (Fórmula Replicável)

### 1) Eliminar 100% da Fricção na Entrada (O Pivô Decisivo)
* **O que falhou antes (RetroZap):** pedir para alguém no Instagram Reels sair do app, ir no WhatsApp, exportar conversa `.zip`, salvar no Google Drive e voltar ao site causou **100% de abandono** (`41 cliques → 0 criações externas`).
* **O que funcionou (Nosso 2026):** subir **1 a 8 fotos direto da galeria do celular dentro do navegador** e ver a prévia animada pronta em **30 segundos**, sem login, sem cadastro e sem baixar app.

### 2) Landing Page de Alto Impacto + Prévia Grátis Antes de Pagar
* **Erro inicial:** jogar um formulário bege/branco direto na cara do visitante frio.
* **Virada:** Hero escuro estilo cinema com chamada emocional (*"Faça quem você ama se emocionar nesta virada"*), ancoragem de preço (`De R$ 29,90 por R$ 10 no Pix`) e um **iPhone ao vivo rodando o Motion Design 2D em tempo real** com botões de tema (`Amor`, `Família`, `Amigos`, `Virada`) + trilha sonora clicável antes mesmo de rolar a página.
* **Regra de ouro:** a pessoa precisa **se apaixonar pela própria prévia pronta** antes de ver o botão de pagar R$ 10.

### 3) Velocidade Extrema no 4G (Destravou as Vendas!)
* **Gargalo descoberto:** 6 fotos de exemplo + logo estavam somando **4,8 MB** (quase 1 MB cada!) e a home montava 2 players ao mesmo tempo — no navegador interno do Instagram no 4G, as pessoas fechavam antes de disparar o Pixel.
* **Solução que virou o jogo:** comprimir todas as imagens de exemplo para **JPEGs progressivos (`760px`, ~790 KB no total — 6x mais leve)**, remover 9,8 MB de mídia morta e usar `IntersectionObserver` para só montar o 2º player quando o usuário rola até o criador. **As 4 vendas saíram imediatamente depois dessa otimização!**

### 4) Criativos em Vídeo com Voz Neural Brasileira + Legendas Dinâmicas + Gancho no Segundo 0
* **Vídeos só com música:** CTR inicial ~1,5% e menos retenção no Reels/TikTok.
* **Vídeos com Voz Neural (`edge-tts`: `pt-BR-FranciscaNeural` e `pt-BR-AntonioNeural`) + música suavizada em 18% + legendas palavra por palavra na zona segura:**
  * **Gancho 1 (Voz Feminina):** *"Para de mandar só Feliz Ano Novo no WhatsApp! Olha a surpresa que eu fiz pro meu amor em trinta segundos..."* → converteu no Meta Ads e puxou **R$ 0,18/clique no TikTok Promover**!
  * **Gancho 2 (Voz Masculina POV):** *"Esqueceu de comprar presente de Ano Novo? Calma que eu te salvo!"* → converteu no Meta Ads logo após entrar no ar!
* **Regra no Meta Ads:** sempre deixar **`Retoques de vídeo = Desativado`** para evitar cortes automáticos bugados da Meta.

### 5) TikTok Promover vs. TikTok Ads Manager
* Evitar a burocracia do TikTok Ads Manager (`nb_register`) na hora de validar rápido: publicar o vídeo no **TikTok Studio** e usar **Mais → Ferramentas → Promover publicação → Obter vendas → Mais visitas engajadas** pagando no Pix.
* Resultado: **R$ 0,18 por clique** no TikTok vs. **R$ 1,54–R$ 1,81** no Meta Ads (**~8x a 10x mais barato por clique!**).

### 6) Produto que Encanta de Verdade (Motion Design 2D Real + Página Bento Emocional)
* **Motion Design 2D real em Remotion (`remotion` + `@remotion/player` + `@remotion/renderer`):** 5 estilos completos randomizados (*Editorial Polaroid*, *Wrapped Dinâmico*, *Cinema Romance*, *Vogue & Destaques*, *Órbita 3D & Luxo*), 10 módulos de animação, 15 segundos em 24fps (tamanho exato de 1 Story).
* **Página Surpresa estilo Apple Music / Spotify Bento (sem poluição visual):**
  * Fundo aurora limpo + partículas sutis
  * Player de música estilo Spotify com barra clicável
  * **Carta Secreta para 2027** que desdobra com confete
  * Contador em tempo real + marcos calculados automaticamente (*dias, horas, fins de semana*)
  * Botão interativo de reação (*Enviar carinho / Brindar / Soltar fogos*)
  * Galeria *Capítulos de 2026* com legendas poéticas + Lightbox

### 7) Arquitetura Zero-Storage + Renderização Assíncrona em VPS de 1 vCPU
* **Privacidade e custo zero de disco:** criação, prévia e MP4 baixado ficam salvos no **`IndexedDB` do navegador do próprio cliente** (0 bytes de prévia no servidor).
* **Download de MP4 à prova de timeout Cloudflare 524:**
  * `POST /api/render-video` cria job assíncrono em <50ms (validado por token HMAC sem banco).
  * `GET /api/render-video?jobId=...` devolve o `%` real de renderização a cada 1,8s.
  * `GET /api/render-video?jobId=...&download=1` devolve o MP4 com `Content-Length` explícito e **apaga o arquivo temporário imediatamente** (`CLEANUP_HTTP=404`).
* **Ajustes obrigatórios para Remotion rodar em Docker (1 vCPU):**
  * `node:22-bookworm-slim` + `chromium` + `ffmpeg`
  * Criar `$HOME`, `XDG_CONFIG_HOME` e `XDG_CACHE_HOME` graváveis para o usuário `nextjs` (evita erro `chrome_crashpad_handler: --database is required`)
  * `concurrency: 1`, `scale: 0.75` (`540×960`), `24fps` (360 frames = 15s), `gl: null`, `imageFormat: "jpeg"`, `x264Preset: "ultrafast"` → caiu de **224s para 51s** com **0 erros** em produção!

### 8) Blindagem Jurídica, Confiança e Suporte (CDC Art. 49)
* Página dedicada **`/suporte`** (`https://nosso2026.timbas.app/suporte`) + API `/api/orders`:
  * Cliente consulta o próprio histórico pelo e-mail usado no Pix/Cartão da Stripe
  * Link direto do **recibo oficial da Stripe**
  * Botão automático de **Cancelamento e Reembolso Integral em 7 dias (CDC)** pela API oficial da Stripe
  * E-mail de suporte humano (`gabriel-pontes09@hotmail.com`) visível no header, rodapé, paywall, modal pós-compra e descrição do checkout Stripe.

---

## 3. Como Escalar e Replicar nas Próximas Datas (Para Lucrar de Verdade!)

1. **Subir o ticket médio (maior alavanca de lucro!):**
   * A R$ 10,00 cada venda dá R$ 9,88 líquidos (margem apertada para pagar tráfego frio).
   * Na próxima campanha ou já nos próximos testes, usar **2 planos** no checkout:
     * **Básico (R$ 12,90):** Página Surpresa + Música + Contador + Link
     * **Completo (R$ 19,90 — "Mais escolhido"):** Tudo + Vídeo Motion Design 2D em HD + QR Code + Carta Secreta
   * Com o mesmo custo por clique, o ticket médio sobe para **R$ 17–19**, dobrando o ROAS!
2. **Datas de Ouro no Brasil (mesmo código, só trocar o tema e copy):**
   * **Fevereiro/Março:** Carnaval / Volta às Aulas / Dia da Mulher (08/03)
   * **Maio:** **Dia das Mães** (ticket de R$ 19,90–29,90 vende MUITO!)
   * **Junho:** **Dia dos Namorados (12/06)** — **A MAIOR DATA DO ANO para esse produto!**
   * **Agosto:** Dia dos Pais
   * **Ano todo (Evergreen):** Aniversário de Namoro / Casamento / Amizade (*"Surpresa de Aniversário em 30 segundos"*)
3. **Checklist de lançamento rápido em 1 dia:**
   * Adaptar título, tema e 6 fotos candid com Nano Banana (sempre comprimidas <150 KB cada!)
   * Gerar 2 vídeos 1080×1920 com voz neural brasileira (`FranciscaNeural` + `AntonioNeural`) + legendas sincronizadas no Remotion
   * Postar no TikTok Studio + ativar **TikTok Promover** (R$ 24–30/dia) + **Meta Ads** (`Retoques de vídeo = Desativado`)
   * Ativar notificação de venda no app **Stripe Dashboard** no celular!
