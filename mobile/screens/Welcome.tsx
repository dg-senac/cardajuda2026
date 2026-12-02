import Logo from "../../src/components/Logo";
import Icon from "../../src/components/Icon";
import type { AuthMode, DemoClient, DemoProfileKey } from "../types";
import { Avatar, Card, Form, type FieldSpec, type FormValues } from "../ui";

const GENEROS = ["Feminino", "Masculino", "Outro", "Prefiro não informar"].map((valor) => ({
  value: valor,
  label: valor,
}));

const TIPOS_SANGUINEOS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-", "Não sei"].map(
  (valor) => ({ value: valor, label: valor }),
);

const LOGIN: FieldSpec[] = [
  {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    placeholder: "seuemail@exemplo.com",
  },
  { name: "password", label: "Senha", type: "password", autoComplete: "current-password" },
];

const COMUNS: FieldSpec[] = [
  { name: "nome", label: "Nome completo", autoComplete: "name" },
  {
    name: "telefone",
    label: "Telefone",
    type: "tel",
    autoComplete: "tel",
    placeholder: "(81) 99999-0000",
  },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  {
    name: "senha",
    label: "Senha",
    type: "password",
    autoComplete: "new-password",
    helper: "Mínimo de 6 caracteres.",
  },
  { name: "genero", label: "Gênero", options: GENEROS },
];

const PACIENTE: FieldSpec[] = [
  {
    name: "cpf",
    label: "CPF",
    inputMode: "numeric",
    placeholder: "000.000.000-00",
    helper: "Com ou sem pontos e traço.",
  },
  { name: "data_nascimento", label: "Data de nascimento", type: "date" },
  { name: "tipo_sanguineo", label: "Tipo sanguíneo", options: TIPOS_SANGUINEOS },
  {
    name: "altura",
    label: "Altura (m)",
    inputMode: "decimal",
    placeholder: "1.70",
  },
];

const MEDICO: FieldSpec[] = [
  { name: "crm", label: "CRM", placeholder: "CRM-PE-12345" },
  { name: "especialidade", label: "Especialidade", placeholder: "Cardiologia" },
  { name: "formacao", label: "Formação", placeholder: "UFPE — 2010" },
];

const TITULOS: Record<AuthMode, string> = {
  login: "Entrar na sua conta",
  signupPaciente: "Cadastro de paciente",
  signupMedico: "Cadastro de médico",
};

const ABAS: { modo: AuthMode; label: string }[] = [
  { modo: "login", label: "Entrar" },
  { modo: "signupPaciente", label: "Sou paciente" },
  { modo: "signupMedico", label: "Sou médico" },
];

export function Welcome({
  demo,
  authMode,
  onAuthMode,
  onSubmit,
  onQuickEnter,
}: {
  demo: DemoClient | null;
  authMode: AuthMode;
  onAuthMode: (modo: AuthMode) => void;
  onSubmit: (values: FormValues) => Promise<void>;
  onQuickEnter: (key: DemoProfileKey) => Promise<void>;
}) {
  const campos =
    authMode === "login"
      ? LOGIN
      : [...COMUNS, ...(authMode === "signupPaciente" ? PACIENTE : MEDICO)];

  return (
    <>
      <section className="ca-hero">
        <span className="ca-brand ca-brand--hero">
          <Logo size={40} />
        </span>
        <h1>Cuidado cardíaco que conecta</h1>
        <p>
          Pacientes acompanham medições, consultas e alertas; médicos fazem triagem, atendem e
          revisam o histórico.
        </p>
      </section>

      {demo && (
        <Card className="ca-quick">
          <span className="ca-eyebrow">Demonstração</span>
          <h2>Entrar com um toque</h2>
          <p>
            Os dados são fictícios e ficam só na memória do aparelho: nada é enviado para a
            internet e a demonstração recomeça ao fechar o app.
          </p>
          <div className="ca-quick-list">
            {demo.accounts.map((account) => (
              <button
                key={account.key}
                type="button"
                className="ca-quick-card"
                onClick={() => void onQuickEnter(account.key)}
              >
                <Avatar name={account.profile.nome} />
                <span className="ca-quick-text">
                  <small>{account.key === "paciente" ? "Paciente" : "Médica"}</small>
                  <b>{account.profile.nome}</b>
                  <span>{account.resumo}</span>
                </span>
                <Icon name="chevron-right" size={18} />
              </button>
            ))}
          </div>
          <details className="ca-details">
            <summary>
              <Icon name="clipboard" size={17} />
              Roteiro sugerido para a apresentação
            </summary>
            <ol className="ca-steps">
              <li>
                Como paciente, registre uma medição alta (por exemplo 150/95 mmHg e glicemia 140):
                ela entra no histórico como alerta.
              </li>
              <li>Em Consultas, agende um retorno com a médica.</li>
              <li>
                Troque para o perfil da médica: o alerta e a consulta aparecem na mesma hora.
              </li>
              <li>Em Pacientes, abra o prontuário e mostre a evolução das medições.</li>
              <li>Registre uma triagem vermelha: ela também gera alerta.</li>
            </ol>
          </details>
        </Card>
      )}

      <Card>
        <div className="ca-tabs" role="group" aria-label="Acesso à conta">
          {ABAS.map((aba) => (
            <button
              key={aba.modo}
              type="button"
              className={aba.modo === authMode ? "is-active" : ""}
              aria-pressed={aba.modo === authMode}
              onClick={() => onAuthMode(aba.modo)}
            >
              {aba.label}
            </button>
          ))}
        </div>
        <h2>{TITULOS[authMode]}</h2>
        {demo ? (
          <p className="ca-hint">
            <Icon name="info" size={16} />
            Contas de demonstração: <b>maria@email.com</b> (paciente) e <b>ana@cardiajuda.com</b>{" "}
            (médica), senha <b>123456</b>.
          </p>
        ) : (
          <p className="ca-hint">
            <Icon name="info" size={16} />
            É necessário acesso à internet para entrar.
          </p>
        )}
        <Form
          key={authMode}
          fields={campos}
          submit={onSubmit}
          label={authMode === "login" ? "Entrar" : "Criar conta"}
        />
      </Card>
    </>
  );
}
