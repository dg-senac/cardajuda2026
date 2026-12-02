import type { Dispatch, SetStateAction } from "react";
import type { ConfirmOptions } from "./ui";
import type { Client, Dashboard, RequestPayload, Screen, Session } from "./types";

/** O que cada tela recebe do shell. */
export type Ctx = {
  client: Client;
  session: Session;
  data: Dashboard;
  isDoctor: boolean;
  busy: boolean;
  /** Médico pré-selecionado ao abrir "Consultas" a partir da lista de médicos. */
  selectedDoctor: string;
  /** Paciente pré-selecionado ao abrir "Triagens" a partir do prontuário. */
  selectedPatient: string;
  navigate: (screen: Screen, options?: { doctorId?: string; patientId?: string }) => void;
  notify: (message: string, kind?: "success" | "error") => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  refresh: () => Promise<void>;
  /** Chama a operação, recarrega o painel e avisa se deu certo. Lança em caso de falha. */
  act: (op: string, payload: RequestPayload, successMessage?: string) => Promise<void>;
  /** Roda uma tarefa com o estado "ocupado" e transforma falha em aviso. */
  run: <T>(task: () => Promise<T>) => Promise<T | undefined>;
  setData: Dispatch<SetStateAction<Dashboard | null>>;
  logout: () => Promise<void>;
  resetDemo: () => void;
};
