import type {
  Dashboard,
  DemoClient,
  DemoProfileKey,
  Medicao,
  PatientRecord,
  Profile,
  RequestPayload,
  Session,
} from "../types";
import {
  calculateAge,
  getMeasurementStatus,
  isUuid,
  isValidIsoDate,
  isValidTime,
  normalizeCpf,
  validateCPF,
  validateEmail,
  validateHeight,
  validateMeasurement,
  validatePhone,
} from "../../src/lib/validations";
import { isoDate } from "../format";
import { createSeed, type DemoDatabase } from "./seed";

/**
 * Backend de mentira do protótipo: guarda tudo em memória e responde às mesmas
 * operações da Edge Function, com as mesmas regras de acesso e validação das
 * Server Actions. Serve para apresentar o app sem banco, sem Supabase e sem
 * internet -- e para testar a UI sem depender de rede.
 *
 * Nada aqui é persistido: ao fechar o app a demonstração volta ao estado inicial.
 */

export type DemoOptions = {
  /** Atraso simulado para os estados de carregamento aparecerem na apresentação. */
  delay?: number;
  now?: () => Date;
};

const FORBIDDEN =
  "Acesso não permitido. Médicos precisam de aprovação e vínculo com o paciente.";
const UNAUTHORIZED = "Entre novamente.";
const CLASSIFICACOES = ["verde", "amarela", "vermelha"];
const TAMANHO_MAXIMO = 500;
const LIMITE_TEXTO = 200;

