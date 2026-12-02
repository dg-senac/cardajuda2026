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
} from "../src/types";

export type {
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
};

/** Resposta da operação `home`: tudo o que as telas do papel logado precisam. */
export type Dashboard = {
  perfil: Paciente | Medico;
  consultas: Consulta[];
  medicoes?: Medicao[];
  medicos?: Pick<Medico, "id" | "nome" | "especialidade" | "crm">[];
  pacientes?: Paciente[];
  planos?: Plano[];
  lembretes?: Lembrete[];
  cardapio?: CardapioItem[];
  triagens?: Triagem[];
  alertas?: Alerta[];
  pendencias?: Pendencia[];
};

/** Prontuário que o médico abre a partir da lista de pacientes. */
export type PatientRecord = {
  perfil: Paciente;
  medicoes: Medicao[];
  consultas: Consulta[];
  triagens: Triagem[];
};

export type Session = { profile: Profile; approved: boolean };

/** Corpo das chamadas: o mesmo formato aceito pela Edge Function. */
export type RequestPayload = {
  fields?: Record<string, string>;
  id?: string;
  status?: string;
  concluida?: boolean;
};

/**
 * Contrato único das duas pontas: a UI não sabe se a resposta veio da Edge
 * Function (modo conectado) ou da memória do aparelho (modo protótipo).
 */
export interface Client {
  readonly mode: "demo" | "connected";
  call<T>(op: string, payload?: RequestPayload): Promise<T>;
}

export type DemoProfileKey = "paciente" | "medico";

export type DemoAccount = {
  key: DemoProfileKey;
  profile: Profile;
  /** Frase curta mostrada no cartão de acesso rápido. */
  resumo: string;
};

export interface DemoClient extends Client {
  readonly mode: "demo";
  /** Contas em destaque na tela inicial (acesso com um toque). */
  readonly accounts: DemoAccount[];
  /** Entra sem digitar nada e devolve a sessão já carregada (deep link e testes). */
  enterAs(key: DemoProfileKey): { session: Session; data: Dashboard };
  /** Volta os dados ao estado inicial da demonstração. */
  reset(): void;
}

export type Screen =
  | "inicio"
  | "consultas"
  | "saude"
  | "medicos"
  | "planos"
  | "perfil"
  | "alertas"
  | "pacientes"
  | "prontuario"
  | "triagens";

export type AuthMode = "login" | "signupPaciente" | "signupMedico";
