import { useState } from "react";
import Icon from "../../src/components/Icon";
import type { Ctx } from "../context";
import type { Triagem } from "../types";
import { dateBR, todayIso } from "../format";
import {
  Card,
  EmptyState,
  Form,
  SectionTitle,
  StatusBadge,
  type FieldSpec,
  type FormValues,
} from "../ui";

const CLASSIFICACOES: { valor: Triagem["classificacao"]; rotulo: string; dica: string }[] = [
  { valor: "verde", rotulo: "Verde", dica: "Rotina" },
  { valor: "amarela", rotulo: "Amarela", dica: "Atenção" },
  { valor: "vermelha", rotulo: "Vermelha", dica: "Gera alerta" },
];

const pad = (n: number) => String(n).padStart(2, "0");

export function Triagens({ ctx }: { ctx: Ctx }) {
  const { data, act, selectedPatient } = ctx;
  const [pacienteId, setPacienteId] = useState(selectedPatient);
  const [classificacao, setClassificacao] = useState<Triagem["classificacao"]>("verde");
  const [formKey, setFormKey] = useState(0);
  const agora = new Date();

  const campos: FieldSpec[] = [
    { name: "data", label: "Data", type: "date", defaultValue: todayIso(agora) },
    {
      name: "horario",
      label: "Horário",
      type: "time",
      defaultValue: `${pad(agora.getHours())}:${pad(agora.getMinutes())}`,
    },
    {
      name: "queixa_principal",
      label: "Queixa principal",
      placeholder: "Ex.: tontura e pressão alta",
    },
  ];

  const salvar = async (values: FormValues) => {
    await act("triage", { fields: values }, "Triagem registrada.");
  };

  return (
    <>
      <div className="ca-greeting">
        <h1>Triagens</h1>
        <p>Classificação de risco registrada pelo profissional.</p>
      </div>

      <Card>
        <SectionTitle>Nova triagem</SectionTitle>
        <Form
          key={formKey}
          fields={campos}
          submit={salvar}
          label="Salvar triagem"
          onSuccess={() => {
            setPacienteId("");
            setClassificacao("verde");
            setFormKey((valor) => valor + 1);
          }}
        >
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
          </div>
          <fieldset className="ca-field">
            <legend>Classificação</legend>
            <div className="ca-radios">
              {CLASSIFICACOES.map((opcao) => (
                <label
                  key={opcao.valor}
                  className={`ca-radio ca-radio--${opcao.valor}${classificacao === opcao.valor ? " is-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="classificacao"
                    value={opcao.valor}
                    checked={classificacao === opcao.valor}
                    onChange={() => setClassificacao(opcao.valor)}
                  />
                  <b>{opcao.rotulo}</b>
                  <small>{opcao.dica}</small>
                </label>
              ))}
            </div>
          </fieldset>
        </Form>
      </Card>

      <SectionTitle>Histórico</SectionTitle>
      {data.triagens?.length ? (
        <div className="ca-list">
          {data.triagens.map((triagem) => (
            <article
              key={triagem.id}
              className={`ca-item ca-item--${triagem.classificacao === "vermelha" ? "alerta" : triagem.classificacao === "amarela" ? "atencao" : "normal"}`}
            >
              <div className="ca-item-head">
                <span className="ca-item-icon">
                  <Icon name="clipboard" size={17} />
                </span>
                <div className="ca-item-title">
                  <b>{triagem.nomePaciente}</b>
                  <small>
                    {dateBR(triagem.data)} · {triagem.horario}
                  </small>
                </div>
                <StatusBadge status={triagem.classificacao} />
              </div>
              <p className="ca-item-text">{triagem.queixaPrincipal}</p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon="clipboard" title="Nenhuma triagem registrada" />
      )}
    </>
  );
}
