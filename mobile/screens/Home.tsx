import Icon from "../../src/components/Icon";
import type { Ctx } from "../context";
import type { Paciente } from "../types";
import { dateBR, dateLongBR, dateTimeBR, firstName, relativeDayBR, todayIso } from "../format";
import { Button, Card, EmptyState, SectionTitle, StatusBadge } from "../ui";
import { AlertaCard, ConsultaCard } from "../parts";

/** Conteúdo educativo: não é prescrição nem orientação individual. */
const DICAS = [
  "Registre suas medições no mesmo horário e nas mesmas condições, como o profissional que acompanha você orientou.",
  "Anote sintomas e dúvidas para levar à próxima consulta.",
  "Mantenha a lista de remédios atualizada e leve-a às consultas.",
  "Não interrompa nem altere medicamentos por conta própria: fale com o profissional antes.",
  "Atividade física deve seguir a orientação individual do seu profissional.",
  "Reduza o sal no preparo dos alimentos e confira o rótulo dos industrializados.",
  "Procure manter horários regulares de sono e refeições.",
];

const AVISO_DICA =
  "Conteúdo educativo: não substitui avaliação nem orientação do profissional que acompanha você.";

export function HomePaciente({ ctx }: { ctx: Ctx }) {
  const { data, navigate, session } = ctx;
  const perfil = data.perfil as Paciente;
  const hoje = todayIso();
  const proxima = data.consultas
    .filter((c) => c.status === "agendada" && c.data >= hoje)
    .sort((a, b) => (a.data + a.horario).localeCompare(b.data + b.horario))[0];
  const ultima = data.medicoes?.[0];
  const dica = DICAS[new Date().getDate() % DICAS.length];

  return (
    <>
      <div className="ca-greeting">
        <p className="ca-date">{dateLongBR(hoje)}</p>
        <h1>Olá, {firstName(session.profile.nome)}</h1>
      </div>

      <Card className="ca-highlight">
        <span className="ca-eyebrow">Próxima consulta</span>
        {proxima ? (
          <>
            <h2>
              {dateBR(proxima.data)} às {proxima.horario}
            </h2>
            <p>
              {proxima.profissional} · {proxima.especialidade}
            </p>
            <p className="ca-muted">
              {proxima.motivo} · {relativeDayBR(proxima.data, hoje)}
            </p>
            <Button variant="secondary" onClick={() => navigate("consultas")}>
              Ver consultas
            </Button>
          </>
        ) : (
          <>
            <h2>Nada agendado</h2>
            <p>Escolha um profissional e marque o próximo retorno.</p>
            <Button onClick={() => navigate("medicos")}>Agendar consulta</Button>
          </>
        )}
      </Card>

      <Card>
        <div className="ca-item-head">
          <span className="ca-item-icon">
            <Icon name="heart" size={18} />
          </span>
          <div className="ca-item-title">
            <b>Última medição</b>
            <small>{ultima ? dateTimeBR(ultima.createdAt) : "Nenhum registro"}</small>
          </div>
          {ultima && <StatusBadge status={ultima.status} />}
        </div>
        {ultima && (
          <div className="ca-metrics">
            <div>
              <small>Pressão</small>
              <b>
                {ultima.sistolica}/{ultima.diastolica}
              </b>
              <span>mmHg</span>
            </div>
            <div>
              <small>Glicemia</small>
              <b>{ultima.glicemia}</b>
              <span>mg/dL</span>
            </div>
          </div>
        )}
        <Button variant="secondary" block onClick={() => navigate("saude")}>
          <Icon name="plus" size={17} />
          Registrar medição
        </Button>
      </Card>

      <SectionTitle>Lembretes</SectionTitle>
      {data.lembretes?.length ? (
        <>
          <div className="ca-list">
            {data.lembretes.map((lembrete) => (
              <article key={lembrete.id} className="ca-item ca-item--compact">
                <span className="ca-item-icon">
                  <Icon name="clock" size={17} />
                </span>
                <div className="ca-item-title">
                  <b>{lembrete.horario}</b>
                  <small>{lembrete.texto}</small>
                </div>
              </article>
            ))}
          </div>
          <p className="ca-note">
            Lembretes são registros de acompanhamento: o app não dispara alarmes no aparelho.
          </p>
        </>
      ) : (
        <EmptyState icon="clock" title="Sem lembretes" description="Nenhum lembrete ativo no momento." />
      )}

      <Card className="ca-tip">
        <span className="ca-tip-icon">
          <Icon name="lightbulb" size={20} />
        </span>
        <div>
          <b>Dica do dia</b>
          <p>{dica}</p>
          <small>{AVISO_DICA}</small>
        </div>
      </Card>

      <Card>
        <details className="ca-details" open>
          <summary>
            <Icon name="clipboard" size={17} />
            Cardápio do dia
          </summary>
          <div className="ca-menu">
            {data.cardapio?.map((item) => (
              <div key={item.id}>
                <b>{item.refeicao}</b>
                <p>{item.descricao}</p>
              </div>
            ))}
          </div>
          <p className="ca-note">
            Cardápio semanal geral: não é uma dieta prescrita para você.
          </p>
        </details>
      </Card>

      <Card className="ca-plan">
        <span className="ca-item-icon">
          <Icon name="wallet" size={18} />
        </span>
        <div className="ca-item-title">
          <b>Plano {perfil.plano ?? "não informado"}</b>
          <small>Sem cobrança integrada ao app</small>
        </div>
        <Button variant="secondary" onClick={() => navigate("planos")}>
          Ver planos
        </Button>
      </Card>
    </>
  );
}