const pad = (n: number) => String(n).padStart(2, "0");
const localIso = (date: Date) =>
  `${isoDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

const byDateDesc = <T extends { data: string; createdAt: string }>(a: T, b: T) =>
  b.data.localeCompare(a.data) || b.createdAt.localeCompare(a.createdAt);
const byCreatedDesc = <T extends { createdAt: string }>(a: T, b: T) =>
  b.createdAt.localeCompare(a.createdAt);

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return crypto.randomUUID();
  return `00000000-0000-4000-8000-${Math.floor(Math.random() * 1e12)
    .toString(16)
    .padStart(12, "0")}`;
}

export function createDemoClient(options: DemoOptions = {}): DemoClient {
  const delay = options.delay ?? 180;
  const now = options.now ?? (() => new Date());
  let db: DemoDatabase = createSeed(now());
  let currentId: string | null = null;
  let receipts = new Set<string>();

  // Function declaration (não const arrow): só assim o TypeScript estreita o
  // tipo após `if (!x) fail(...)` — o resto do módulo depende disso.
  function fail(message: string): never {
    throw new Error(message);
  }
  const str = (fields: Record<string, string>, key: string) =>
    String(fields[key] ?? "").trim();

  const accountOf = (id: string) => db.accounts.find((a) => a.profile.id === id);
  const current = (): Profile => {
    const account = currentId ? accountOf(currentId) : undefined;
    return account ? account.profile : fail(UNAUTHORIZED);
  };
  const isApproved = (id: string) => db.aprovados.includes(id);
  const requireDoctor = (): Profile => {
    const profile = current();
    if (profile.role !== "medico" || !isApproved(profile.id)) fail(FORBIDDEN);
    return profile;
  };
  const linked = (medicoId: string, pacienteId: string) =>
    db.consultas.some((c) => c.medicoId === medicoId && c.pacienteId === pacienteId);
  const patientAccess = (pacienteId: string) => {
    const profile = current();
    if (profile.role === "paciente") {
      if (profile.id !== pacienteId) fail(FORBIDDEN);
      return;
    }
    if (!isApproved(profile.id) || !linked(profile.id, pacienteId)) fail(FORBIDDEN);
  };
  const medicoesOf = (pacienteId: string, limit: number, offset: number) =>
    db.medicoes
      .filter((m) => m.pacienteId === pacienteId)
      .sort(byCreatedDesc)
      .slice(offset, offset + limit);

  const home = (profile: Profile): Dashboard => {
    if (profile.role === "paciente") {
      return {
        perfil: db.pacientes.find((p) => p.id === profile.id)!,
        consultas: db.consultas.filter((c) => c.pacienteId === profile.id).sort(byDateDesc),
        medicoes: medicoesOf(profile.id, 100, 0),
        lembretes: db.lembretes.filter((l) => l.pacienteId === profile.id && l.ativo),
        cardapio: db.cardapio,
        planos: db.planos,
        medicos: db.medicos
          .filter((m) => isApproved(m.id))
          .sort((a, b) => a.nome.localeCompare(b.nome))
          .map(({ id, nome, especialidade, crm }) => ({ id, nome, especialidade, crm })),
      };
    }
    requireDoctor();
    const agenda = db.consultas.filter((c) => c.medicoId === profile.id).sort(byDateDesc);
    const ids = [...new Set(agenda.map((c) => c.pacienteId))];
    return {
      perfil: db.medicos.find((m) => m.id === profile.id)!,
      consultas: agenda,
      triagens: db.triagens.filter((t) => t.medicoId === profile.id).sort(byDateDesc),
      pacientes: ids
        .map((id) => db.pacientes.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
      pendencias: db.pendencias.filter((p) => p.medicoId === profile.id).sort(byCreatedDesc),
      alertas: db.alertas
        .filter((a) => a.medicoId === profile.id || (!a.medicoId && ids.includes(a.pacienteId)))
        .sort(byCreatedDesc),
    };
  };

  const session = (profile: Profile): Session => ({
    profile,
    approved: profile.role === "medico" && isApproved(profile.id),
  });

  /** Mesma checagem de `validarAgendamento` das actions de consulta. */
  const validarAgendamento = (campos: Record<string, string>) => {
    for (const [label, valor] of Object.entries(campos)) {
      if (!valor) fail(`Preencha o campo ${label}.`);
      if (valor.length > TAMANHO_MAXIMO) fail(`O campo ${label} está longo demais.`);
    }
  };

  const handle = (op: string, payload: RequestPayload): unknown => {
    const fields = payload.fields ?? {};
    switch (op) {
      case "login": {
        const email = str(fields, "email").toLowerCase();
        const password = String(fields.password ?? "");
        if (!email || !password) fail("Preencha email e senha.");
        const account = db.accounts.find((a) => a.profile.email === email);
        if (!account || account.password !== password) fail("Email ou senha inválidos.");
        currentId = account.profile.id;
        return { success: true };
      }

      case "signupPaciente": {
        const nome = str(fields, "nome");
        const cpf = normalizeCpf(str(fields, "cpf"));
        const telefone = str(fields, "telefone");
        const email = str(fields, "email").toLowerCase();
        const senha = String(fields.senha ?? "");
        const dataNascimento = str(fields, "data_nascimento");
        const tipoSanguineo = str(fields, "tipo_sanguineo");
        const alturaTexto = str(fields, "altura").replace(",", ".");
        const genero = str(fields, "genero");
        if (new TextEncoder().encode(senha).length > 72)
          fail("Senha deve ter no máximo 72 bytes (limite bcrypt).");
        if (
          !nome ||
          !cpf ||
          !telefone ||
          !email ||
          !senha ||
          !dataNascimento ||
          !tipoSanguineo ||
          !alturaTexto ||
          !genero
        )
          fail("Preencha todos os campos obrigatórios.");
        if (!validateCPF(cpf)) fail("CPF inválido.");
        if (!validateEmail(email)) fail("Email inválido.");
        if (!validatePhone(telefone)) fail("Telefone inválido.");
        if (senha.length < 6) fail("A senha deve ter no mínimo 6 caracteres.");
        if (!isValidIsoDate(dataNascimento))
          fail("Data de nascimento inválida (use o formato AAAA-MM-DD).");
        const altura = Number(alturaTexto);
        if (!validateHeight(altura))
          fail("Altura inválida: informe em metros, por exemplo 1.70 (a coluna é numeric(5,2)).");
        const idade = calculateAge(dataNascimento);
        if (idade < 0 || idade > 120) fail("Data de nascimento inválida.");
        if (db.accounts.some((a) => a.profile.email === email))
          fail("Já existe uma conta com este email.");
        if (db.pacientes.some((p) => p.cpf === cpf)) fail("Já existe um cadastro com este CPF.");

        const id = newId();
        const profile: Profile = {
          id,
          role: "paciente",
          nome,
          email,
          telefone,
          avatarUrl: null,
          createdAt: localIso(now()),
        };
        db.pacientes.push({
          ...profile,
          cpf,
          dataNascimento,
          idade,
          tipoSanguineo,
          altura,
          genero,
          doencasCronicas: [],
          plano: null,
        });
        db.accounts.push({ key: "paciente", profile, password: senha, resumo: "", destaque: false });
        currentId = id;
        return { success: true };
      }

      case "signupMedico": {
        const nome = str(fields, "nome");
        const crm = str(fields, "crm");
        const especialidade = str(fields, "especialidade");
        const formacao = str(fields, "formacao");
        const telefone = str(fields, "telefone");
        const email = str(fields, "email").toLowerCase();
        const senha = String(fields.senha ?? "");
        const genero = str(fields, "genero");
        if (new TextEncoder().encode(senha).length > 72)
          fail("Senha deve ter no máximo 72 bytes (limite bcrypt).");
        if (!nome || !crm || !especialidade || !formacao || !telefone || !email || !senha || !genero)
          fail("Preencha todos os campos obrigatórios.");
        if (!validateEmail(email)) fail("Email inválido.");
        if (!validatePhone(telefone)) fail("Telefone inválido.");
        if (senha.length < 6) fail("A senha deve ter no mínimo 6 caracteres.");
        if (crm.length < 5) fail("CRM inválido (mínimo 5 caracteres).");
        if (db.accounts.some((a) => a.profile.email === email))
          fail("Já existe uma conta com este email.");
        if (db.medicos.some((m) => m.crm === crm)) fail("Já existe um cadastro com este CRM.");

        const id = newId();
        const profile: Profile = {
          id,
          role: "medico",
          nome,
          email,
          telefone,
          avatarUrl: null,
          createdAt: localIso(now()),
        };
        db.medicos.push({
          ...profile,
          crm,
          especialidade,
          formacao,
          genero,
          avaliacao: 0,
          consultasFeitas: 0,
        });
        db.accounts.push({ key: "medico", profile, password: senha, resumo: "", destaque: false });
        currentId = id;
        return { success: true };
      }

      case "me":
        return session(current());

      case "logout":
        currentId = null;
        return { success: true };

      case "home":
        return home(current());

      case "patient": {
        const profile = current();
        patientAccess(String(payload.id ?? ""));
        const alvo = db.pacientes.find((p) => p.id === payload.id);
        if (!alvo) fail("Paciente não encontrado.");
        const record: PatientRecord = {
          perfil: alvo,
          medicoes: medicoesOf(alvo.id, 100, 0),
          consultas: db.consultas
            .filter((c) => c.medicoId === profile.id && c.pacienteId === alvo.id)
            .sort(byDateDesc),
          triagens: db.triagens
            .filter((t) => t.medicoId === profile.id && t.pacienteId === alvo.id)
            .sort(byDateDesc),
        };
        return record;
      }

      case "measurements": {
        const offset = Number(fields.offset);
        if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1000000) fail(FORBIDDEN);
        const profile = current();
        const pacienteId = fields.paciente_id || profile.id;
        patientAccess(pacienteId);
        return medicoesOf(pacienteId, 100, offset);
      }

      case "measurement": {
        const profile = current();
        if (profile.role !== "paciente") fail("Ação não permitida.");
        const valores = {
          sistolica: str(fields, "sistolica"),
          diastolica: str(fields, "diastolica"),
          glicemia: str(fields, "glicemia"),
        };
        const problema = validateMeasurement(valores);
        if (problema) fail(problema);
        const requestId = str(fields, "request_id");
        if (requestId && !isUuid(requestId)) fail("Pedido inválido.");
        if (requestId) {
          const chave = `${profile.id}:${requestId}`;
          if (receipts.has(chave)) return { success: true };
          receipts.add(chave);
        }
        const sistolica = Number(valores.sistolica);
        const diastolica = Number(valores.diastolica);
        const glicemia = Number(valores.glicemia);
        const status = getMeasurementStatus(sistolica, diastolica, glicemia);
        const createdAt = localIso(now());
        const medicao: Medicao = {
          id: newId(),
          pacienteId: profile.id,
          sistolica,
          diastolica,
          glicemia,
          status,
          createdAt,
        };
        db.medicoes.unshift(medicao);
        if (status !== "normal") {
          db.alertas.unshift({
            id: newId(),
            pacienteId: profile.id,
            medicoId: null,
            tipo: "medicao",
            titulo: status === "alerta" ? "Medição com alerta" : "Medição requer atenção",
            descricao: `Pressão ${sistolica}/${diastolica} mmHg, Glicemia ${glicemia} mg/dL`,
            status: status === "alerta" ? "alerta" : "pendente",
            createdAt,
          });
        }
        return { success: true };
      }

      case "appointment": {
        const profile = current();
        const data = str(fields, "data");
        const horario = str(fields, "horario");
        const motivo = str(fields, "motivo");

        if (profile.role === "medico") {
          requireDoctor();
          const pacienteId = str(fields, "paciente_id");
          if (!isUuid(pacienteId))
            fail("Selecione um paciente válido (digite o nome e escolha um da lista).");
          const alvo = db.pacientes.find((p) => p.id === pacienteId);
          const especialidade = str(fields, "especialidade");
          validarAgendamento({
            nomePaciente: alvo?.nome ?? "",
            data,
            horario,
            profissional: profile.nome,
            especialidade,
            motivo,
          });
          if (!isValidIsoDate(data)) fail("Data inválida (use o formato AAAA-MM-DD).");
          if (!isValidTime(horario)) fail("Horário inválido (use HH:MM).");
          patientAccess(pacienteId);
          if (!alvo) fail("Paciente não encontrado. Selecione um da lista.");
          db.consultas.push({
            id: newId(),
            pacienteId,
            medicoId: profile.id,
            nomePaciente: alvo.nome,
            data,
            horario,
            profissional: profile.nome,
            especialidade,
            motivo,
            status: "agendada",
            createdAt: localIso(now()),
          });
          return { success: true };
        }

        const medicoId = str(fields, "medico_id");
        if (!isUuid(medicoId)) fail("Selecione um médico da lista.");
        const medico = db.medicos.find((m) => m.id === medicoId);
        if (!medico) fail("Médico não encontrado.");
        validarAgendamento({
          data,
          horario,
          profissional: medico.nome,
          especialidade: medico.especialidade,
          motivo,
        });
        if (!isValidIsoDate(data)) fail("Data inválida (use o formato AAAA-MM-DD).");
        if (!isValidTime(horario)) fail("Horário inválido (use HH:MM).");
        if (!isApproved(medico.id)) fail("Este médico ainda aguarda aprovação.");
        if (data < isoDate(now())) fail("A data não pode ser no passado.");
        db.consultas.push({
          id: newId(),
          pacienteId: profile.id,
          medicoId: medico.id,
          nomePaciente: profile.nome,
          data,
          horario,
          profissional: medico.nome,
          especialidade: medico.especialidade,
          motivo,
          status: "agendada",
          createdAt: localIso(now()),
        });
        return { success: true };
      }

      case "triage": {
        const profile = requireDoctor();
        const pacienteId = str(fields, "paciente_id");
        const data = str(fields, "data");
        const horario = str(fields, "horario");
        const queixaPrincipal = str(fields, "queixa_principal");
        const classificacao = str(fields, "classificacao");
        if (!queixaPrincipal || !data || !horario) fail("Preencha todos os campos.");
        if (!isUuid(pacienteId))
          fail("Selecione um paciente válido (digite o nome e escolha um da lista).");
        if (!CLASSIFICACOES.includes(classificacao)) fail("Classificação inválida.");
        if (!isValidIsoDate(data) || !isValidTime(horario))
          fail("Data ou horário em formato inválido.");
        const requestId = str(fields, "request_id");
        if (requestId && !isUuid(requestId)) fail("Pedido inválido.");
        if (requestId) {
          const chave = `${profile.id}:${requestId}`;
          if (receipts.has(chave)) return { success: true };
          receipts.add(chave);
        }
        patientAccess(pacienteId);
        const alvo = db.pacientes.find((p) => p.id === pacienteId);
        if (!alvo) fail("Paciente não encontrado. Selecione um da lista.");
        const createdAt = localIso(now());
        db.triagens.push({
          id: newId(),
          pacienteId,
          medicoId: profile.id,
          nomePaciente: alvo.nome,
          data,
          horario,
          profissional: profile.nome,
          queixaPrincipal,
          classificacao: classificacao as "verde" | "amarela" | "vermelha",
          createdAt,
        });
        if (classificacao === "vermelha") {
          db.alertas.unshift({
            id: newId(),
            pacienteId,
            medicoId: profile.id,
            tipo: "triagem",
            titulo: `Triagem crítica: ${alvo.nome}`,
            descricao: queixaPrincipal,
            status: "alerta",
            createdAt,
          });
        }
        return { success: true };
      }

      case "appointmentStatus": {
        const profile = current();
        if (profile.role !== "medico") fail("Ação não permitida.");
        const status = String(payload.status ?? "");
        if (!isUuid(String(payload.id ?? "")) || !["realizada", "cancelada"].includes(status))
          fail("Parâmetros inválidos.");
        requireDoctor();
        const consulta = db.consultas.find(
          (c) => c.id === payload.id && c.medicoId === profile.id,
        );
        if (!consulta) fail("Esta consulta não existe ou não está no seu nome.");
        if (consulta.status === status) return { success: true };
        if (consulta.status !== "agendada") fail("Consulta finalizada não pode mudar de estado.");
        consulta.status = status as "realizada" | "cancelada";
        if (status === "realizada") {
          const medico = db.medicos.find((m) => m.id === profile.id);
          if (medico) medico.consultasFeitas += 1;
        }
        return { success: true };
      }

      case "pending": {
        const profile = current();
        if (profile.role !== "medico") fail("Ação não permitida.");
        requireDoctor();
        if (!isUuid(String(payload.id ?? "")) || typeof payload.concluida !== "boolean")
          fail("Parâmetros inválidos.");
        const pendencia = db.pendencias.find(
          (p) => p.id === payload.id && p.medicoId === profile.id,
        );
        if (!pendencia) fail("Esta pendência não existe ou não é sua.");
        pendencia.concluida = payload.concluida;
        return { success: true };
      }

      case "profile": {
        const profile = current();
        const nome = str(fields, "nome");
        const telefone = str(fields, "telefone");
        if (!nome || !telefone) fail("Preencha nome e telefone.");
        if (nome.length > LIMITE_TEXTO || telefone.length > LIMITE_TEXTO)
          fail("Nome ou telefone longos demais.");
        if (!validatePhone(telefone)) fail("Telefone inválido.");
        const alvo = [...db.pacientes, ...db.medicos].find((p) => p.id === profile.id)!;
        alvo.nome = nome;
        alvo.telefone = telefone;
        const especialidade = str(fields, "especialidade");
        const formacao = str(fields, "formacao");
        if (profile.role === "medico" && especialidade && formacao) {
          // Paciente/Medico não têm `role` discriminado: busca na tabela certa.
          const medico = db.medicos.find((m) => m.id === profile.id)!;
          medico.especialidade = especialidade;
          medico.formacao = formacao;
        }
        return { success: true };
      }

      case "subscribe": {
        const profile = current();
        if (profile.role !== "paciente") fail("Ação não permitida.");
        if (!isUuid(String(payload.id ?? ""))) fail("Plano inválido.");
        const plano = db.planos.find((p) => p.id === payload.id);
        if (!plano) fail("Este plano não está mais disponível. Recarregue a lista.");
        db.assinaturas = db.assinaturas.filter((a) => a.pacienteId !== profile.id);
        db.assinaturas.push({ pacienteId: profile.id, planoId: plano.id });
        const paciente = db.pacientes.find((p) => p.id === profile.id)!;
        paciente.plano = plano.nome;
        return { success: true };
      }

      default:
        return fail("Operação desconhecida.");
    }
  };

  return {
    mode: "demo",
    accounts: db.accounts
      .filter((a) => a.destaque)
      .map(({ key, profile, resumo }) => ({ key, profile, resumo })),
    async call<T>(op: string, payload: RequestPayload = {}): Promise<T> {
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      return handle(op, payload) as T;
    },
    enterAs(key: DemoProfileKey) {
      const account = db.accounts.find((a) => a.destaque && a.key === key);
      if (!account) fail("Conta de demonstração não encontrada.");
      currentId = account.profile.id;
      return { session: session(account.profile), data: home(account.profile) };
    },
    reset() {
      db = createSeed(now());
      receipts = new Set();
      currentId = null;
    },
  };
}
