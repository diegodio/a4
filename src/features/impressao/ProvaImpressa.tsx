import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { alturaUsadaUltimaPagina, blocosAtePagina, espacoAntesDoQuadro, FOLGA } from "./paginacao";
import { cn } from "@/lib/utils";
import type { Cabecalho, Prova, Questao } from "@/domain/prova";
import type { VersaoProva } from "@/domain/versoes";
import { letraAlternativa } from "@/domain/letras";
import { fmtData, fmtNumero } from "@/domain/formato";
import { resolverCabecalho } from "@/domain/cabecalhos";
import { TextoEditavel } from "./TextoEditavel";
import { Markdown } from "@/components/Markdown";
import "./impressao.css";

export type CampoCabecalhoTexto = "escola" | "professor" | "disciplina" | "turma" | "instrucoes";

export type AlvoTexto =
  | { tipo: "titulo" }
  | { tipo: "cabecalho"; campo: CampoCabecalhoTexto }
  | { tipo: "enunciado"; questaoId: string }
  | { tipo: "alternativa"; questaoId: string; itemId: string }
  | { tipo: "afirmacao"; questaoId: string; itemId: string };

export interface InteracaoFolha {
  /** Edição inline habilitada (só na versão A). */
  editavel: boolean;
  editarTexto: (alvo: AlvoTexto, valor: string) => void;
  /** Envolve cada questão (seleção, arrastar, menu flutuante). */
  envolverQuestao?: (questao: Questao, numero: number, conteudo: ReactNode) => ReactNode;
  /** Envolve a lista de questões (contexto de arrastar). */
  envolverLista?: (conteudo: ReactNode) => ReactNode;
}

interface Props {
  prova: Prova;
  versao: VersaoProva;
  interacao?: InteracaoFolha;
  /** Força a folha de respostas mesmo se desligada (ou esconde passando false). */
  folhaRespostas?: boolean;
}

function pts(v: number) {
  return `${fmtNumero(v)} ${v === 1 ? "ponto" : "pontos"}`;
}

/** Resolve o caminho do logo: presets ficam em public/ (relativos à base do app). */
export function urlLogo(logo: string | undefined): string | undefined {
  if (!logo) return undefined;
  return /^(https?:|data:|blob:)/.test(logo) ? logo : `${import.meta.env.BASE_URL}${logo}`;
}

/**
 * Cabeçalho no formato do Colégio Newton Guimarães (tabela 3 × 2), usado por todos os modelos.
 * No modelo "newton" a escola e o logo são fixos; no "personalizado" vêm dos campos.
 */
function CabecalhoImpresso({ prova, versao, interacao }: Props) {
  const c: Cabecalho = prova.cabecalho;
  const cab = resolverCabecalho(c);
  const ed = interacao?.editavel ?? false;
  const txt = (campo: CampoCabecalhoTexto, rotulo: string) => (
    <TextoEditavel
      inline
      valor={c[campo]}
      editavel={ed}
      rotulo={rotulo}
      vazio={`[${rotulo.toLowerCase()}]`}
      onSalvar={(v) => interacao?.editarTexto({ tipo: "cabecalho", campo }, v)}
    />
  );
  const multiplas = prova.impressao.numeroVersoes > 1;
  const logo = urlLogo(cab.logo);
  return (
    <header className="folha-cabecalho">
      <table className="cab-tabela">
        <colgroup>
          <col className="cab-col-lado" />
          <col />
          <col className="cab-col-lado" />
        </colgroup>
        <tbody>
          <tr className="cab-linha1">
            <td className="cab-logo">{logo && <img src={logo} alt="Logo da escola" />}</td>
            <td className="cab-centro">
              <div className="cab-escola">{cab.fixo ? cab.escola : txt("escola", "Escola")}</div>
              {(c.camposAluno.nome || c.camposAluno.numero) &&
                Array.from({ length: c.alunos === 2 ? 2 : 1 }, (_, i) => (
                <div className="cab-aluno" key={i}>
                  {c.camposAluno.nome && (
                    <>
                      <span>Aluno:</span>
                      <span className="folha-linha" />
                    </>
                  )}
                  {c.camposAluno.numero && (
                    <>
                      <span>Nº.</span>
                      <span className="folha-linha cab-linha-curta" />
                    </>
                  )}
                </div>
                ))}
              <div className="cab-dados">
                <span>Data {c.data ? fmtData(c.data) : "___/___/___"}</span>
                <span>Valor: {c.valorTotal !== undefined ? fmtNumero(c.valorTotal) : ""}</span>
                <span>Série: {txt("turma", "Série")}</span>
              </div>
            </td>
            <td className="cab-nota">
              <div className="cab-nota-rotulo">Nota</div>
              {multiplas && <div className="cab-versao">Versão {versao.letra}</div>}
            </td>
          </tr>
          <tr className="cab-linha2">
            <td className="cab-periodo">{c.periodo}</td>
            <td className="cab-avaliacao">{c.tipoAvaliacao ?? "Avaliação"} DE {txt("disciplina", "Disciplina")}</td>
            <td className="cab-prof">{c.professora ? "Prof.ª" : "Prof."} {txt("professor", "Professor")}</td>
          </tr>
        </tbody>
      </table>
      {(ed || c.instrucoes.trim()) && (
        <div className="folha-instrucoes">
          <TextoEditavel
            valor={c.instrucoes}
            editavel={ed}
            rotulo="Instruções"
            vazio="[instruções — opcional]"
            onSalvar={(v) => interacao?.editarTexto({ tipo: "cabecalho", campo: "instrucoes" }, v)}
          />
        </div>
      )}
    </header>
  );
}

