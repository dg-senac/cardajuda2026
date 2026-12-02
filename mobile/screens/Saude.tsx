import { useState } from "react";
import type { Ctx } from "../context";
import type { Medicao } from "../types";
import { Card, Form, SectionTitle, type FieldSpec, type FormValues } from "../ui";
import { Measurements } from "../parts";

const CAMPOS: FieldSpec[] = [
  {
    name: "sistolica",
    label: "Pressão sistólica (mmHg)",
    type: "number",
    inputMode: "numeric",
    placeholder: "120",
  },
  {
    name: "diastolica",
    label: "Pressão diastólica (mmHg)",
    type: "number",
    inputMode: "numeric",
    placeholder: "80",
  },
  {
    name: "glicemia",
    label: "Glicemia (mg/dL)",
    type: "number",
    inputMode: "numeric",
    placeholder: "95",
  },
];

export function Saude({ ctx }: { ctx: Ctx }) {
  const { data, act, client, setData } = ctx;
  const [formKey, setFormKey] = useState(0);
  const medicoes = data.medicoes ?? [];

  const registrar = async (values: FormValues) => {
    await act("measurement", { fields: values }, "Medição registrada.");
  };

  // O backend devolve de 100 em 100; só oferecemos "buscar mais" quando a página veio cheia.
  const buscarMais =
    medicoes.length > 0 && medicoes.length % 100 === 0
      ? async () => {
          const mais = await client.call<Medicao[]>("measurements", {
            fields: { offset: String(medicoes.length) },
          });
          setData((atual) =>
            atual ? { ...atual, medicoes: [...(atual.medicoes ?? []), ...mais] } : atual,
          );
        }
      : undefined;

  return (
    <>
      <div className="ca-greeting">
        <h1>Saúde</h1>
        <p>Acompanhe pressão e glicemia ao longo do tempo.</p>
      </div>

      <Card>
        <SectionTitle>Registrar medição</SectionTitle>
        <p className="ca-note">
          Classificação simplificada para acompanhamento, sem diagnóstico: não considera jejum,
          sintomas nem hipotensão. Siga as orientações do seu profissional.
        </p>
        <Form
          key={formKey}
          fields={CAMPOS}
          submit={registrar}
          label="Salvar medição"
          onSuccess={() => setFormKey((valor) => valor + 1)}
        />
      </Card>

      <SectionTitle>Histórico de medições</SectionTitle>
      <Measurements rows={medicoes} onMore={buscarMais} />
    </>
  );
}
