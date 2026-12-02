import { useState } from "react";
import Icon from "../../src/components/Icon";
import type { Ctx } from "../context";
import type { Consulta, Medico } from "../types";
import { shiftIsoDate, todayIso } from "../format";
import {
  Card,
  EmptyState,
  Form,
  SectionTitle,
  Segmented,
  type FieldSpec,
  type FormValues,
} from "../ui";
import { ConsultaCard } from "../parts";

export function Consultas({ ctx }: { ctx: Ctx }) {
  const { data, isDoctor, act, run, busy, confirm, selectedDoctor } = ctx;
  const [historico, setHistorico] = useState(false);
  const [medicoId, setMedicoId] = useState(selectedDoctor);
  const [pacienteId, setPacienteId] = useState("");
  const [formKey, setFormKey] = useState(0);

  const lista = data.consultas
    .filter((c) => (historico ? c.status !== "agendada" : c.status === "agendada"))
    .sort((a, b) =>
      historico
        ? b.data.localeCompare(a.data)
        : (a.data + a.horario).localeCompare(b.data + b.horario),
    );

  const campos: FieldSpec[] = [
    { name: "data", label: "Data", type: "date", defaultValue: shiftIsoDate(todayIso(), 1) },
    { name: "horario", label: "Horário", type: "time", defaultValue: "09:00" },
    {
      name: "motivo",
      label: "Motivo",
      placeholder: "Ex.: retorno — controle de pressão",
    },
    ...(isDoctor
      ? [
          {
            name: "especialidade",
            label: "Especialidade",
            defaultValue: (data.perfil as Medico).especialidade,
          },
        ]
      : []),
  ];

  const agendar = async (values: FormValues) => {
    await act("appointment", { fields: values }, "Consulta agendada.");
  };

  const mudarStatus = async (consulta: Consulta, status: "realizada" | "cancelada") => {
    if (status === "cancelada") {
      const ok = await confirm({
        title: "Cancelar esta consulta?",
        message: `${consulta.nomePaciente} · ${consulta.data.split("-").reverse().join("/")} às ${consulta.horario}. O cancelamento não pode ser desfeito.`,
        confirmLabel: "Cancelar consulta",
        danger: true,
      });
      if (!ok) return;
    }
    await run(() =>
      act(
        "appointmentStatus",
        { id: consulta.id, status },
        status === "realizada" ? "Consulta marcada como realizada." : "Consulta cancelada.",
      ),
    );
  };

  return (
    <>
      <div className="ca-greeting">
        <h1>Consultas</h1>
        <p>Os horários não representam disponibilidade confirmada: combine com o profissional.</p>
      </div>

      <Segmented
        label="Filtro de consultas"
        value={historico ? "historico" : "agendadas"}
        onChange={(valor) => setHistorico(valor === "historico")}
        options={[
          { value: "agendadas", label: "Agendadas" },
          { value: "historico", label: "Histórico" },
        ]}
      />

      {lista.length ? (
        <div className="ca-list">
          {lista.map((consulta) => (
            <ConsultaCard
              key={consulta.id}
              consulta={consulta}
              isDoctor={isDoctor}
              busy={busy}
              onStatus={mudarStatus}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="calendar"
          title={historico ? "Nenhuma consulta encerrada" : "Nenhuma consulta agendada"}
          description={
            historico
              ? "Consultas realizadas ou canceladas aparecem aqui."
              : "Use o formulário abaixo para marcar a próxima."
          }
        />
      )}

      <Card>
        <SectionTitle>Nova consulta</SectionTitle>
        <Form
          key={formKey}
          fields={campos}
          submit={agendar}
          label="Agendar"
          onSuccess={() => {
            setMedicoId("");
            setPacienteId("");
            setFormKey((valor) => valor + 1);
          }}
        >
          {isDoctor ? (
            <div className="ca-field">
              <label htmlFor="campo-paciente">Paciente</label>
              <select
                id="campo-paciente"
                name="paciente_id"
                value={pacienteId}
                onChange={(event) => setPacienteId(event.target.value)}
                required
              >
                <option value="">Selecione</option>
                {data.pacientes?.map((paciente) => (
                  <option key={paciente.id} value={paciente.id}>
                    {paciente.nome}
                  </option>
                ))}
              </select>
              {!data.pacientes?.length && (
                <small className="ca-field-hint">
                  Nenhum paciente vinculado ainda: o vínculo nasce quando o paciente agenda com
                  você.
                </small>
              )}
            </div>
          ) : (
            <div className="ca-field">
              <label htmlFor="campo-medico">Médico</label>
              <select
                id="campo-medico"
                name="medico_id"
                value={medicoId}
                onChange={(event) => setMedicoId(event.target.value)}
                required
              >
                <option value="">Selecione</option>
                {data.medicos?.map((medico) => (
                  <option key={medico.id} value={medico.id}>
                    {medico.nome} · {medico.especialidade}
                  </option>
                ))}
              </select>
            </div>
          )}
        </Form>
      </Card>
    </>
  );
}
