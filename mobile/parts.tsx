import { useState } from "react";
import Icon from "../src/components/Icon";
import type { Alerta, Consulta, Medicao, Paciente } from "./types";
import { dateBR, dateTimeBR, relativeDayBR } from "./format";
import { Button, EmptyState, StatusBadge } from "./ui";
import { EvolutionChart } from "./Charts";

/** Cartões de domínio compartilhados pelas telas. */

export function ConsultaCard({
  consulta,
  isDoctor,
  busy = false,
  onStatus,
}: {
  consulta: Consulta;
  isDoctor: boolean;
  busy?: boolean;
  onStatus?: (consulta: Consulta, status: "realizada" | "cancelada") => void;
}) {
  return (
    <article className="ca-item">
      <div className="ca-item-head">
        <span className="ca-item-icon">
          <Icon name="calendar" size={18} />
        </span>
        <div className="ca-item-title">
          <b>
            {dateBR(consulta.data)} · {consulta.horario}
          </b>
          <small>{relativeDayBR(consulta.data)}</small>
        </div>
        <StatusBadge status={consulta.status} />
      </div>
      <p className="ca-item-line">
        <Icon name={isDoctor ? "users" : "stethoscope"} size={15} />
        {isDoctor ? consulta.nomePaciente : consulta.profissional} · {consulta.especialidade}
      </p>
      <p className="ca-item-text">{consulta.motivo}</p>
      {isDoctor && consulta.status === "agendada" && onStatus && (
        <div className="ca-item-actions">
          <Button disabled={busy} onClick={() => onStatus(consulta, "realizada")}>
            <Icon name="check" size={17} />
            Marcar realizada
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => onStatus(consulta, "cancelada")}>
            Cancelar
          </Button>
        </div>
      )}
    </article>
  );
}

export function MedicaoItem({ medicao }: { medicao: Medicao }) {
  return (
    <article className={`ca-item ca-item--${medicao.status}`}>
      <div className="ca-item-head">
        <span className="ca-item-icon">
          <Icon name="heart" size={18} />
        </span>
        <div className="ca-item-title">
          <b>
            {medicao.sistolica}/{medicao.diastolica} mmHg
          </b>
          <small>{dateTimeBR(medicao.createdAt)}</small>
        </div>
        <StatusBadge status={medicao.status} />
      </div>
      <p className="ca-item-line">
        <Icon name="drop" size={15} />
        Glicemia {medicao.glicemia} mg/dL
      </p>
    </article>
  );
}

export function AlertaCard({ alerta, paciente }: { alerta: Alerta; paciente?: string }) {
  const tone =
    alerta.status === "alerta" ? "alerta" : alerta.status === "pendente" ? "atencao" : "normal";
  return (
    <article className={`ca-item ca-item--${tone}`}>
      <div className="ca-item-head">
        <span className="ca-item-icon">
          <Icon name="bell" size={18} />
        </span>
        <div className="ca-item-title">
          <b>{alerta.titulo}</b>
          <small>
            {dateTimeBR(alerta.createdAt)}
            {paciente ? ` · ${paciente}` : ""}
          </small>
        </div>
        <StatusBadge status={alerta.status} />
      </div>
      <p className="ca-item-text">{alerta.descricao}</p>
    </article>
  );
}

export function PacienteItem({
  paciente,
  busy = false,
  onOpen,
}: {
  paciente: Paciente;
  busy?: boolean;
  onOpen: (paciente: Paciente) => void;
}) {
  return (
    <button className="ca-person" disabled={busy} onClick={() => onOpen(paciente)}>
      <span className="ca-avatar ca-avatar--md" aria-hidden="true">
        {paciente.nome.trim()[0]?.toUpperCase() ?? "?"}
      </span>
      <span className="ca-person-text">
        <b>{paciente.nome}</b>
        <small>
          {paciente.idade} anos · {paciente.tipoSanguineo}
          {paciente.doencasCronicas.length > 0
            ? ` · ${paciente.doencasCronicas.join(", ")}`
            : ""}
        </small>
      </span>
      <Icon name="chevron-right" size={18} />
    </button>
  );
}

/** Gráfico + lista paginada de medições. `onMore` busca a próxima página no backend. */
export function Measurements({
  rows,
  onMore,
}: {
  rows: Medicao[];
  onMore?: () => Promise<void>;
}) {
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  return (
    <>
      <EvolutionChart rows={rows} />
      {rows.length === 0 ? (
        <EmptyState
          icon="heart"
          title="Nenhuma medição registrada"
          description="Registre pressão e glicemia para acompanhar a evolução."
        />
      ) : (
        <div className="ca-list">
          {rows.slice(0, limit).map((medicao) => (
            <MedicaoItem key={medicao.id} medicao={medicao} />
          ))}
        </div>
      )}
      {onMore && limit >= rows.length && (
        <Button
          variant="secondary"
          block
          disabled={loading}
          onClick={async () => {
            setLoading(true);
            setError("");
            try {
              await onMore();
              setLimit(limit + 100);
            } catch (failure) {
              setError((failure as Error).message);
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? "Carregando…" : "Buscar mais registros"}
        </Button>
      )}
      {error && (
        <p role="alert" className="ca-form-error">
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}
      {rows.length > limit && (
        <Button variant="secondary" block onClick={() => setLimit(limit + 10)}>
          Carregar mais
        </Button>
      )}
    </>
  );
}
