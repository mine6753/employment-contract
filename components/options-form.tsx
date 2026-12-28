"use client";

import { ArrowDown, ArrowUp, ChevronDown, Plus, TriangleAlert, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  Check,
  Field,
  FormActions,
  SECONDARY,
  Section,
  controlProps,
  focusFirstError,
} from "@/components/form-field";
import { EMPTY_CONTRACT, getContract, subscribeContract } from "@/lib/contract";
import {
  EMPTY_OPTIONS,
  EXTRA_GROUPS,
  RULE_GROUPS,
  addClause,
  bodyId,
  changeClause,
  changeDetail,
  clauseText,
  detailId,
  findIssues,
  getOptions,
  moveClause,
  removeClause,
  resetOptions,
  subscribeOptions,
  titleId,
  toggleExtra,
  validateOptions,
  type CustomClause,
  type OptionErrors,
} from "@/lib/options";

const ICON_BUTTON =
  "flex size-11 items-center justify-center rounded-lg border border-foreground/50 outline-offset-2 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:opacity-30";

/** 화면이 바뀐 다음에 이동해요. */
const focusLater = (...ids: string[]) =>
  setTimeout(() => {
    const target = ids
      .map((id) => document.getElementById(id))
      .find((el) => el && !(el as HTMLButtonElement).disabled);
    target?.focus();
  });

/** 법에 어긋날 수 있는 표현을 적는 즉시 알려줘요. */
function Issues({ text }: { text: string }) {
  const issues = findIssues(text);
  return (
    <div aria-live="polite" className="space-y-2 empty:hidden">
      {issues.map(({ block, message }) => (
        <p
          key={message}
          className={`flex gap-2 rounded-lg border p-3 text-caption ${
            block ? "border-status-error" : "border-foreground/30"
          }`}
        >
          <TriangleAlert
            aria-hidden
            className={`mt-0.5 size-4 shrink-0 ${block ? "text-status-error" : ""}`}
          />
          <span>
            <strong className="font-semibold">
              {block ? "넣을 수 없어요. " : "확인해 주세요. "}
            </strong>
            {message}
          </span>
        </p>
      ))}
    </div>
  );
}

function ClauseCard(props: {
  clause: CustomClause;
  index: number;
  count: number;
  /** 계약서에서 고른 특약 다음에 이어지는 번호 */
  number: number;
  errors: OptionErrors;
  onChange: (id: string) => void;
}) {
  const { clause, index, count, number, errors, onChange } = props;
  const { id, title, body } = clause;
  const name = `특약 ${index + 1}`;
  const up = `clause-${id}-up`;
  const down = `clause-${id}-down`;
  const blocked = findIssues(`${title}\n${body}`).some(({ block }) => block);

  const titleProps = controlProps({
    id: titleId(clause),
    value: title,
    error: errors[titleId(clause)],
    onChange: (field, next) => {
      changeClause(id, { title: next });
      onChange(field);
    },
  });
  const bodyProps = controlProps({
    id: bodyId(clause),
    value: body,
    error: errors[bodyId(clause)],
    onChange: (field, next) => {
      changeClause(id, { body: next });
      onChange(field);
    },
  });

  function remove() {
    if ((title || body) && !window.confirm(`${name}을 삭제할까요?`)) return;
    removeClause(id);
    focusLater("add-clause");
  }

  return (
    <li className="space-y-5 rounded-lg border border-foreground/30 p-4">
      <div className="flex items-center gap-2">
        <h3 className="mr-auto font-semibold">{name}</h3>
        <button
          type="button"
          id={up}
          className={ICON_BUTTON}
          disabled={index === 0}
          aria-label={`${name} 위로 옮기기`}
          onClick={() => {
            moveClause(id, -1);
            focusLater(up, down);
          }}
        >
          <ArrowUp aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          id={down}
          className={ICON_BUTTON}
          disabled={index === count - 1}
          aria-label={`${name} 아래로 옮기기`}
          onClick={() => {
            moveClause(id, 1);
            focusLater(down, up);
          }}
        >
          <ArrowDown aria-hidden className="size-5" />
        </button>
        <button type="button" className={ICON_BUTTON} aria-label={`${name} 삭제`} onClick={remove}>
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <Field id={titleId(clause)} label="제목" need="필수" error={errors[titleId(clause)]}>
        <input {...titleProps} maxLength={50} placeholder="예: 퇴사 알림" autoComplete="off" />
      </Field>
      <Field id={bodyId(clause)} label="내용" need="필수" error={errors[bodyId(clause)]}>
        <textarea
          {...bodyProps}
          className={bodyProps.className.replace("h-12", "min-h-28 py-3")}
          maxLength={500}
          placeholder="예: 그만두려는 경우 가능하면 30일 전에 알려 주세요."
        />
      </Field>
      <Issues text={`${title}\n${body}`} />
      {(title.trim() || body.trim()) && !blocked && (
        <div className="rounded-lg bg-foreground/5 p-4">
          <p className="text-caption text-foreground/70">계약서에 들어갈 모습</p>
          <p className="mt-2 font-semibold wrap-anywhere">
            {number}. {title.trim()}
          </p>
          <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{body.trim()}</p>
        </div>
      )}
    </li>
  );
}

