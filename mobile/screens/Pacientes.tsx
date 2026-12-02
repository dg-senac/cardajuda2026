import { useState } from "react";
import Icon from "../../src/components/Icon";
import type { Ctx } from "../context";
import type { Paciente, PatientRecord } from "../types";
import { dateBR, matchesSearch } from "../format";
import { Avatar, Button, Card, EmptyState, SectionTitle, StatusBadge } from "../ui";
import { Measurements, PacienteItem } from "../parts";

export function Pacientes({ ctx }: { ctx: Ctx }) {
  const { data, client, notify, busy } = ctx;
  const [busca, setBusca] = useState("");
  const [prontuario, setProntuario] = useState<PatientRecord | null>(null);
  const [carregando, setCarregando] = useState(false);

  const abrir = async (paciente: Paciente) => {
    setCarregando(true);
    try {
      setProntuario(await client.call<PatientRecord>("patient", { id: paciente.id }));
    } catch (falha) {
      notify((falha as Error).message, "error");
    } finally {
      setCarregando(false);
    }
  };

  if (prontuario) {
    const { perfil } = prontuario;
    return (
      <>
        <Card className="ca-profile">
          <Avatar name={perfil.nome} size="lg" />
          <h1>{perfil.nome}</h1>
          <p>
            {perfil.idade} anos · {perfil.tipoSanguineo} · {perfil.genero}
          </p>
          {perfil.doencasCronicas.length > 0 && (
            <div className="ca-chips">
              {perfil.doencasCronicas.map((condicao) => (
                <span key={condicao} className="ca-chip">
                  {condicao}
                </span>
              ))}
            </div>
          )}
          <Button variant="secondary" block onClick={() => ctx.navigate("triagens", { patientId: perfil.id })}>
            <Icon name="clipboard" size={17} />
            Nova triagem para este paciente
          </Button>
        </Card>

        <SectionTitle>Medições</SectionTitle>
        <Measurements rows={prontuario.medicoes} />

        <SectionTitle>Consultas deste atendimento</SectionTitle>
        {prontuario.consultas.length ? (
          <div className="ca-list">
            {prontuario.consultas.map((consulta) => (
              <article key={consulta.id} className="ca-item ca-item--compact">
                <span className="ca-item-icon">
                  <Icon name="calendar" size={17} />
                </span>
                <div className="ca-item-title">
                  <b>
                    {dateBR(consulta.data)} · {consulta.horario}
                  </b>
                  <small>
                    {consulta.status} · {consulta.motivo}
                  </small>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState icon="calendar" title="Nenhuma consulta com você" />
        )}

        <SectionTitle>Triagens do profissional</SectionTitle>
        {prontuario.triagens.length ? (
          <div className="ca-list">
            {prontuario.triagens.map((triagem) => (
              <article
                key={triagem.id}
                className={`ca-item ca-item--${triagem.classificacao === "vermelha" ? "alerta" : triagem.classificacao === "amarela" ? "atencao" : "normal"}`}
              >
                <div className="ca-item-head">
                  <span className="ca-item-icon">
                    <Icon name="clipboard" size={17} />
                  </span>
                  <div className="ca-item-title">
                    <b>
                      {dateBR(triagem.data)} · {triagem.horario}
                    </b>
                    <small>{triagem.queixaPrincipal}</small>
                  </div>
                  <StatusBadge status={triagem.classificacao} />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState icon="clipboard" title="Nenhuma triagem registrada" />
        )}

        <Button variant="ghost" block onClick={() => setProntuario(null)}>
          <Icon name="arrow-left" size={17} />
          Voltar para a lista
        </Button>
        <p className="ca-note">
          O prontuário mostra as últimas 100 medições e apenas consultas e triagens suas.
        </p>
      </>
    );
  }

  const pacientes = (data.pacientes ?? []).filter((paciente) =>
    matchesSearch(busca, paciente.nome, paciente.cpf),
  );

  return (
    <>
      <div className="ca-greeting">
        <h1>Meus pacientes</h1>
        <p>Somente quem já teve consulta vinculada a você.</p>
      </div>

      <label className="ca-search">
        <Icon name="search" size={18} />
        <input
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Nome ou CPF"
          aria-label="Buscar paciente"
        />
      </label>

      {pacientes.length ? (
        <div className="ca-list">
          {pacientes.map((paciente) => (
            <PacienteItem
              key={paciente.id}
              paciente={paciente}
              busy={busy || carregando}
              onOpen={(alvo) => void abrir(alvo)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="users"
          title={busca ? "Nenhum paciente encontrado" : "Nenhum vínculo ainda"}
          description={
            busca
              ? "Tente outro termo de busca."
              : "O vínculo nasce quando o paciente agenda uma consulta com você."
          }
        />
      )}
    </>
  );
}
