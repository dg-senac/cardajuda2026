import type {
  Alerta,
  CardapioItem,
  Consulta,
  Lembrete,
  Medicao,
  Medico,
  Paciente,
  Pendencia,
  Plano,
  Profile,
  Triagem,
} from "../types";
import { calculateAge, getMeasurementStatus } from "../../src/lib/validations";
import { isoDate, shiftIsoDate } from "../format";
import type { DemoAccount, DemoProfileKey } from "../types";

/**
 * Dados FICTÍCIOS do protótipo. Nomes, CPFs (válidos apenas para o validador),
 * telefones e emails não pertencem a ninguém: servem só para a apresentação.
 * As datas são relativas a "hoje" para a próxima consulta nunca cair no passado.
 */

export const DEMO_PASSWORD = "123456";

const MEDICO_ANA = "aaaaaaaa-0000-0000-0000-000000000001";
const MEDICO_CARLOS = "aaaaaaaa-0000-0000-0000-000000000002";
const PACIENTE_MARIA = "bbbbbbbb-0000-0000-0000-000000000001";
const PACIENTE_JOAO = "bbbbbbbb-0000-0000-0000-000000000002";
const PACIENTE_JOSE = "bbbbbbbb-0000-0000-0000-000000000003";

export type DemoAccountRecord = DemoAccount & { password: string; destaque: boolean };

export type DemoDatabase = {
  accounts: DemoAccountRecord[];
  pacientes: Paciente[];
  medicos: Medico[];
  aprovados: string[];
  consultas: Consulta[];
  triagens: Triagem[];
  medicoes: Medicao[];
  alertas: Alerta[];
  pendencias: Pendencia[];
  lembretes: Lembrete[];
  cardapio: CardapioItem[];
  planos: Plano[];
  assinaturas: { pacienteId: string; planoId: string }[];
};

const DIAS_SEMANA = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

const CARDAPIO = [
  ["Café da manhã", "Aveia com banana e chia"],
  ["Almoço", "Peixe grelhado, arroz integral e legumes"],
  ["Lanche", "Iogurte natural com frutas vermelhas"],
  ["Jantar", "Sopa de legumes com frango desfiado"],
] as const;

type MedicaoBruta = [diasAtras: number, hora: string, sistolica: number, diastolica: number, glicemia: number];

const MEDICOES: Record<string, MedicaoBruta[]> = {
  [PACIENTE_MARIA]: [
    [0, "07:30", 148, 94, 132],
    [2, "07:40", 136, 88, 105],
    [4, "08:00", 122, 80, 92],
    [6, "07:20", 152, 96, 140],
    [8, "07:50", 118, 76, 88],
    [10, "08:10", 126, 82, 96],
    [12, "07:35", 134, 86, 110],
    [14, "08:05", 120, 78, 90],
    [17, "07:45", 142, 92, 128],
    [19, "08:15", 124, 80, 94],
    [22, "07:30", 130, 84, 102],
    [24, "08:20", 116, 74, 86],
    [27, "07:55", 138, 88, 118],
    [30, "08:00", 121, 79, 91],
  ],
  [PACIENTE_JOAO]: [
    [1, "09:10", 128, 82, 95],
    [5, "09:30", 144, 92, 118],
    [9, "08:50", 130, 85, 101],
  ],
  [PACIENTE_JOSE]: [
    [0, "06:40", 150, 95, 112],
    [3, "07:10", 140, 90, 108],
    [7, "07:00", 132, 84, 99],
    [12, "07:20", 126, 80, 95],
  ],
};

