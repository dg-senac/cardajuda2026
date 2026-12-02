import { useState } from "react";
import type { Medicao } from "./types";
import { dateBR } from "./format";
import { Segmented } from "./ui";

const W = 320;
const H = 190;
const LEFT = 34;
const RIGHT = 10;
const TOP = 14;
const BOTTOM = 34;
const PLOT_W = W - LEFT - RIGHT;
const PLOT_H = H - TOP - BOTTOM;

type Serie = { label: string; color: string; values: number[] };

/** Arredonda a faixa do eixo para múltiplos de 10 e deixa folga nas pontas. */
function faixa(values: number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 10);
  const lo = Math.max(0, Math.floor((min - span * 0.15) / 10) * 10);
  const hi = Math.ceil((max + span * 0.15) / 10) * 10;
  return { lo, hi: hi === lo ? lo + 10 : hi };
}

/**
 * Evolução das últimas medições. Os pontos são os registros reais do paciente:
 * nada aqui é interpolação clínica nem diagnóstico.
 */
export function EvolutionChart({ rows }: { rows: Medicao[] }) {
  const [modo, setModo] = useState<"pressao" | "glicemia">("pressao");
  if (rows.length < 2) return null;

  const pontos = rows.slice(0, 14).reverse();
  const series: Serie[] =
    modo === "pressao"
      ? [
          { label: "Sistólica", color: "#8B008B", values: pontos.map((p) => p.sistolica) },
          { label: "Diastólica", color: "#D62839", values: pontos.map((p) => p.diastolica) },
        ]
      : [{ label: "Glicemia", color: "#E09400", values: pontos.map((p) => p.glicemia) }];
  const { lo, hi } = faixa(series.flatMap((serie) => serie.values));
  const x = (index: number) =>
    LEFT + (pontos.length === 1 ? PLOT_W / 2 : (index * PLOT_W) / (pontos.length - 1));
  const y = (value: number) => TOP + PLOT_H - ((value - lo) / (hi - lo)) * PLOT_H;
  const marcas = [lo, Math.round((lo + hi) / 2), hi];
  const unidade = modo === "pressao" ? "mmHg" : "mg/dL";
  const ultima = series[0].values[series[0].values.length - 1];

  return (
    <div className="ca-chart">
      <Segmented
        label="Série do gráfico"
        value={modo}
        onChange={setModo}
        options={[
          { value: "pressao", label: "Pressão" },
          { value: "glicemia", label: "Glicemia" },
        ]}
      />
      <figure>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Evolução de ${series.map((s) => s.label).join(" e ")} nas últimas ${pontos.length} medições. Último valor: ${ultima} ${unidade}.`}
        >
          {marcas.map((marca) => (
            <g key={marca}>
              <line x1={LEFT} x2={W - RIGHT} y1={y(marca)} y2={y(marca)} className="ca-chart-grid" />
              <text x={LEFT - 6} y={y(marca) + 4} textAnchor="end" className="ca-chart-label">
                {marca}
              </text>
            </g>
          ))}
          {series.map((serie) => (
            <polyline
              key={serie.label}
              fill="none"
              stroke={serie.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={serie.values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
            />
          ))}
          {series.map((serie) =>
            serie.values.map((value, index) => (
              <circle key={`${serie.label}-${index}`} cx={x(index)} cy={y(value)} r="3.5" fill={serie.color}>
                <title>{`${serie.label}: ${value} ${unidade} em ${dateBR(pontos[index].createdAt)}`}</title>
              </circle>
            )),
          )}
          <text x={LEFT} y={H - 10} className="ca-chart-label">
            {dateBR(pontos[0].createdAt)}
          </text>
          <text x={W - RIGHT} y={H - 10} textAnchor="end" className="ca-chart-label">
            {dateBR(pontos[pontos.length - 1].createdAt)}
          </text>
        </svg>
        <figcaption>
          {series.map((serie) => (
            <span key={serie.label} className="ca-legend">
              <i style={{ background: serie.color }} />
              {serie.label}
            </span>
          ))}
          <span className="ca-legend-unit">{unidade}</span>
        </figcaption>
      </figure>
    </div>
  );
}
