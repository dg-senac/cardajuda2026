import Icon from "../../src/components/Icon";
import type { Ctx } from "../context";
import type { Medico, Paciente } from "../types";
import { dateBR, formatCpf } from "../format";
import { Avatar, Button, Card, Form, SectionTitle, type FieldSpec, type FormValues } from "../ui";

export function Perfil({ ctx }: { ctx: Ctx }) {
  const { data, session, isDoctor, act, logout, client, resetDemo, confirm } = ctx;
  const perfil = data.perfil;
  const medico = isDoctor ? (perfil as Medico) : null;
  const paciente = isDoctor ? null : (perfil as Paciente);

  const campos: FieldSpec[] = [
    { name: "nome", label: "Nome", autoComplete: "name" },
    { name: "telefone", label: "Telefone", type: "tel", autoComplete: "tel" },
    ...(medico
      ? [
          { name: "especialidade", label: "Especialidade" },
          { name: "formacao", label: "Formação" },
        ]
      : []),
  ];

  const salvar = async (values: FormValues) => {
    await act("profile", { fields: values }, "Perfil atualizado.");
  };

  const reiniciar = async () => {
    const confirmado = await confirm({
      title: "Reiniciar a demonstração?",
      message:
        "Todas as alterações desta sessão (medições, consultas, triagens e planos) voltam ao estado inicial.",
      confirmLabel: "Reiniciar",
      danger: true,
    });
    if (confirmado) resetDemo();
  };

  const linhas: [string, string][] = paciente
    ? [
        ["CPF", formatCpf(paciente.cpf)],
        ["Nascimento", dateBR(paciente.dataNascimento)],
        ["Tipo sanguíneo", paciente.tipoSanguineo || "Não informado"],
        ["Altura", paciente.altura ? `${paciente.altura.toFixed(2).replace(".", ",")} m` : "Não informado"],
        ["Gênero", paciente.genero || "Não informado"],
        ["Condições crônicas", paciente.doencasCronicas.join(", ") || "Nenhuma informada"],
        ["Plano", paciente.plano ?? "Nenhum"],
      ]
    : [
        ["CRM", medico?.crm ?? ""],
        ["Especialidade", medico?.especialidade ?? ""],
        ["Formação", medico?.formacao ?? ""],
        ["Gênero", medico?.genero || "Não informado"],
        ["Avaliação", medico ? medico.avaliacao.toFixed(1).replace(".", ",") : ""],
        ["Consultas realizadas", String(medico?.consultasFeitas ?? 0)],
      ];

  return (
    <>
      <Card className="ca-profile">
        <Avatar name={perfil.nome} size="lg" />
        <h1>{perfil.nome}</h1>
        <p>
          {session.profile.email} · {isDoctor ? "Médico(a)" : "Paciente"}
        </p>
        <dl className="ca-dl">
          {linhas.map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt>{rotulo}</dt>
              <dd>{valor || "Não informado"}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <SectionTitle>Editar dados</SectionTitle>
        <Form
          key={`${perfil.nome}|${perfil.telefone}|${medico?.especialidade ?? ""}|${medico?.formacao ?? ""}`}
          fields={campos}
          defaults={{
            nome: perfil.nome,
            telefone: perfil.telefone,
            especialidade: medico?.especialidade ?? "",
            formacao: medico?.formacao ?? "",
          }}
          submit={salvar}
          label="Salvar perfil"
        />
      </Card>

      <Card>
        <SectionTitle>Sessão</SectionTitle>
        <Button variant="secondary" block onClick={() => void logout()}>
          <Icon name="logout" size={18} />
          Sair da conta
        </Button>
        {client.mode === "demo" && (
          <>
            <Button variant="ghost" block onClick={() => void reiniciar()}>
              <Icon name="sparkles" size={18} />
              Reiniciar demonstração
            </Button>
            <p className="ca-note">
              Sair mantém os dados desta sessão para você trocar de perfil. Reiniciar volta tudo
              ao estado inicial.
            </p>
          </>
        )}
      </Card>
    </>
  );
}
