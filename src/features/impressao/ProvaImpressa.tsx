import type { CSSProperties, ReactNode } from "react";
import type { Cabecalho, Prova, Questao } from "@/domain/prova";
import type { VersaoProva } from "@/domain/versoes";
import { letraAlternativa } from "@/domain/letras";
import { fmtData, fmtNumero } from "@/domain/formato";
import { resolverCabecalho } from "@/domain/cabecalhos";
import { TextoEditavel } from "./TextoEditavel";
import "./impressao.css";

export type CampoCabecalhoTexto = "escola" | "professor" | "disciplina" | "turma" | "periodo" | "instrucoes";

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
              {(c.camposAluno.nome || c.camposAluno.numero) && (
                <div className="cab-aluno">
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
              )}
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
            <td className="cab-periodo">{txt("periodo", "Período")}</td>
            <td className="cab-avaliacao">AVALIAÇÃO DE {txt("disciplina", "Disciplina")}</td>
            <td className="cab-prof">{c.professora ? "Prof.ª" : "Prof."}: {txt("professor", "Professor")}</td>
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

export function QuestaoImpressa({ questao: q, numero, interacao }: { questao: Questao; numero: number; interacao?: InteracaoFolha }) {
  const ed = interacao?.editavel ?? false;
  return (
    <div className="folha-questao-corpo">
      <div className="folha-enunciado">
        <span className="folha-numero">{numero}.</span>
        <div className="folha-enunciado-texto">
          <TextoEditavel
            valor={q.enunciado}
            editavel={ed}
            rotulo={`Enunciado da questão ${numero}`}
            vazio="[enunciado]"
            onSalvar={(v) => interacao?.editarTexto({ tipo: "enunciado", questaoId: q.id }, v)}
          />
        </div>
        <span className="folha-valor">({pts(q.valor)})</span>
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

/** A prova de uma versão, como sai no papel. Usada no preview e na rota de impressão. */
export function ProvaImpressa({ prova, versao, interacao, folhaRespostas }: Props) {
  const estilo = { "--folha-fonte": `${prova.impressao.tamanhoFonte}pt` } as CSSProperties;
  const lista = (
    <div className={prova.impressao.colunas === 2 ? "folha-questoes folha-colunas-2" : "folha-questoes"}>
      {versao.questoes.map(({ questao, numero }) => {
        const conteudo = <QuestaoImpressa questao={questao} numero={numero} interacao={interacao} />;
        return interacao?.envolverQuestao ? (
          <div key={questao.id} className="folha-questao">
            {interacao.envolverQuestao(questao, numero, conteudo)}
          </div>
        ) : (
          <div key={questao.id} className="folha-questao">
            {conteudo}
          </div>
        );
      })}
    </div>
  );
  const incluirFolha = folhaRespostas ?? prova.impressao.incluirFolhaRespostas;
  return (
    <article className="folha" style={estilo}>
      <CabecalhoImpresso prova={prova} versao={versao} interacao={interacao} />
      {interacao?.envolverLista ? interacao.envolverLista(lista) : lista}
      {incluirFolha && <FolhaRespostas prova={prova} versao={versao} />}
    </article>
  );
}