/** 규정과 특약 선택 화면 (기획서 4-5) */
export function OptionsForm() {
  const router = useRouter();
  const value = useSyncExternalStore(subscribeOptions, getOptions, () => EMPTY_OPTIONS);
  const contract = useSyncExternalStore(subscribeContract, getContract, () => EMPTY_CONTRACT);
  const [errors, setErrors] = useState<OptionErrors>({});

  const { picked, details, custom } = value;

  function clearError(id: string) {
    setErrors((prev) => ({ ...prev, [id]: undefined }));
  }

  function toggle(id: string) {
    toggleExtra(id);
    clearError(detailId(id));
  }

  function submit() {
    const found = validateOptions(getOptions());
    setErrors(found);
    if (!focusFirstError(Object.keys(found), found)) router.push("/contracts/preview");
  }

  function clear() {
    if (!window.confirm("고른 특약과 직접 쓴 특약을 모두 지울까요?")) return;
    resetOptions();
    setErrors({});
  }

  return (
    <form
      noValidate
      className="space-y-10"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Section title="이디야 근로규정">
        <p>모든 계약서에 들어가는 필수 규정이에요.</p>
        {RULE_GROUPS.map(({ title, items }) => (
          <div key={title}>
            <h3 className="mb-3 font-semibold">{title}</h3>
            <ol className="divide-y divide-foreground/10 border-y border-foreground/10">
              {items.map(({ id, title: name, text }) => (
                <li key={id}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground [&::-webkit-details-marker]:hidden">
                      {name}
                      <ChevronDown aria-hidden className="size-5 shrink-0 group-open:rotate-180" />
                    </summary>
                    <p className="pb-4 text-caption whitespace-pre-line text-foreground/80">
                      {text}
                    </p>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </Section>

      <Section title="선택 특약">
        {EXTRA_GROUPS.map(({ title, items }) => (
          <fieldset key={title}>
            <legend className="mb-4 font-semibold">{title}</legend>
            <div className="space-y-6">
              {items.map((clause) => {
                const { id, detail } = clause;
                const on = picked.includes(id);
                const field = detailId(id);
                const text = details[id] ?? "";
                return (
                  <div key={id}>
                    <Check
                      id={id}
                      label={clause.title}
                      checked={on}
                      hint={clauseText(clause, text)}
                      onToggle={() => toggle(id)}
                    />
                    {on && detail && (
                      <div className="mt-4 space-y-3">
                        <Field id={field} label={detail.label} need="필수" error={errors[field]}>
                          <input
                            {...controlProps({
                              id: field,
                              value: text,
                              error: errors[field],
                              onChange: (_, next) => {
                                changeDetail(id, next);
                                clearError(field);
                              },
                            })}
                            maxLength={100}
                            placeholder={detail.placeholder}
                            autoComplete="off"
                          />
                        </Field>
                        <Issues text={text} />
                      </div>
                    )}
                    {on && id === "food" && contract.meal === "있음" && (
                      <p className="mt-3 rounded-lg border border-foreground/30 p-3 text-caption">
                        근로조건에서 식대를 “있음”으로 골랐어요. 식사도 함께 제공하면 식대에 세금과
                        보험료가 붙어요. 둘 중 하나만 고르는 편이 좋아요.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
      </Section>

      <Section title="직접 쓰는 특약">
        {custom.length > 0 && (
          <ol className="space-y-4">
            {custom.map((clause, index) => (
              <ClauseCard
                key={clause.id}
                clause={clause}
                index={index}
                count={custom.length}
                number={picked.length + index + 1}
                errors={errors}
                onChange={clearError}
              />
            ))}
          </ol>
        )}
        <button
          type="button"
          id="add-clause"
          className={`${SECONDARY} flex w-full items-center justify-center gap-2`}
          onClick={() => {
            focusLater(titleId(addClause()));
          }}
        >
          <Plus aria-hidden className="size-5" />
          특약 추가
        </button>
        <p className="text-caption text-foreground/70">
          법에 어긋날 수 있는 표현을 찾아 알려드리지만, 모두 찾지는 못해요.
        </p>
      </Section>

      <FormActions onClear={clear} />
    </form>
  );
}
