# A4

Aplicação web para **professores criarem provas** de forma estruturada: cabeçalho configurável, questões em cards (objetiva, verdadeiro/falso, discursiva), equações em LaTeX, gabarito automático, versões embaralhadas e impressão em A4 (PDF pelo navegador).

Publicação: <https://diegodio.github.io/a4/>

> **Princípio central:** a prova é um documento JSON tipado (`src/domain/prova.ts`) e é a única fonte da verdade. Preview, PDF, gabarito e versões são derivados dele por funções puras.

## Situação

| Fase | Situação |
|---|---|
| 0 — Esqueleto (Vite + React + TS + Tailwind + shadcn, HashRouter, workflow de deploy) | ✅ pronto (publicação depende de configurar o Pages — ver abaixo) |
| 1 — MVP local (domínio + testes, editor, preview, impressão, gabarito, versões, `localStorage`) | ✅ pronto |
| 2 — Supabase (login PKCE, CRUD com RLS, Storage, importar do `localStorage`) | ⏳ a fazer |
| 3 — DOCX e banco de questões | ⏳ a fazer |
| 4 — IA (Edge Function + NVIDIA) | ⏳ a fazer |

## Como rodar localmente

Requisitos: Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173/a4/
npm test           # testes (Vitest) das funções de domínio
npm run build      # checagem de tipos + build de produção em dist/
```

Na fase 1 tudo fica salvo **no navegador** (`localStorage`). Não é preciso configurar `.env` ainda.

## Como usar (resumo)

- **Lista** (`#/`): criar, buscar, duplicar e apagar provas.
- **Cabeçalho:** sempre no formato do Colégio Newton Guimarães (tabela com logo, escola, Aluno/Nº, Data/Valor/Série, Nota, período, “AVALIAÇÃO DE <disciplina>” e Prof.).
  - Modelo **Newton Guimarães**: escola e logo fixos (logo em `public/cabecalhos/`).
  - Modelo **Personalizado**: mesmo formato, com escola e logo editáveis.
  - Data vazia sai como `___/___/___` para o aluno preencher.
- **Importar prova** (lista de provas): lê um PDF ou DOCX pronto e cria a prova no formato do A4. Reconhece “QUESTÃO 1”, “1)”, “1.”; valores “(0,5)”; alternativas “(a)”/“a)”; afirmações V/F “( )”; e dados do cabeçalho (disciplina, trimestre, professor, valor). PDFs em duas colunas são lidos coluna por coluna. As questões importadas ficam marcadas para revisão (a resposta correta não vem no arquivo). Limitações: `.doc` antigo não é lido no navegador (salve como .docx ou PDF); imagens e tabelas não são importadas; equações podem vir como texto simples.
- **Formulário:** tabela de fórmulas entre o cabeçalho e as questões (1–4 colunas; uma fórmula por linha dentro da célula).
- **Quadro de respostas:** tabela “Questão × Resposta” (opção logo abaixo do Formulário), com posição à escolha: no pé da última página, no pé da 1ª ou da 2ª página (as questões que não cabem antes continuam na página seguinte; se a prova for mais curta, vai ao pé da última), ou no começo, acima ou abaixo do formulário. Para ficar no pé da página, o app simula a paginação (A4, 267 mm úteis, questões sem quebra, 1 ou 2 colunas) e insere um espaço em branco antes do quadro.
- **Valor da questão** (Configurações de impressão): “(0,5 pontos)” ou “(0,5)”, à direita do enunciado ou logo após o número (“1. (0,5) …”).
- **Cards recolhíveis:** cada questão pode ser recolhida/expandida; há “Recolher todas / Expandir todas”.
- **Título da prova:** é só o nome na lista; não é impresso e pode ficar vazio (aparece como “Sem título”).
- **Editor** (`#/prova/:id`): três áreas — banco de questões (recolhível), cards de questão e a folha A4 ao vivo.
  - Cards: tipo, enunciado (Markdown + LaTeX com prévia), imagem (upload redimensionado ou URL), valor, alternativas com a correta marcada, afirmações V/F, linhas de resposta, resolução para o gabarito.
  - Reordenar: arrastar pela alça (mouse ou teclado: espaço + setas) ou botões ↑ ↓.
  - Folha ao vivo: mostrada em páginas A4 separadas (faixa “Página 2”, “Página 3”…), com a mesma divisão da impressão; clique seleciona a questão (e o card) e abre o menu flutuante, que fecha ao clicar fora ou com Esc; **duplo clique** (ou F2) edita o texto ali mesmo, mostrando o LaTeX cru; arrastar pela alça à esquerda reordena; o menu flutuante ajusta tipo, alternativa correta e valor.
  - Barra superior: título, status de salvamento, contador de pontos (verde quando bate com o “Valor total”, âmbar com ⚠ quando não), seletor de versões A/B/C, IA, configurações de impressão e menu Imprimir.
  - Salvamento automático ~1 s após cada alteração. Rascunhos inválidos são salvos; só a exportação é bloqueada.
- **Impressão** (`#/prova/:id/imprimir?versao=A&modo=aluno`): use “Imprimir / Salvar PDF” e escolha “Salvar como PDF”, papel A4, margens padrão, sem cabeçalhos e rodapés do navegador.

