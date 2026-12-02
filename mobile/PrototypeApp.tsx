import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Logo from "../src/components/Logo";
import Icon, { type IconName } from "../src/components/Icon";
import { createConnectedClient } from "./client";
import { createDemoClient } from "./demo/store";
import type { Ctx } from "./context";
import type {
  AuthMode,
  Client,
  Dashboard,
  DemoClient,
  DemoProfileKey,
  RequestPayload,
  Screen,
  Session,
} from "./types";
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  Skeleton,
  Toast,
  type ConfirmOptions,
  type FormValues,
} from "./ui";
import { Welcome } from "./screens/Welcome";
import { HomeMedico, HomePaciente } from "./screens/Home";
import { Consultas } from "./screens/Consultas";
import { Saude } from "./screens/Saude";
import { Medicos } from "./screens/Medicos";
import { Planos } from "./screens/Planos";
import { Perfil } from "./screens/Perfil";
import { Alertas } from "./screens/Alertas";
import { Pacientes } from "./screens/Pacientes";
import { Triagens } from "./screens/Triagens";

export type AppProps = {
  /** `demo`: dados fictícios em memória. `connected`: Edge Function do Supabase. */
  mode?: "demo" | "connected";
  supabaseUrl?: string;
  /** Cliente injetado (testes). Quando ausente, é criado a partir de `mode`. */
  client?: Client;
  /** Atalho de apresentação: já abre na conta e na tela informadas. */
  initial?: { profile: DemoProfileKey; screen?: Screen };
};

const ABAS: Record<"paciente" | "medico", Screen[]> = {
  paciente: ["inicio", "consultas", "saude", "medicos"],
  medico: ["inicio", "consultas", "alertas", "pacientes"],
};

const ROTULOS: Record<string, string> = {
  inicio: "Início",
  consultas: "Consultas",
  saude: "Saúde",
  medicos: "Médicos",
  alertas: "Alertas",
  pacientes: "Pacientes",
};

const ICONES: Record<string, IconName> = {
  inicio: "home",
  consultas: "calendar",
  saude: "heart",
  medicos: "stethoscope",
  alertas: "bell",
  pacientes: "users",
};

