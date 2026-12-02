import Icon from "../../src/components/Icon";
import type { Ctx } from "../context";
import type { Paciente, Plano } from "../types";
import { currencyBR } from "../format";
import { Button, Card, EmptyState } from "../ui";

export function Planos({ ctx }: { ctx: Ctx }) {
  const { data, act, run, busy, confirm } = ctx;
  const atual = (data.perfil as Paciente).plano;

  const assinar = async (plano: Plano) => {
    const confirmado = await confirm({
      title: `Assinar o plano ${plano.nome}?`,
      message:
        "A adesão fica registrada no sistema. Não há processamento de pagamento nem cobrança integrada ao app.",
      confirmLabel: "Confirmar assinatura",
    });
    if (!confirmado) return;
    await run(() => act("subscribe", { id: plano.id }, `Plano ${plano.nome} ativado.`));
  };

  return (
    <>
      <div className="ca-greeting">
        <h1>Planos</h1>
        <p>Adesão registrada no sistema, sem cobrança integrada.</p>
      </div>

      {data.planos?.length ? (
        <div className="ca-list">
          {data.planos.map((plano) => {
            const ativo = plano.nome === atual;
            return (
              <Card key={plano.id} className={ativo ? "ca-plan-card is-current" : "ca-plan-card"}>
                <div className="ca-plan-head">
                  <div>
                    <h2>{plano.nome}</h2>
                    <p>{plano.descricao}</p>
                  </div>
                  {ativo && <span className="ca-badge ca-badge--info">Plano atual</span>}
                </div>
                <div className="ca-plan-foot">
                  <span className="ca-price">
                    <b>{currencyBR(plano.preco)}</b>
                    <small>/mês</small>
                  </span>
                  <Button
                    variant={ativo ? "ghost" : "primary"}
                    disabled={busy || ativo}
                    onClick={() => void assinar(plano)}
                  >
                    {ativo ? (
                      "Ativo"
                    ) : (
                      <>
                        <Icon name="check" size={17} />
                        Assinar
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon="wallet" title="Nenhum plano disponível" />
      )}
    </>
  );
}