### Editor de texto e LaTeX

Enunciado, resolução, resposta esperada e instruções têm uma barra com **Negrito**, *Itálico*, listas e **Equação**. O botão Equação abre um painel com símbolos (fração, potência, índice, raiz, vetor, Δ, letras gregas, unidades…) e prévia, e insere o LaTeX no texto. Também dá para escrever direto:

- Na linha: `$v = \frac{\Delta s}{\Delta t}$`
- Em destaque: `$$F = m \cdot a$$` (numa linha própria)
- Também vale: `**negrito**`, `*itálico*`, listas com `- `.

### Versões

- A versão **A** é sempre a ordem original.
- B, C… embaralham as alternativas (e afirmações V/F) de cada questão que permitir e, se ligado, a ordem das questões.
- O embaralhamento é determinístico (PRNG mulberry32 com semente). A mesma semente sempre gera as mesmas versões; troque a semente nas configurações de impressão para gerar outro embaralhamento.

## Deploy no GitHub Pages

1. No GitHub: **Settings → Pages → Source: GitHub Actions**.
2. (Fase 2) **Settings → Secrets and variables → Actions**: criar `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Todo push na branch `main` roda `.github/workflows/deploy.yml`: instala dependências, roda os testes, faz o build e publica `dist/`.

O app usa `HashRouter` e `base: "/a4/"` (em `vite.config.ts`), então funciona em hospedagem estática sem regras de reescrita.

## Estrutura

```
src/
  domain/        schemas zod, rng, versoes, gabarito, validar, migrar, pontos (+ testes)
  lib/           queryClient, armazenamento seguro, redimensionamento de imagem, utils
  features/
    provas/      lista + repositório (interface; hoje localStorage) + hooks react-query
    editor/      página do editor, cards, folha ao vivo, autosave, operações puras
    impressao/   ProvaImpressa, folha de respostas, gabarito, página de impressão, CSS @page
    ia/          painel (fase 4)
    banco/       painel e página (fase 3)
    auth/        tela de login (fase 2)
  components/ui/ componentes shadcn/ui
supabase/        migrações e Edge Function (fases 2 e 4)
```

## Limitações conhecidas (fase 1)

- **Armazenamento local:** as provas ficam só neste navegador. Imagens são guardadas como data URL (base64), e o `localStorage` tem cerca de 5 MB; com muitas imagens aparece um aviso de “armazenamento cheio”. Isso se resolve na fase 2, com o Supabase Storage.
- **Rodapé:** a prova sai sem rodapé (sem “Página N”).
- ~~Rodapé ao imprimir todas as versões juntas~~ (removido): o Chrome não reinicia o contador de páginas entre versões, então nesse caso o rodapé mostra só “Versão X”. Imprimindo uma versão por vez, o rodapé mostra “Versão X — página N”. Os rodapés usam *margin boxes* do `@page`, que dependem de navegador recente (Chrome/Edge 131+); em navegadores antigos o rodapé não aparece.
- **Páginas na folha ao vivo:** a divisão em páginas é calculada a partir da altura de cada questão na tela; diferenças de fonte no computador de quem imprime podem mudar a quebra em casos-limite.
- **Cabeçalhos e rodapés do navegador** (data, título, URL): a página preenche as margens do `@page`, o que faz o Chrome/Edge omiti-los. Em outros navegadores, desmarque “Cabeçalhos e rodapés” na janela de impressão.
- **Fonte da folha:** fixa em Source Serif 4 (carregada do Google Fonts). Sem internet, cai para Georgia/Times.
- **DOCX, banco de questões, login e IA:** os botões e painéis já existem, mas mostram “em breve” até as fases correspondentes.

## Decisões e dependências

- Dependências seguem a seção 2 da especificação. Versões fixadas em linhas estáveis (React 18, Vite 6, TypeScript 5, Tailwind 3, zod 3).
- **Radix UI** (`@radix-ui/react-dialog`, `-dropdown-menu`, `-popover`, `-slot`) é a base dos componentes shadcn/ui usados (diálogo, painel lateral, menu, popover).
- **react-hook-form ainda não é usado:** o editor tem duas superfícies que alteram o mesmo JSON ao mesmo tempo (cards e edição direta na folha). Um formulário controlado pelo próprio documento (`useState` + operações puras em `features/editor/operacoes.ts`) mantém uma única fonte da verdade sem sincronizar dois estados. A validação usa os schemas zod de `src/domain` (`validarProva`), com mensagens em português exibidas em cada card. O react-hook-form fica reservado para formulários isolados (login e painel de IA, nas fases 2 e 4).
- **pdfjs-dist** e **mammoth** (fora da seção 2): necessários para ler PDF e DOCX no navegador na importação de provas. São carregados só quando o professor importa um arquivo (não pesam no carregamento normal).
- Não há editor rich-text: o enunciado é um `textarea` com prévia ao vivo (decisão de projeto).
- `zod`: a união discriminada não aceita schemas com `.refine`, então a regra “a resposta correta precisa ser uma das alternativas” é aplicada num `superRefine` no nível da prova (e também em `QuestaoObjetivaSchema`, exportado separadamente).