export default function PrototypeApp({
  mode = "demo",
  supabaseUrl = "",
  client: injected,
  initial,
}: AppProps) {
  const client = useMemo<Client>(
    () => injected ?? (mode === "demo" ? createDemoClient() : createConnectedClient(supabaseUrl)),
    [injected, mode, supabaseUrl],
  );
  const demo = client.mode === "demo" ? (client as DemoClient) : null;
  const [boot] = useState(() =>
    demo && initial ? demo.enterAs(initial.profile) : null,
  );

  const [session, setSession] = useState<Session | null>(boot?.session ?? null);
  const [data, setData] = useState<Dashboard | null>(boot?.data ?? null);
  const [screen, setScreen] = useState<Screen>(initial?.screen ?? "inicio");
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; kind: "success" | "error" } | null>(null);
  const [dialog, setDialog] = useState<{
    options: ConfirmOptions;
    resolve: (confirmed: boolean) => void;
  } | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [selectedPatient, setSelectedPatient] = useState("");

  const isDoctor = session?.profile.role === "medico";
  const podeNavegar = Boolean(session) && (session?.profile.role === "paciente" || session?.approved);

  const notify = useCallback((message: string, kind: "success" | "error" = "success") => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setDialog({ options, resolve });
      }),
    [],
  );

  const closeDialog = (confirmed: boolean) => {
    dialog?.resolve(confirmed);
    setDialog(null);
  };

  const run = useCallback(
    async <T,>(task: () => Promise<T>): Promise<T | undefined> => {
      setBusy(true);
      try {
        return await task();
      } catch (falha) {
        notify((falha as Error).message, "error");
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [notify],
  );

  const refresh = useCallback(async () => {
    setData(await client.call<Dashboard>("home"));
  }, [client]);

  const act = useCallback(
    async (op: string, payload: RequestPayload, successMessage?: string) => {
      await client.call(op, payload);
      await refresh();
      if (successMessage) notify(successMessage);
    },
    [client, refresh, notify],
  );

  const navigate = useCallback(
    (destino: Screen, opcoes?: { doctorId?: string; patientId?: string }) => {
      setScreen(destino);
      if (opcoes?.doctorId !== undefined) setSelectedDoctor(opcoes.doctorId);
      if (opcoes?.patientId !== undefined) setSelectedPatient(opcoes.patientId);
      const raiz = document.scrollingElement ?? document.documentElement;
      if (raiz) raiz.scrollTop = 0;
    },
    [],
  );

  const limparSessao = useCallback(() => {
    setSession(null);
    setData(null);
    setScreen("inicio");
    setAuthMode("login");
    setSelectedDoctor("");
    setSelectedPatient("");
  }, []);

  const enter = async (values: FormValues) => {
    await client.call(authMode, { fields: values });
    const me = await client.call<Session>("me");
    setSession(me);
    setScreen("inicio");
    if (me.profile.role === "paciente" || me.approved) {
      try {
        await refresh();
      } catch (falha) {
        notify((falha as Error).message, "error");
      }
    }
    notify(`Olá, ${me.profile.nome.split(" ")[0]}!`);
  };

  const entrarDemo = async (key: DemoProfileKey) => {
    if (!demo) return;
    const { session: nova, data: painel } = demo.enterAs(key);
    setSession(nova);
    setData(painel);
    setScreen("inicio");
    notify(`Olá, ${nova.profile.nome.split(" ")[0]}!`);
  };

  const logout = async () => {
    try {
      await client.call("logout");
    } catch (falha) {
      // A saída local acontece de qualquer forma: só a revogação remota ficou pendente.
      notify((falha as Error).message, "error");
    } finally {
      limparSessao();
    }
  };

  const resetDemo = () => {
    if (!demo) return;
    demo.reset();
    limparSessao();
    notify("Demonstração reiniciada.");
  };

  // Sessão expirada (modo conectado): a Edge Function responde 401 e o cliente avisa.
  useEffect(() => {
    const expirada = () => {
      limparSessao();
      notify("Sua sessão expirou. Entre novamente.", "error");
    };
    window.addEventListener("session-expired", expirada);
    return () => window.removeEventListener("session-expired", expirada);
  }, [limparSessao, notify]);

  // Botão voltar do Android: sobe um nível; na raiz, minimiza o app.
  useEffect(() => {
    let remover: (() => void) | undefined;
    let cancelado = false;
    void (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      const { App: NativeApp } = await import("@capacitor/app");
      const ouvinte = await NativeApp.addListener("backButton", () => {
        if (screen === "inicio") void NativeApp.minimizeApp();
        else setScreen("inicio");
      });
      if (cancelado) void ouvinte.remove();
      else remover = () => void ouvinte.remove();
    })();
    return () => {
      cancelado = true;
      remover?.();
    };
  }, [screen]);

  const ctx: Ctx = {
    client,
    session: session!,
    data: data!,
    isDoctor: Boolean(isDoctor),
    busy,
    selectedDoctor,
    selectedPatient,
    navigate,
    notify,
    confirm,
    refresh,
    act,
    run,
    setData,
    logout,
    resetDemo,
  };

  const abas = ABAS[isDoctor ? "medico" : "paciente"];
  const alertasAtivos = (data?.alertas ?? []).filter((a) => a.status === "alerta").length;

  return (
    <div className="proto">
      <div className="ca-top">
        {demo && (
          <div className="ca-banner" role="status">
            <Icon name="info" size={15} />
            <span>Protótipo de apresentação · dados fictícios</span>
          </div>
        )}
        <header className="ca-header">
          {podeNavegar && screen !== "inicio" ? (
            <button
              type="button"
              className="ca-icon-btn"
              aria-label="Voltar ao início"
              onClick={() => setScreen("inicio")}
            >
              <Icon name="arrow-left" size={20} />
            </button>
          ) : (
            <span className="ca-header-spacer" />
          )}
          <span className="ca-brand">
            <Logo size={24} />
          </span>
          {session ? (
            <button
              type="button"
              className="ca-avatar-btn"
              aria-label="Abrir meu perfil"
              onClick={() => setScreen("perfil")}
            >
              <Avatar name={session.profile.nome} size="sm" />
            </button>
          ) : (
            <span className="ca-header-spacer" />
          )}
        </header>
      </div>

      <main className="ca-main">
        {!session ? (
          <Welcome
            demo={demo}
            authMode={authMode}
            onAuthMode={setAuthMode}
            onSubmit={enter}
            onQuickEnter={entrarDemo}
          />
        ) : !podeNavegar ? (
          <Card className="ca-pending">
            <span className="ca-empty-icon">
              <Icon name="clock" size={22} />
            </span>
            <h1>Cadastro recebido</h1>
            <p>
              Seu acesso médico aguarda aprovação administrativa. Seus dados foram preservados.
              Após a aprovação, saia e entre novamente.
            </p>
            <Button variant="secondary" onClick={() => void logout()}>
              Sair
            </Button>
          </Card>
        ) : !data ? (
          <Skeleton lines={4} />
        ) : (
          <>
            {screen === "inicio" &&
              (isDoctor ? <HomeMedico ctx={ctx} /> : <HomePaciente ctx={ctx} />)}
            {screen === "consultas" && <Consultas ctx={ctx} />}
            {screen === "saude" && <Saude ctx={ctx} />}
            {screen === "medicos" && <Medicos ctx={ctx} />}
            {screen === "planos" && <Planos ctx={ctx} />}
            {screen === "perfil" && <Perfil ctx={ctx} />}
            {screen === "alertas" && <Alertas ctx={ctx} />}
            {screen === "pacientes" && <Pacientes ctx={ctx} />}
            {screen === "triagens" && <Triagens ctx={ctx} />}
          </>
        )}
        <footer className="ca-footer">
          {demo
            ? "Protótipo de apresentação: dados fictícios, sem conexão. "
            : "Este aplicativo exige internet. "}
          Em emergência, ligue 192.
        </footer>
      </main>

      {podeNavegar && data && (
        <nav className="ca-nav" aria-label="Navegação principal">
          {abas.map((aba) => (
            <button
              key={aba}
              type="button"
              className={aba === screen ? "is-active" : ""}
              aria-current={aba === screen ? "page" : undefined}
              onClick={() => navigate(aba)}
            >
              <Icon name={ICONES[aba]} size={22} />
              <span>{ROTULOS[aba]}</span>
              {aba === "alertas" && alertasAtivos > 0 && (
                <span className="ca-nav-badge" aria-label={`${alertasAtivos} alertas`}>
                  {alertasAtivos}
                </span>
              )}
            </button>
          ))}
        </nav>
      )}

      {toast && <Toast message={toast.message} kind={toast.kind} />}
      {dialog && <ConfirmDialog options={dialog.options} onClose={closeDialog} />}
    </div>
  );
}