export interface EstiloValor {
  formato: "extenso" | "curto";
  posicao: "direita" | "antes";
}

export function textoValor(v: number, formato: EstiloValor["formato"]) {
  return formato === "curto" ? `(${fmtNumero(v)})` : `(${pts(v)})`;
}

export function QuestaoImpressa({
  questao: q,
  numero,
  interacao,
  estiloValor = { formato: "extenso", posicao: "direita" },
}: {
  questao: Questao;
  numero: number;
  interacao?: InteracaoFolha;
  estiloValor?: EstiloValor;
}) {
  const ed = interacao?.editavel ?? false;
  const antes = estiloValor.posicao === "antes";
  const valor = textoValor(q.valor, estiloValor.formato);
  return (
    <div className="folha-questao-corpo">
      <div className="folha-enunciado">
        <span className="folha-numero">{numero}.</span>
        <div className={antes ? "folha-enunciado-texto valor-antes" : "folha-enunciado-texto"}>
          {antes && <span className="folha-valor-antes">{valor} </span>}
          <TextoEditavel
            valor={q.enunciado}
            editavel={ed}
            rotulo={`Enunciado da questão ${numero}`}
            vazio="[enunciado]"
            onSalvar={(v) => interacao?.editarTexto({ tipo: "enunciado", questaoId: q.id }, v)}
          />
        </div>
        {!antes && <span className="folha-valor">{valor}</span>}
      </div>
      {q.imagem?.url && (
        <figure className="folha-figura">
          <img src={q.imagem.url} alt={q.imagem.legenda || `Imagem da questão ${numero}`} style={{ width: `${q.imagem.larguraPct}%` }} />
          {q.imagem.legenda && <figcaption>{q.imagem.legenda}</figcaption>}
        </figure>
      )}
      {q.tipo === "objetiva" && (
        <ol className="folha-alternativas">
          {q.alternativas.map((a, i) => (
            <li key={a.id}>
              <span className="folha-letra">{letraAlternativa(i)})</span>
              <TextoEditavel
                inline
                valor={a.texto}
                editavel={ed}
                rotulo={`Alternativa ${letraAlternativa(i)} da questão ${numero}`}
                vazio="[alternativa]"
                onSalvar={(v) => interacao?.editarTexto({ tipo: "alternativa", questaoId: q.id, itemId: a.id }, v)}
              />
            </li>
          ))}
        </ol>
      )}
      {q.tipo === "vf" && (
        <ol className="folha-afirmacoes">
          {q.afirmacoes.map((a, i) => (
            <li key={a.id}>
              <span className="folha-parenteses">(&nbsp;&nbsp;&nbsp;)</span>
              <TextoEditavel
                inline
                valor={a.texto}
                editavel={ed}
                rotulo={`Afirmação ${i + 1} da questão ${numero}`}
                vazio="[afirmação]"
                onSalvar={(v) => interacao?.editarTexto({ tipo: "afirmacao", questaoId: q.id, itemId: a.id }, v)}
              />
            </li>
          ))}
        </ol>
      )}
      {q.tipo === "discursiva" && q.linhasResposta > 0 && q.estiloResposta === "espaco" && (
        <div className="folha-espaco" style={{ height: `${q.linhasResposta * 8}mm` }} aria-hidden />
      )}
      {q.tipo === "discursiva" && q.linhasResposta > 0 && q.estiloResposta !== "espaco" && (
        <div className="folha-pautas" aria-hidden>
          {Array.from({ length: q.linhasResposta }, (_, i) => (
            <div key={i} className="folha-pauta" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Formulário (tabela de fórmulas) entre o cabeçalho e as questões. */
export function FormularioImpresso({ prova }: { prova: Prova }) {
  const f = prova.formulario;
  if (!f?.incluir || f.itens.length === 0) return null;
  const cols = Math.max(1, Math.min(4, f.colunas));
  const linhas: (typeof f.itens)[] = [];
  for (let i = 0; i < f.itens.length; i += cols) linhas.push(f.itens.slice(i, i + cols));
  return (
    <section className="formulario">
      {f.titulo.trim() && <div className="formulario-titulo">{f.titulo}</div>}
      <table className="formulario-tabela">
        <tbody>
          {linhas.map((linha, i) => (
            <tr key={i}>
              {linha.map((item, j) => (
                <td key={item.id} colSpan={j === linha.length - 1 ? cols - linha.length + 1 : 1}>
                  {item.texto.split("\n").map((l, k) => (
                    <div key={k}>
                      <Markdown inline texto={l} />
                    </div>
                  ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Quadro de respostas (Questão × Resposta) no final da prova, em blocos de até 10 questões. */
export function QuadroRespostas({ versao }: { versao: VersaoProva }) {
  const n = versao.questoes.length;
  if (n === 0) return null;
  const blocos: number[][] = [];
  for (let i = 1; i <= n; i += 10) blocos.push(Array.from({ length: Math.min(10, n - i + 1) }, (_, k) => i + k));
  return (
    <section className="quadro">
      <div className="quadro-titulo">QUADRO DE RESPOSTAS</div>
      {blocos.map((nums, b) => (
        <table key={b} className="quadro-tabela">
          <tbody>
            <tr>
              <th scope="row">Questão</th>
              {nums.map((x) => (
                <th key={x} scope="col">
                  {x}
                </th>
              ))}
            </tr>
            <tr>
              <th scope="row">Resposta</th>
              {nums.map((x) => (
                <td key={x} />
              ))}
            </tr>
          </tbody>
        </table>
      ))}
    </section>
  );
}

export function FolhaRespostas({ prova, versao }: { prova: Prova; versao: VersaoProva }) {
  const objetivas = versao.questoes.filter((q) => q.questao.tipo === "objetiva");
  if (objetivas.length === 0) return null;
  const maxAlt = Math.max(...objetivas.map((q) => (q.questao.tipo === "objetiva" ? q.questao.alternativas.length : 0)));
  const multiplas = prova.impressao.numeroVersoes > 1;
  return (
    <section className="folha-respostas">
      <h2 className="folha-secao-titulo">
        Folha de respostas{multiplas ? ` — Versão ${versao.letra}` : ""}
      </h2>
      <div className="folha-aluno">
        <div className="folha-aluno-campo folha-aluno-nome">
          Nome: <span className="folha-linha" />
        </div>
        <div className="folha-aluno-campo folha-aluno-curto">
          Nº: <span className="folha-linha" />
        </div>
      </div>
      <p className="folha-respostas-instrucao">Preencha completamente a bolinha da alternativa escolhida.</p>
      <table className="folha-grade">
        <thead>
          <tr>
            <th scope="col">Questão</th>
            {Array.from({ length: maxAlt }, (_, i) => (
              <th scope="col" key={i}>
                {letraAlternativa(i)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {objetivas.map(({ numero, questao }) => (
            <tr key={questao.id}>
              <th scope="row">{numero}</th>
              {Array.from({ length: maxAlt }, (_, i) => (
                <td key={i}>
                  {questao.tipo === "objetiva" && i < questao.alternativas.length ? (
                    <span className="folha-bolinha">{letraAlternativa(i)}</span>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

type PosicaoQuadro = "ultima" | "pagina1" | "pagina2" | "antesFormulario" | "depoisFormulario";

/**
 * Para o quadro no pé de uma página: mede a folha e devolve o espaço (px) antes do quadro e
 * quantas questões ficam antes dele (`corte`); as demais continuam na página seguinte.
 * Recalcula quando o conteúdo muda de tamanho.
 */
function useQuadroNoPe(ref: React.RefObject<HTMLElement | null>, posicao: PosicaoQuadro | null, colunas: 1 | 2, total: number, conteudo: unknown) {
  const [estado, setEstado] = useState<{ espaco: number; corte: number }>({ espaco: 0, corte: total });
  const atual = useRef(estado);
  useLayoutEffect(() => {
    const art = ref.current;
    if (!posicao || !art) return;
    const medir = () => {
      const listas = Array.from(art.querySelectorAll<HTMLElement>(":scope > .folha-questoes"));
      const quadro = art.querySelector<HTMLElement>(":scope > .quadro");
      if (!listas.length || !quadro) return;
      const padTopo = parseFloat(getComputedStyle(art).paddingTop) || 0;
      const inicio = listas[0].offsetTop - padTopo;
      const blocos = listas.flatMap((l) =>
        Array.from(l.children).map((el) => (el as HTMLElement).offsetHeight + (parseFloat(getComputedStyle(el).marginBottom) || 0)),
      );
      const alturaQuadro = quadro.offsetHeight;
      const corte =
        posicao === "pagina1" || posicao === "pagina2"
          ? blocosAtePagina(inicio, blocos, colunas, posicao === "pagina1" ? 1 : 2, alturaQuadro + FOLGA)
          : blocos.length;
      const usado = alturaUsadaUltimaPagina(inicio, blocos.slice(0, corte), colunas);
      const espaco = Math.round(espacoAntesDoQuadro(usado, alturaQuadro));
      const e = atual.current;
      if (Math.abs(e.espaco - espaco) > 1 || e.corte !== corte) {
        atual.current = { espaco, corte };
        setEstado(atual.current);
      }
    };
    medir();
    const ro = new ResizeObserver(medir);
    art.querySelectorAll(":scope > .folha-questoes > *, :scope > .folha-cabecalho, :scope > .formulario").forEach((el) => ro.observe(el));
    let vivo = true;
    void document.fonts.ready.then(() => vivo && medir());
    return () => {
      vivo = false;
      ro.disconnect();
    };
  }, [ref, posicao, colunas, total, conteudo, estado.corte]);
  if (!posicao) return { espaco: 0, corte: total };
  return { espaco: estado.espaco, corte: Math.min(estado.corte, total) };
}

/** A prova de uma versão, como sai no papel. Usada no preview e na rota de impressão. */
export function ProvaImpressa({ prova, versao, interacao, folhaRespostas }: Props) {
  const ref = useRef<HTMLElement>(null);
  const comQuadro = !!prova.impressao.quadroRespostas;
  const posicao: PosicaoQuadro = prova.impressao.posicaoQuadro ?? "ultima";
  const noPe = comQuadro && (posicao === "ultima" || posicao === "pagina1" || posicao === "pagina2");
  const colunas = prova.impressao.colunas === 2 ? 2 : 1;
  const { espaco, corte } = useQuadroNoPe(ref, noPe ? posicao : null, colunas, versao.questoes.length, prova);
  const estilo = { "--folha-fonte": `${prova.impressao.tamanhoFonte}pt` } as CSSProperties;
  const estiloValor: EstiloValor = { formato: prova.impressao.formatoValor ?? "extenso", posicao: prova.impressao.posicaoValor ?? "direita" };

  const montarLista = (itens: VersaoProva["questoes"], continua: boolean) => (
    <div className={cn("folha-questoes", colunas === 2 && "folha-colunas-2", continua && "folha-questoes-continua")}>
      {itens.map(({ questao, numero }) => {
        const conteudo = <QuestaoImpressa questao={questao} numero={numero} interacao={interacao} estiloValor={estiloValor} />;
        return (
          <div key={questao.id} className="folha-questao">
            {interacao?.envolverQuestao ? interacao.envolverQuestao(questao, numero, conteudo) : conteudo}
          </div>
        );
      })}
    </div>
  );

  const quadro = <QuadroRespostas versao={versao} />;
  const corpo = noPe ? (
    <>
      {montarLista(versao.questoes.slice(0, corte), false)}
      <div className="quadro-espaco" style={{ height: espaco }} aria-hidden />
      {quadro}
      {corte < versao.questoes.length && montarLista(versao.questoes.slice(corte), true)}
    </>
  ) : (
    montarLista(versao.questoes, false)
  );
  const incluirFolha = folhaRespostas ?? prova.impressao.incluirFolhaRespostas;
  return (
    <article ref={ref} className="folha" style={estilo}>
      <CabecalhoImpresso prova={prova} versao={versao} interacao={interacao} />
      {comQuadro && posicao === "antesFormulario" && <div className="quadro-topo">{quadro}</div>}
      <FormularioImpresso prova={prova} />
      {comQuadro && posicao === "depoisFormulario" && <div className="quadro-topo">{quadro}</div>}
      {interacao?.envolverLista ? interacao.envolverLista(corpo) : corpo}
      {incluirFolha && <FolhaRespostas prova={prova} versao={versao} />}
    </article>
  );
}
