import * as Dialog from "@radix-ui/react-dialog";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import {
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Info,
  Search,
  X,
} from "lucide-react";
import {
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useId,
  useRef,
} from "react";

import { buttonClassName } from "./button-styles";
import type { ButtonVariant } from "./button-styles";

export function Button({
  children,
  onClick,
  busy = false,
  disabled = false,
  describedBy,
  ariaExpanded,
  ariaLabel,
  variant = "primary",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  busy?: boolean;
  disabled?: boolean;
  describedBy?: string;
  /** Replaces the visible text as the name, e.g. "Remover P0101" for a "Remover" button in a list. */
  ariaLabel?: string;
  /** For a button that shows or hides content, e.g. "Abrir PDF" (task #44). */
  ariaExpanded?: boolean;
  variant?: ButtonVariant;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      className={buttonClassName(variant)}
      disabled={busy || disabled}
      aria-describedby={describedBy}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-busy={busy}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Input({
  label,
  labelDetail,
  error,
  leadingIcon,
  disabled,
  readOnly,
  hint,
  value,
  onChange,
  type = "text",
  autoComplete,
  required,
  placeholder,
  inputMode,
  maxLength,
  onKeyDown,
  onBlur,
  inputRef,
  describedBy,
  needsReview,
}: {
  label: string;
  /** Read only by assistive technology after the visible label, e.g. which line a field belongs to. */
  labelDetail?: string;
  error?: string;
  leadingIcon?: "search";
  disabled?: boolean;
  readOnly?: boolean;
  hint?: string;
  /** With `onChange`, a form controls the value; without, the field keeps its own. */
  value?: string;
  onChange?: (value: string) => void;
  type?: "text" | "search" | "email" | "password";
  autoComplete?: string;
  required?: boolean;
  placeholder?: string;
  inputMode?: "numeric" | "search";
  /** The most characters the field accepts, e.g. an API limit. */
  maxLength?: number;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
  /** To move the focus back to the field, e.g. after an action. */
  inputRef?: Ref<HTMLInputElement>;
  /** The id of text elsewhere that explains the field, e.g. why to check it. */
  describedBy?: string;
  /** Highlights a value the person must check, e.g. one a proposal left out. */
  needsReview?: boolean;
}) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-text-secondary text-sm font-semibold">
        {label}
        {labelDetail && (
          <>
            {" "}
            <span className="sr-only">{labelDetail}</span>
          </>
        )}
      </label>
      <div className="relative min-w-0">
        {leadingIcon && (
          <Search
            aria-hidden="true"
            className="text-text-accent pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2"
          />
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange && ((event) => onChange(event.target.value))}
          autoComplete={autoComplete}
          required={required}
          placeholder={placeholder}
          inputMode={inputMode}
          maxLength={maxLength}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          ref={inputRef}
          className={`rounded-control-v2 duration-feedback focus:border-primary focus:ring-primary-ring min-h-11 w-full min-w-0 border py-2 pe-3 transition-[border-color,box-shadow] focus:ring-4 ${error ? "border-error bg-error-surface" : needsReview ? "border-warning bg-canvas/65" : "border-control-border bg-canvas/65"} ${leadingIcon ? "ps-10" : "ps-3"}`}
          aria-invalid={error ? true : undefined}
          data-review={needsReview ? true : undefined}
          disabled={disabled}
          readOnly={readOnly}
          aria-describedby={
            [describedBy, hint && id + "-hint", error && id + "-error"]
              .filter(Boolean)
              .join(" ") || undefined
          }
        />
      </div>
      {hint && (
        <p id={id + "-hint"} className="text-text-secondary text-sm">
          {hint}
        </p>
      )}
      {error && <Alert>{<span id={id + "-error"}>{error}</span>}</Alert>}
    </div>
  );
}

export type SelectOption = { value: string; label: string };

/**
 * Multi-line text field with the Input contract (DESIGN.md): persistent visible
 * label, hint, a character counter against `limit` that explains the limit
 * instead of cutting the text, and an error tied to the field.
 */
export function Textarea({
  label,
  value,
  onChange,
  hint,
  error,
  limit,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  /** Shows "N/limit"; the field still accepts more so the error can explain it. */
  limit?: number;
  rows?: number;
}) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-text-secondary text-sm font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        rows={rows}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-control-v2 border-control-border bg-canvas/65 duration-feedback focus:border-primary focus:ring-primary-ring min-h-11 w-full min-w-0 resize-y border px-3 py-2 transition-[border-color,box-shadow] focus:ring-4"
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [
            hint && id + "-hint",
            limit !== undefined && id + "-count",
            error && id + "-error",
          ]
            .filter(Boolean)
            .join(" ") || undefined
        }
      />
      {(hint || limit !== undefined) && (
        <div className="text-text-secondary flex flex-wrap justify-between gap-x-3 text-sm">
          {hint && <p id={id + "-hint"}>{hint}</p>}
          {limit !== undefined && (
            <p id={id + "-count"} className="ms-auto tabular-nums">
              {value.length}/{limit}
            </p>
          )}
        </div>
      )}
      {error && <Alert>{<span id={id + "-error"}>{error}</span>}</Alert>}
    </div>
  );
}

