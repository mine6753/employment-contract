import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

/** 입력 화면들이 함께 쓰는 칸, 버튼 모양 */

const FOCUS = "outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground";
export const SECONDARY = `h-12 shrink-0 rounded-lg border border-foreground/50 px-5 font-medium hover:bg-foreground/5 ${FOCUS}`;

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
      {error && (
        <p id={`${id}-error`} className="mt-2 flex gap-1.5 font-medium">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-status-error" />
          {error}
        </p>
      )}
      {hint && (
        <div id={`${id}-hint`} className="mt-2 text-caption text-foreground/70">
          {hint}
        </div>
      )}
    </Wrapper>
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
    "aria-describedby":
      [error && `${id}-error`, hasHint && `${id}-hint`].filter(Boolean).join(" ") || undefined,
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

export function FormActions({ onClear, status }: { onClear: () => void; status?: string }) {
  return (
    <div className="border-t border-foreground/10 pt-8">
      <div className="flex flex-col gap-3 sm:flex-row-reverse sm:justify-between">
        <button
          type="submit"
          className={`h-14 rounded-lg bg-foreground px-10 font-semibold text-background hover:bg-foreground/90 ${FOCUS}`}
        >
          다음
        </button>
        <button type="button" className={`${SECONDARY} sm:h-14`} onClick={onClear}>
          입력 내용 지우기
        </button>
      </div>
      <p role="status" className="mt-4 font-medium empty:hidden">
        {status}
      </p>
    </div>
  );
}
