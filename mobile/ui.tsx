import React, { useState } from "react";
import Icon, { type IconName } from "../src/components/Icon";

/** Blocos visuais do protótipo. As classes `ca-*` vivem em www/style.css. */

export type Tone = "normal" | "warn" | "alert" | "info" | "muted";

const STATUS: Record<string, { label: string; tone: Tone }> = {
  normal: { label: "Normal", tone: "normal" },
  atencao: { label: "Atenção", tone: "warn" },
  alerta: { label: "Alerta", tone: "alert" },
  agendada: { label: "Agendada", tone: "info" },
  realizada: { label: "Realizada", tone: "normal" },
  cancelada: { label: "Cancelada", tone: "muted" },
  verde: { label: "Verde", tone: "normal" },
  amarela: { label: "Amarela", tone: "warn" },
  vermelha: { label: "Vermelha", tone: "alert" },
  pendente: { label: "Pendente", tone: "warn" },
  em_dia: { label: "Em dia", tone: "normal" },
};

export function statusLabel(status: string): string {
  return STATUS[status]?.label ?? status;
}

export function StatusBadge({ status }: { status: string }) {
  const meta = STATUS[status] ?? { label: status, tone: "muted" as Tone };
  return <span className={`ca-badge ca-badge--${meta.tone}`}>{meta.label}</span>;
}

export function Card({
  children,
  className = "",
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`ca-card ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  block?: boolean;
};

export function Button({
  children,
  variant = "primary",
  block = false,
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`ca-btn ca-btn--${variant}${block ? " ca-btn--block" : ""} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="ca-section-head">
      <h2 className="ca-section-title">{children}</h2>
      {action}
    </div>
  );
}

export function EmptyState({
  icon = "info",
  title,
  description,
  action,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ca-empty">
      <span className="ca-empty-icon">
        <Icon name={icon} size={22} />
      </span>
      <p className="ca-empty-title">{title}</p>
      {description && <p className="ca-empty-text">{description}</p>}
      {action}
    </div>
  );
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const text =
    parts.length === 0
      ? "?"
      : parts.length === 1
        ? parts[0][0].toUpperCase()
        : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (
    <span className={`ca-avatar ca-avatar--${size}`} aria-hidden="true">
      {text}
    </span>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="ca-segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={option.value === value ? "is-active" : ""}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export type FieldSpec = {
  name: string;
  label: string;
  type?: "text" | "password" | "email" | "tel" | "date" | "time" | "number";
  options?: { value: string; label: string }[];
  helper?: string;
  placeholder?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  defaultValue?: string;
  min?: number;
  max?: number;
  required?: boolean;
  readOnly?: boolean;
};

export type FormValues = Record<string, string>;

/**
 * Formulário declarativo. Cada envio leva um `request_id` que só muda depois do
 * sucesso: se a rede cair e a pessoa reenviar, o backend reconhece o recibo e
 * não duplica a operação.
 */
export function Form({
  fields,
  submit,
  label,
  children,
  defaults = {},
  onSuccess,
  submitLabel,
}: {
  fields: FieldSpec[];
  submit: (values: FormValues) => Promise<void>;
  label: string;
  children?: React.ReactNode;
  defaults?: FormValues;
  onSuccess?: () => void;
  submitLabel?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const hasPassword = fields.some((field) => field.type === "password");

  return (
    <form
      className="ca-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const values = Object.fromEntries(new FormData(event.currentTarget)) as FormValues;
        values.request_id = requestId;
        setBusy(true);
        setError("");
        try {
          await submit(values);
          setRequestId(crypto.randomUUID());
          onSuccess?.();
        } catch (failure) {
          setError((failure as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {fields.map((field) => {
        const id = `campo-${field.name}`;
        const required = field.required !== false;
        const value = defaults[field.name] ?? field.defaultValue ?? "";
        return (
          <div className="ca-field" key={field.name}>
            <label htmlFor={id}>{field.label}</label>
            {field.options ? (
              <select id={id} name={field.name} defaultValue={value} required={required}>
                <option value="">Selecione</option>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={id}
                name={field.name}
                type={field.type === "password" && showPassword ? "text" : field.type || "text"}
                required={required}
                maxLength={500}
                defaultValue={value}
                placeholder={field.placeholder}
                inputMode={field.inputMode}
                autoComplete={field.autoComplete}
                min={field.min}
                max={field.max}
                readOnly={field.readOnly}
              />
            )}
            {field.helper && <small className="ca-field-hint">{field.helper}</small>}
          </div>
        );
      })}
      {children}
      {hasPassword && (
        <button
          type="button"
          className="ca-link"
          aria-pressed={showPassword}
          onClick={() => setShowPassword(!showPassword)}
        >
          {showPassword ? "Ocultar senha" : "Mostrar senha"}
        </button>
      )}
      {error && (
        <p role="alert" className="ca-form-error">
          <Icon name="alert" size={18} />
          {error}
        </p>
      )}
      <Button type="submit" block disabled={busy}>
        {busy ? "Aguarde…" : submitLabel ?? label}
      </Button>
    </form>
  );
}

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

export function ConfirmDialog({
  options,
  onClose,
}: {
  options: ConfirmOptions;
  onClose: (confirmed: boolean) => void;
}) {
  return (
    <div className="ca-modal-backdrop" onClick={() => onClose(false)}>
      <div
        className="ca-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ca-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="ca-modal-title">{options.title}</h2>
        <p>{options.message}</p>
        <div className="ca-modal-actions">
          <Button variant="secondary" onClick={() => onClose(false)}>
            {options.cancelLabel ?? "Cancelar"}
          </Button>
          <Button
            variant={options.danger ? "danger" : "primary"}
            onClick={() => onClose(true)}
          >
            {options.confirmLabel ?? "Confirmar"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Toast({ message, kind }: { message: string; kind: "success" | "error" }) {
  return (
    <div className={`ca-toast ca-toast--${kind}`} role="status" aria-live="polite">
      <Icon name={kind === "success" ? "check" : "alert"} size={18} />
      <span>{message}</span>
    </div>
  );
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="ca-skeleton" aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  );
}