export function createSeed(now: Date = new Date()): DemoDatabase {
  const today = isoDate(now);
  const day = (offset: number) => shiftIsoDate(today, offset);
  const at = (offset: number, time: string) => `${day(offset)}T${time}:00`;
  let sequence = 0;
  const nextId = (prefix: string) => `${prefix}-0000-0000-0000-${String(++sequence).padStart(12, "0")}`;

  const profile = (
    id: string,
    role: Profile["role"],
    nome: string,
    email: string,
    telefone: string,
  ): Profile => ({
    id,
    role,
    nome,
    email,
    telefone,
    avatarUrl: null,
    createdAt: at(-120, "09:00"),
  });

  const medicos: Medico[] = [
    {
      ...profile(MEDICO_ANA, "medico", "Dra. Ana Beatriz Souza", "ana@cardiajuda.com", "81999110001"),
      crm: "CRM-PE-12345",
      especialidade: "Cardiologia",
      formacao: "UFPE — 2010",
      genero: "Feminino",
      avaliacao: 4.9,
      consultasFeitas: 312,
    },
    {
      ...profile(MEDICO_CARLOS, "medico", "Dr. Carlos Mendes", "carlos@cardiajuda.com", "81999110002"),
      crm: "CRM-PE-67890",
      especialidade: "Clínica Geral",
      formacao: "UPE — 2015",
      genero: "Masculino",
      avaliacao: 4.6,
      consultasFeitas: 198,
    },
  ];

  const paciente = (
    id: string,
    nome: string,
    email: string,
    telefone: string,
    cpf: string,
    dataNascimento: string,
    tipoSanguineo: string,
    altura: number,
    genero: string,
    doencasCronicas: string[],
    plano: string | null,
  ): Paciente => ({
    ...profile(id, "paciente", nome, email, telefone),
    cpf,
    dataNascimento,
    idade: calculateAge(dataNascimento),
    tipoSanguineo,
    altura,
    genero,
    doencasCronicas,
    plano,
  });

  const pacientes: Paciente[] = [
    paciente(
      PACIENTE_MARIA,
      "Maria da Silva",
      "maria@email.com",
      "81988220001",
      "52998224725",
      "1958-03-14",
      "O+",
      1.62,
      "Feminino",
      ["Hipertensão", "Diabetes tipo 2"],
      "Premium",
    ),
    paciente(
      PACIENTE_JOAO,
      "João Pereira",
      "joao@email.com",
      "81988220002",
      "11144477735",
      "1975-11-02",
      "A-",
      1.78,
      "Masculino",
      ["Hipertensão"],
      "Básico",
    ),
    paciente(
      PACIENTE_JOSE,
      "José Carlos Lima",
      "jose@email.com",
      "81988220003",
      "39053344705",
      "1949-08-22",
      "B+",
      1.7,
      "Masculino",
      ["Hipertensão", "Insuficiência cardíaca"],
      null,
    ),
  ];

  const nomeDe = (id: string) =>
    [...pacientes, ...medicos].find((p) => p.id === id)?.nome ?? "Desconhecido";

  const consulta = (
    pacienteId: string,
    medicoId: string,
    offset: number,
    horario: string,
    motivo: string,
    status: Consulta["status"],
  ): Consulta => {
    const medico = medicos.find((m) => m.id === medicoId)!;
    return {
      id: nextId("dddddddd"),
      pacienteId,
      medicoId,
      nomePaciente: nomeDe(pacienteId),
      data: day(offset),
      horario,
      profissional: medico.nome,
      especialidade: medico.especialidade,
      motivo,
      status,
      createdAt: at(Math.min(offset, 0) - 1, "12:00"),
    };
  };

  const consultas: Consulta[] = [
    consulta(PACIENTE_MARIA, MEDICO_ANA, 3, "09:00", "Retorno — controle de pressão", "agendada"),
    consulta(PACIENTE_JOAO, MEDICO_ANA, 1, "14:00", "Dor no peito", "agendada"),
    consulta(PACIENTE_JOSE, MEDICO_ANA, 0, "15:30", "Acompanhamento de insuficiência cardíaca", "agendada"),
    consulta(PACIENTE_MARIA, MEDICO_ANA, -2, "08:30", "Remarcada pelo paciente", "cancelada"),
    consulta(PACIENTE_MARIA, MEDICO_ANA, -7, "10:30", "Avaliação de exames", "realizada"),
    consulta(PACIENTE_JOAO, MEDICO_CARLOS, -20, "16:00", "Check-up anual", "realizada"),
    consulta(PACIENTE_JOSE, MEDICO_ANA, -30, "11:00", "Primeira avaliação", "realizada"),
  ];

  const triagem = (
    pacienteId: string,
    medicoId: string,
    offset: number,
    horario: string,
    queixaPrincipal: string,
    classificacao: Triagem["classificacao"],
  ): Triagem => ({
    id: nextId("eeeeeeee"),
    pacienteId,
    medicoId,
    nomePaciente: nomeDe(pacienteId),
    data: day(offset),
    horario,
    profissional: nomeDe(medicoId),
    queixaPrincipal,
    classificacao,
    createdAt: at(offset, horario),
  });

  const triagens: Triagem[] = [
    triagem(PACIENTE_JOSE, MEDICO_ANA, 0, "09:40", "Fadiga e falta de ar", "amarela"),
    triagem(PACIENTE_MARIA, MEDICO_ANA, -1, "08:15", "Tontura e pressão alta", "vermelha"),
    triagem(PACIENTE_JOAO, MEDICO_ANA, -3, "11:00", "Dor de cabeça leve", "amarela"),
    triagem(PACIENTE_MARIA, MEDICO_ANA, -10, "15:45", "Rotina de acompanhamento", "verde"),
    triagem(PACIENTE_JOAO, MEDICO_CARLOS, -12, "16:20", "Check-up de rotina", "verde"),
  ];

  const medicoes: Medicao[] = Object.entries(MEDICOES)
    .flatMap(([pacienteId, linhas]) =>
      linhas.map(([offset, hora, sistolica, diastolica, glicemia]) => ({
        id: nextId("ffffffff"),
        pacienteId,
        sistolica,
        diastolica,
        glicemia,
        status: getMeasurementStatus(sistolica, diastolica, glicemia),
        createdAt: at(offset, hora),
      })),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Alertas seguem a mesma regra da action real: medição fora da faixa e
  // triagem vermelha geram alerta; o resto é histórico ilustrativo.
  const alertas: Alerta[] = [];
  for (const pacienteId of Object.keys(MEDICOES)) {
    const ultima = medicoes.find((m) => m.pacienteId === pacienteId)!;
    if (ultima.status === "normal") continue;
    alertas.push({
      id: nextId("99999999"),
      pacienteId,
      medicoId: null,
      tipo: "medicao",
      titulo: ultima.status === "alerta" ? "Medição com alerta" : "Medição requer atenção",
      descricao: `Pressão ${ultima.sistolica}/${ultima.diastolica} mmHg, Glicemia ${ultima.glicemia} mg/dL`,
      status: ultima.status === "alerta" ? "alerta" : "pendente",
      createdAt: ultima.createdAt,
    });
  }
  for (const t of triagens.filter((item) => item.classificacao === "vermelha")) {
    alertas.push({
      id: nextId("99999999"),
      pacienteId: t.pacienteId,
      medicoId: t.medicoId,
      tipo: "triagem",
      titulo: `Triagem crítica: ${t.nomePaciente}`,
      descricao: t.queixaPrincipal,
      status: "alerta",
      createdAt: t.createdAt,
    });
  }
  alertas.push(
    {
      id: nextId("99999999"),
      pacienteId: PACIENTE_MARIA,
      medicoId: MEDICO_ANA,
      tipo: "glicemia",
      titulo: "Glicemia acima do limite",
      descricao: "Glicemia 132 mg/dL — acima da faixa de referência.",
      status: "pendente",
      createdAt: at(-2, "07:40"),
    },
    {
      id: nextId("99999999"),
      pacienteId: PACIENTE_JOAO,
      medicoId: MEDICO_CARLOS,
      tipo: "medicacao",
      titulo: "Medicação em dia",
      descricao: "Paciente confirmou uso correto dos medicamentos.",
      status: "em_dia",
      createdAt: at(-3, "18:00"),
    },
  );
  alertas.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const pendencia = (pacienteId: string, titulo: string, concluida: boolean, offset: number): Pendencia => ({
    id: nextId("88888888"),
    medicoId: MEDICO_ANA,
    pacienteId,
    titulo,
    concluida,
    createdAt: at(offset, "10:00"),
  });

  const lembretes: Lembrete[] = [
    { id: nextId("77777777"), pacienteId: PACIENTE_MARIA, texto: "Tomar Losartana 50 mg", horario: "08:00", ativo: true },
    { id: nextId("77777777"), pacienteId: PACIENTE_MARIA, texto: "Caminhada leve de 30 minutos", horario: "17:00", ativo: true },
    { id: nextId("77777777"), pacienteId: PACIENTE_MARIA, texto: "Medir pressão arterial", horario: "19:00", ativo: true },
    { id: nextId("77777777"), pacienteId: PACIENTE_JOAO, texto: "Tomar Metformina", horario: "12:30", ativo: true },
    { id: nextId("77777777"), pacienteId: PACIENTE_JOSE, texto: "Tomar diurético", horario: "07:00", ativo: true },
  ];

  const diaSemana = DIAS_SEMANA[now.getDay()];
  const cardapio: CardapioItem[] = CARDAPIO.map(([refeicao, descricao]) => ({
    id: nextId("55555555"),
    diaSemana,
    refeicao,
    descricao,
  }));

  const planos: Plano[] = [
    {
      id: "cccccccc-0000-0000-0000-000000000001",
      nome: "Básico",
      descricao: "Acompanhamento mensal e medições ilimitadas",
      preco: 49.9,
    },
    {
      id: "cccccccc-0000-0000-0000-000000000002",
      nome: "Premium",
      descricao: "Consultas ilimitadas, alertas e nutricionista",
      preco: 129.9,
    },
  ];

  const resumoPaciente = (p: Paciente) =>
    `${p.idade} anos · ${p.doencasCronicas.join(" e ").toLowerCase()}`;
  const resumoMedico = (m: Medico) => `${m.especialidade} · ${m.crm}`;
  const accounts: DemoAccountRecord[] = [
    { key: "paciente", profile: pacientes[0], password: DEMO_PASSWORD, resumo: resumoPaciente(pacientes[0]), destaque: true },
    { key: "medico", profile: medicos[0], password: DEMO_PASSWORD, resumo: resumoMedico(medicos[0]), destaque: true },
    ...pacientes
      .slice(1)
      .map((p) => ({ key: "paciente" as DemoProfileKey, profile: p, password: DEMO_PASSWORD, resumo: resumoPaciente(p), destaque: false })),
    ...medicos
      .slice(1)
      .map((m) => ({ key: "medico" as DemoProfileKey, profile: m, password: DEMO_PASSWORD, resumo: resumoMedico(m), destaque: false })),
  ];

  return {
    accounts,
    pacientes,
    medicos,
    aprovados: [MEDICO_ANA, MEDICO_CARLOS],
    consultas,
    triagens,
    medicoes,
    alertas,
    pendencias: [
      pendencia(PACIENTE_MARIA, "Revisar exames de glicemia de Maria", false, -1),
      pendencia(PACIENTE_JOSE, "Agendar ecocardiograma de José", false, -1),
      pendencia(PACIENTE_JOAO, "Ajustar dose do anti-hipertensivo", false, -2),
      pendencia(PACIENTE_MARIA, "Enviar orientações de dieta", true, -5),
    ],
    lembretes,
    cardapio,
    planos,
    assinaturas: [{ pacienteId: PACIENTE_MARIA, planoId: planos[1].id }],
  };
}
