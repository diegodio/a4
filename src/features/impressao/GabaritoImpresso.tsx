import type { Prova } from "@/domain/prova";
import type { VersaoProva } from "@/domain/versoes";
import { gerarGabarito } from "@/domain/gabarito";
import { fmtNumero } from "@/domain/formato";
import { NOMES_TIPO } from "@/domain/prova";
import { somaValores } from "@/domain/pontos";
import { resolverCabecalho } from "@/domain/cabecalhos";
import { Markdown } from "@/components/Markdown";
import { QuestaoImpressa } from "./ProvaImpressa";
import "./impressao.css";

/** Gabarito do professor: uma tabela por versão + resoluções (numeradas pela versão A). */
export function GabaritoImpresso({ prova, versoes }: { prova: Prova; versoes: VersaoProva[] }) {
  const comResolucao = prova.questoes.filter((q) => q.resolucao?.trim() || (q.tipo === "discursiva" && q.respostaEsperada?.trim()));
  const multiplas = versoes.length > 1;
  // número de cada questão (por id) em cada versão, para a tabela de correspondência
  const numeroEm = versoes.map((v) => new Map(v.questoes.map((q) => [q.questao.id, q.numero])));
  return (
    <article className="folha folha-gabarito" style={{ "--folha-fonte": `${prova.impressao.tamanhoFonte}pt` } as React.CSSProperties}>
      <header className="folha-cabecalho">
        <div className="folha-escola">{resolverCabecalho(prova.cabecalho).escola}</div>
        <h1 className="folha-titulo">Gabarito{prova.titulo.trim() ? ` — ${prova.titulo}` : ""}</h1>
        <div className="folha-cab-grade">
          {prova.cabecalho.disciplina && <div>Disciplina: {prova.cabecalho.disciplina}</div>}
          {prova.cabecalho.turma && <div>Turma: {prova.cabecalho.turma}</div>}
          <div>Total: {fmtNumero(somaValores(prova))} pontos</div>
        </div>
      </header>

      <div className={multiplas ? "gab-tabelas gab-tabelas-multi" : "gab-tabelas"}>
        {versoes.map((v) => (
          <table key={v.letra} className="gab-tabela">
            {multiplas && <caption>Versão {v.letra}</caption>}
            <thead>
              <tr>
                <th scope="col">Nº</th>
                <th scope="col">Resposta</th>
                <th scope="col">Valor</th>
              </tr>
            </thead>
            <tbody>
              {gerarGabarito(v).map((g) => (
                <tr key={g.questaoId}>
                  <th scope="row">{g.numero}</th>
                  <td className={g.tipo === "objetiva" ? "gab-letra" : undefined}>
                    {g.tipo === "discursiva" ? NOMES_TIPO.discursiva : g.resposta}
                  </td>
                  <td>{fmtNumero(g.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>

      {multiplas && (
        <section className="gab-secao">
          <h2 className="folha-secao-titulo">Correspondência entre versões</h2>
          <table className="gab-tabela gab-correspondencia">
            <thead>
              <tr>
                {versoes.map((v) => (
                  <th scope="col" key={v.letra}>
                    {v.letra}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {prova.questoes.map((q) => (
                <tr key={q.id}>
                  {numeroEm.map((m, i) => (
                    <td key={i}>{m.get(q.id)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {comResolucao.length > 0 && (
        <section className="gab-secao gab-resolucoes">
          <h2 className="folha-secao-titulo">Resoluções{multiplas ? " (numeração da versão A)" : ""}</h2>
          {prova.questoes.map((q, i) =>
            comResolucao.includes(q) ? (
              <div key={q.id} className="folha-questao gab-resolucao">
                <QuestaoImpressa
                  questao={{ ...q, ...(q.tipo === "discursiva" ? { linhasResposta: 0 } : {}) }}
                  numero={i + 1}
                  estiloValor={{ formato: prova.impressao.formatoValor ?? "extenso", posicao: prova.impressao.posicaoValor ?? "direita" }}
                />
                {q.tipo === "discursiva" && q.respostaEsperada?.trim() && (
                  <div className="gab-resposta">
                    <strong>Resposta esperada:</strong> <Markdown texto={q.respostaEsperada} />
                  </div>
                )}
                {q.resolucao?.trim() && (
                  <div className="gab-resposta">
                    <strong>Resolução:</strong> <Markdown texto={q.resolucao} />
                  </div>
                )}
              </div>
            ) : null,
          )}
        </section>
      )}
    </article>
  );
}