/**
 * Native select with the Input contract (DESIGN.md): persistent visible label,
 * control border, 44 px target, and yellow focus.
 */
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-text-secondary text-sm font-semibold">
        {label}
      </label>
      <div className="relative min-w-0">
        {/* Native select without the browser's light arrow: the portal draws
            its own, and the open list uses the dark surface. */}
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="rounded-control-v2 border-control-border bg-canvas/65 duration-feedback focus:border-primary focus:ring-primary-ring [&>option]:bg-surface [&>option]:text-text min-h-11 w-full min-w-0 appearance-none border py-2 ps-3 pe-10 [color-scheme:dark] transition-[border-color,box-shadow] focus:ring-4"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="text-text-accent pointer-events-none absolute inset-e-3 top-1/2 size-4 -translate-y-1/2"
        />
      </div>
    </div>
  );
}

const feedbackStyles = {
  error: { surface: "border-error bg-error-surface", text: "text-error" },
  warning: {
    surface: "border-warning bg-warning-surface",
    text: "text-warning",
  },
  neutral: {
    surface: "border-control-border bg-neutral-surface",
    text: "text-neutral",
  },
  success: {
    surface: "border-success bg-success-surface",
    text: "text-success",
  },
  info: { surface: "border-info bg-info-surface", text: "text-info" },
};

type BannerTone = "error" | "warning" | "neutral";
type ToastTone = "error" | "success";

export function Alert({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: BannerTone;
}) {
  const Icon = tone === "neutral" ? Info : CircleAlert;
  const style = feedbackStyles[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-banner border px-3.5 py-3 ${style.surface} ${style.text}`}
    >
      <Icon aria-hidden="true" size={16} className="me-2 inline" />
      {children}
    </div>
  );
}

export function Toast({
  children,
  tone = "success",
  onDismiss,
}: {
  children?: ReactNode;
  tone?: ToastTone;
  onDismiss?: () => void;
}) {
  if (!children) return null;
  const Icon = tone === "error" ? CircleAlert : CircleCheck;
  const style = feedbackStyles[tone];
  return (
    <div
      className={`rounded-pill bg-glass-strong shadow-toast backdrop-blur-glass text-text flex items-center justify-between gap-2 border py-1 ps-4.5 pe-1 ${tone === "error" ? "border-error" : "border-primary"}`}
    >
      <div role={tone === "error" ? "alert" : "status"}>
        <Icon
          aria-hidden="true"
          size={16}
          className={`me-2 inline ${style.text}`}
        />
        {children}
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dispensar aviso"
          onClick={onDismiss}
          className="rounded-pill hover:bg-primary-tint inline-grid min-h-11 min-w-11 place-items-center"
        >
          <X aria-hidden="true" size={16} />
        </button>
      )}
    </div>
  );
}

export function LoadingIndicator({
  label = "Carregando…",
}: {
  /** What is loading, e.g. "Carregando contratos…". */
  label?: string;
}) {
  return (
    <p role="status" className="text-text-secondary">
      {label}
    </p>
  );
}

const badgeStyles = {
  neutral: "bg-neutral-surface text-neutral",
  info: "bg-info-surface text-info",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  error: "bg-error-surface text-error",
};

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: keyof typeof badgeStyles;
}) {
  return (
    <span
      className={`rounded-pill text-chip inline-flex items-center px-2.25 py-0.5 ${badgeStyles[tone]}`}
    >
      {label}
    </span>
  );
}

export function Tabs({
  sections,
}: {
  sections: { label: string; content: ReactNode }[];
}) {
  return (
    <TabsPrimitive.Root
      defaultValue={sections.length ? "section-0" : undefined}
      className="grid min-w-0 gap-4"
    >
      <TabsPrimitive.List
        aria-label="Detalhes operacionais"
        className="border-hairline flex flex-wrap gap-1 rounded-[18px] border bg-white/4 p-1"
      >
        {sections.map(({ label }, index) => (
          <TabsPrimitive.Trigger
            key={label}
            value={`section-${index}`}
            className="rounded-control-v2 text-text-secondary hover:text-text data-[state=active]:bg-primary data-[state=active]:text-on-primary duration-tab-v2 min-h-11 px-3 py-2 text-sm font-semibold transition-colors"
          >
            {label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {sections.map(({ label, content }, index) => (
        <TabsPrimitive.Content key={label} value={`section-${index}`}>
          {content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}

export function Modal({
  title,
  description,
  children,
  onClose,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const trigger = useRef<HTMLElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="bg-overlay backdrop-blur-overlay fixed inset-0" />
        <Dialog.Content
          onOpenAutoFocus={(event) => {
            trigger.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
            event.preventDefault();
            closeButton.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
          className="rounded-dialog-v2 bg-glass-strong border-primary/25 shadow-floating text-text fixed start-1/2 top-1/2 max-h-[90dvh] w-[min(30rem,90vw)] -translate-x-1/2 -translate-y-1/2 overflow-auto border p-6"
        >
          <Dialog.Title className="font-display text-section-title-v2">
            {title}
          </Dialog.Title>
          {description ? (
            <>
              <Dialog.Description className="text-text-secondary mt-2 text-sm">
                {description}
              </Dialog.Description>
              {children}
            </>
          ) : (
            <Dialog.Description asChild>{children}</Dialog.Description>
          )}
          <Dialog.Close
            ref={closeButton}
            className={`${buttonClassName("secondary")} mt-4`}
          >
            Fechar
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
