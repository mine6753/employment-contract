import { CircleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** 입력 화면들이 함께 쓰는 칸, 버튼 모양 */

const FOCUS = "outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground";
export const SECONDARY = `h-12 shrink-0 rounded-lg border border-foreground/50 px-5 font-medium hover:bg-foreground/5 ${FOCUS}`;

export const PRIMARY = `h-14 rounded-lg bg-foreground px-10 font-semibold text-background hover:bg-foreground/90 ${FOCUS}`;

export function Field(props: {
  id: string;
  label: string;
  need: "필수" | "권장" | "선택";
  error?: string;
  hint?: ReactNode;
  /** 여러 개 중 고르는 칸(라디오)이면 true */
  group?: boolean;
  children: ReactNode;
}) {
  const { id, label, need, error, hint, group, children } = props;
  const Wrapper = group ? "fieldset" : "div";
  const title = (
    <>
      {label} <span className="ml-1 text-caption font-normal text-foreground/70">{need}</span>
    </>
  );
  return (
    <Wrapper>
      {group ? (
        <legend className="mb-2 font-semibold">{title}</legend>
      ) : (
        <label htmlFor={id} className="mb-2 block font-semibold">
          {title}
        </label>
      )}
      {children}
      {error && <ErrorText id={id}>{error}</ErrorText>}
      {hint && (
        <div id={`${id}-hint`} className="mt-2 text-caption text-foreground/70">
          {hint}
        </div>
      )}
    </Wrapper>
  );
}

export function ErrorText({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={`${id}-error`} className="mt-2 flex gap-1.5 font-medium text-status-error">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  );
}

export const describedBy = (id: string, error?: string, hasHint?: boolean) =>
  [error && `${id}-error`, hasHint && `${id}-hint`].filter(Boolean).join(" ") || undefined;

/** 버튼 모양으로 고르는 칸. radio 는 하나만, checkbox 는 여러 개를 골라요. */
export function Choices(props: {
  id: string;
  type?: "radio" | "checkbox";
  options: { value: string; label: string; note?: string | null }[];
  selected: string[];
  error?: string;
  hasHint?: boolean;
  /** 한 줄에 몇 개씩 놓을지 (grid-cols-*) */
  className: string;
  onSelect: (value: string) => void;
}) {
  const { id, type = "radio", options, selected, error, hasHint, className, onSelect } = props;
  return (
    <div className={`grid gap-2 ${className}`}>
      {options.map(({ value, label, note }, i) => (
        <label
          key={value}
          className={`cursor-pointer rounded-lg border py-3 outline-offset-2 has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-foreground ${
            note ? "px-4" : "px-2 text-center"
          } ${error ? "border-status-error" : "border-foreground/50"}`}
        >
          <input
            type={type}
            id={i === 0 ? id : undefined}
            name={id}
            value={value}
            checked={selected.includes(value)}
            onChange={() => onSelect(value)}
            aria-describedby={describedBy(id, error, hasHint)}
            className="sr-only"
          />
          <span className="block font-semibold">{label}</span>
          {note && <span className="block text-caption">{note}</span>}
        </label>
      ))}
    </div>
  );
}

/** input 에 펼쳐 넣는 공통 속성 */
export function controlProps<K extends string>(props: {
  id: K;
  value: string;
  error?: string;
  hasHint?: boolean;
  onChange: (id: K, value: string) => void;
}) {
  const { id, value, error, hasHint, onChange } = props;
  return {
    id,
    name: id,
    value,
    onChange: (e: { target: { value: string } }) => onChange(id, e.target.value),
    "aria-invalid": Boolean(error),
    "aria-describedby": describedBy(id, error, hasHint),
    className: `h-12 w-full rounded-lg border bg-background px-3 text-body ${FOCUS} ${
      error ? "border-status-error" : "border-foreground/50"
    }`,
  };
}

/** 첫 번째 오류 칸으로 이동해요. 오류가 있으면 true */
export function focusFirstError(order: string[], errors: Record<string, string | undefined>) {
  const first = order.find((id) => errors[id]);
  if (first) document.getElementById(first)?.focus();
  return Boolean(first);
}

export function FormActions({ onClear }: { onClear: () => void }) {
  return (
    <div className="border-t border-foreground/10 pt-8">
      <div className="flex flex-col gap-3 sm:flex-row-reverse sm:justify-between">
        <button type="submit" className={PRIMARY}>
          다음
        </button>
        <button type="button" className={`${SECONDARY} sm:h-14`} onClick={onClear}>
          입력 내용 지우기
        </button>
      </div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-8 border-t border-foreground/15 pt-8">
      <h2 className="text-heading font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Check(props: {
  id: string;
  label: string;
  checked: boolean;
  error?: string;
  hint?: ReactNode;
  onToggle: () => void;
}) {
  const { id, label, checked, error, hint, onToggle } = props;
  return (
    <div>
      <label className="flex w-fit cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          id={id}
          className="size-5 accent-foreground"
          checked={checked}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error, Boolean(hint))}
          onChange={onToggle}
        />
        {label}
      </label>
      {error && <ErrorText id={id}>{error}</ErrorText>}
      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-caption text-foreground/70">
          {hint}
        </p>
      )}
    </div>
  );
}

/** 앞 단계에 빈칸이 있으면 알려줘요. */
export function MissingNotice({
  steps,
}: {
  steps: { name: string; href: string; show: boolean }[];
}) {
  const missing = steps.filter(({ show }) => show);
  if (missing.length === 0) return null;
  return (
    <div className="space-y-2 rounded-lg border border-foreground/30 p-4">
      {missing.map(({ name, href }) => (
        <p key={href}>
          {name}에 빈칸이 있어요.{" "}
          <Link href={href} className="font-semibold underline underline-offset-4">
            {name} 마저 적기
          </Link>
        </p>
      ))}
    </div>
  );
}