export function HomeMedico({ ctx }: { ctx: Ctx }) {
  const { data, navigate, session } = ctx;
  const hoje = todayIso();
  const agenda = data.consultas
    .filter((c) => c.data === hoje && c.status === "agendada")
    .sort((a, b) => a.horario.localeCompare(b.horario));
  const alertasAtivos = (data.alertas ?? []).filter((a) => a.status !== "em_dia");
  const pendenciasAbertas = (data.pendencias ?? []).filter((p) => !p.concluida);
  const nomes = new Map((data.pacientes ?? []).map((p) => [p.id, p.nome]));

  return (
    <>
      <div className="ca-greeting">
        <p className="ca-date">{dateLongBR(hoje)}</p>
        <h1>Olá, {firstName(session.profile.nome)}</h1>
      </div>

      <div className="ca-kpis">
        <button type="button" className="ca-kpi" onClick={() => navigate("consultas")}>
          <b>{agenda.length}</b>
          <small>consultas hoje</small>
        </button>
        <button type="button" className="ca-kpi" onClick={() => navigate("pacientes")}>
          <b>{data.pacientes?.length ?? 0}</b>
          <small>pacientes</small>
        </button>
        <button type="button" className="ca-kpi" onClick={() => navigate("alertas")}>
          <b>{alertasAtivos.length}</b>
          <small>alertas</small>
        </button>
        <button type="button" className="ca-kpi" onClick={() => navigate("alertas")}>
          <b>{pendenciasAbertas.length}</b>
          <small>pendências</small>
        </button>
      </div>

      <div className="ca-quick-grid">
        <Button onClick={() => navigate("triagens")}>
          <Icon name="clipboard" size={18} />
          Nova triagem
        </Button>
        <Button variant="secondary" onClick={() => navigate("consultas")}>
          <Icon name="calendar" size={18} />
          Nova consulta
        </Button>
      </div>

      <SectionTitle>Agenda de hoje</SectionTitle>
      {agenda.length ? (
        <div className="ca-list">
          {agenda.map((consulta) => (
            <ConsultaCard key={consulta.id} consulta={consulta} isDoctor />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="calendar"
          title="Sem consultas hoje"
          description="Os horários aparecem aqui quando o paciente agenda com você."
        />
      )}

      <SectionTitle
        action={
          <button type="button" className="ca-link" onClick={() => navigate("alertas")}>
            Ver todos
          </button>
        }
      >
        Alertas recentes
      </SectionTitle>
      {alertasAtivos.length ? (
        <div className="ca-list">
          {alertasAtivos.slice(0, 3).map((alerta) => (
            <AlertaCard key={alerta.id} alerta={alerta} paciente={nomes.get(alerta.pacienteId)} />
          ))}
        </div>
      ) : (
        <EmptyState icon="bell" title="Nenhum alerta" description="Tudo em dia por enquanto." />
      )}

      <p className="ca-note">
        Só aparecem pacientes com consulta vinculada a você. Alertas não têm ação de resolução:
        o acompanhamento é feito pelo atendimento.
      </p>
    </>
  );
}
