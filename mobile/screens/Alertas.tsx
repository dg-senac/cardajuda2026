import Icon from "../../src/components/Icon";
import type { Ctx } from "../context";
import type { Pendencia } from "../types";
import { Button, EmptyState, SectionTitle } from "../ui";
import { AlertaCard } from "../parts";

export function Alertas({ ctx }: { ctx: Ctx }) {
  const { data, act, run, busy } = ctx;
  const nomes = new Map((data.pacientes ?? []).map((p) => [p.id, p.nome]));
  const alertas = data.alertas ?? [];
  const pendencias = data.pendencias ?? [];

  const alternar = (pendencia: Pendencia) =>
    run(() =>
      act(
        "pending",
        { id: pendencia.id, concluida: !pendencia.concluida },
        pendencia.concluida ? "Pendência reaberta." : "Pendência concluída.",
      ),
    );

  return (
    <>
      <div className="ca-greeting">
        <h1>Alertas</h1>
        <p>Medições fora da faixa e triagens críticas dos seus pacientes.</p>
      </div>

      {alertas.length ? (
        <div className="ca-list">
          {alertas.map((alerta) => (
            <AlertaCard key={alerta.id} alerta={alerta} paciente={nomes.get(alerta.pacienteId)} />
          ))}
        </div>
      ) : (
        <EmptyState icon="bell" title="Nenhum alerta" description="Tudo em dia por enquanto." />
      )}

      <SectionTitle>Pendências</SectionTitle>
      {pendencias.length ? (
        <div className="ca-list">
          {pendencias.map((pendencia) => (
            <article
              key={pendencia.id}
              className={`ca-item ca-item--compact${pendencia.concluida ? " is-done" : ""}`}
            >
              <span className="ca-item-icon">
                <Icon name={pendencia.concluida ? "check" : "clipboard"} size={17} />
              </span>
              <div className="ca-item-title">
                <b>{pendencia.titulo}</b>
                <small>{nomes.get(pendencia.pacienteId) ?? "Paciente"}</small>
              </div>
              <Button
                variant={pendencia.concluida ? "ghost" : "secondary"}
                disabled={busy}
                onClick={() => void alternar(pendencia)}
              >
                {pendencia.concluida ? "Reabrir" : "Concluir"}
              </Button>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon="clipboard" title="Nenhuma pendência" />
      )}

      <p className="ca-note">
        Alertas não têm botão de resolução: o acompanhamento acontece no atendimento e no
        prontuário do paciente.
      </p>
    </>
  );
}
