import { useState } from "react";
import Icon from "../../src/components/Icon";
import type { Ctx } from "../context";
import { matchesSearch } from "../format";
import { Avatar, Button, EmptyState } from "../ui";

export function Medicos({ ctx }: { ctx: Ctx }) {
  const { data, navigate } = ctx;
  const [busca, setBusca] = useState("");
  const medicos = (data.medicos ?? []).filter((medico) =>
    matchesSearch(busca, medico.nome, medico.especialidade, medico.crm),
  );

  return (
    <>
      <div className="ca-greeting">
        <h1>Médicos</h1>
        <p>Escolha um profissional para agendar sua consulta.</p>
      </div>

      <label className="ca-search">
        <Icon name="search" size={18} />
        <input
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Nome, especialidade ou CRM"
          aria-label="Buscar médico"
        />
      </label>

      {medicos.length ? (
        <div className="ca-list">
          {medicos.map((medico) => (
            <article key={medico.id} className="ca-item">
              <div className="ca-item-head">
                <Avatar name={medico.nome} />
                <div className="ca-item-title">
                  <b>{medico.nome}</b>
                  <small>
                    {medico.especialidade} · {medico.crm}
                  </small>
                </div>
              </div>
              <Button
                variant="secondary"
                block
                onClick={() => navigate("consultas", { doctorId: medico.id })}
              >
                <Icon name="calendar" size={17} />
                Agendar com este médico
              </Button>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="stethoscope"
          title="Nenhum médico encontrado"
          description="Tente outro termo de busca."
        />
      )}
    </>
  );
}
