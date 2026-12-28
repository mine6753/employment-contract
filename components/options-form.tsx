"use client";

import { ArrowDown, ArrowUp, ChevronDown, Plus, TriangleAlert, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { Check, Field, PRIMARY, SECONDARY, Section, controlProps } from "@/components/form-field";
import {
  EMPTY_CONTRACT,
  getContract,
  probationPay,
  subscribeContract,
  won,
  type Contract,
} from "@/lib/contract";
import {
  EMPTY_OPTIONS,
  EXTRA_TABS,
  FIXED_CLAUSES,
  RECOMMENDED,
  RULE_GROUPS,
  addClause,
  allowedOptions,
  bodyId,
  changeClause,
  changeDetail,
  choiceLabel,
  clauseText,
  detailId,
  fieldIds,
  findIssues,
  needsRate,
  numberId,
  rateId,
  getOptions,
  isAllowed,
  moveClause,
  removeClause,
  resetOptions,
  setExtras,
  subscribeOptions,
  tabItems,
  titleId,
  toggleChoice,
  toggleExtra,
  validateOptions,
  type Clause,
  type Scope,
  type CustomClause,
  type Extra,
  type OptionErrors,
  type Options,
} from "@/lib/options";

const ICON_BUTTON =
  "flex size-11 items-center justify-center rounded-lg border border-foreground/50 outline-offset-2 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:opacity-30";

const LINK =
  "shrink-0 py-0.5 text-caption underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground";

const tabId = (index: number) => `extra-tab-${index}`;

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
/** 특약에 덧붙일 내용을 적는 칸 */
function NoteField(props: {
  id: string;
  label: string;
  need: "필수" | "선택";
  placeholder: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const { id, label, need, placeholder, value, error, onChange } = props;
  return (
    <div className="space-y-3">
      <Field id={id} label={label} need={need} error={error}>
        <input
          {...controlProps({ id, value, error, onChange: (_, next) => onChange(next) })}
          maxLength={100}
          placeholder={placeholder}
          autoComplete="off"
        />
      </Field>
      <Issues text={value} />
    </div>
  );
}

/** 수습기간에 실제로 주는 금액과 최저임금 규정 */
function ProbationHint({ contract, rate }: { contract: Contract; rate: number }) {
  const pay = probationPay(contract, rate);
  return (
    <>
      {pay > 0 && rate <= 100 && (
        <p className="font-semibold text-foreground">
          수습기간 {contract.payType}: {won(pay)}
        </p>
      )}
      <p>
        근로조건에 적은 임금이 100%예요. 최저임금보다 적게 주려면 1년 이상 계약이어야 하고,
        3개월까지 최저임금의 90% 이상을 줘야 해요. 단순노무 업무는 줄일 수 없어요.
      </p>
    </>
  );
}

/** 숫자만 적는 필수 칸 */
function NumberInput(props: {
  id: string;
  label: string;
  unit: string;
  placeholder: string;
  value: string;
  error?: string;
  hint?: ReactNode;
  onChange: (value: string) => void;
}) {
  const { id, label, unit, placeholder, value, error, hint, onChange } = props;
  return (
    <Field id={id} label={label} need="필수" error={error} hint={hint}>
      <div className="flex items-center gap-2">
        <input
          {...controlProps({
            id,
            value,
            error,
            hasHint: Boolean(hint),
            onChange: (_, next) => onChange(next.replace(/\D/g, "").replace(/^0+/, "").slice(0, 3)),
          })}
          inputMode="numeric"
          placeholder={placeholder}
          autoComplete="off"
        />
        <span className="shrink-0">{unit}</span>
      </div>
    </Field>
  );
}

/** 특약 문장 아래에 보이는 적용 범위와 예외 */
function ScopeNote({ scope, except }: Scope) {
  return (
    <dl className="mt-3 space-y-1 border-t border-foreground/15 pt-3 text-foreground/70">
      <div>
        <dt className="inline font-semibold">적용 범위: </dt>
        <dd className="inline">{scope}</dd>
      </div>
      <div>
        <dt className="inline font-semibold">예외: </dt>
        <dd className="inline">{except}</dd>
      </div>
    </dl>
  );
}

/** 특약 한 줄: 체크박스, 쉬운 설명, 계약서 문장, 추가로 적는 칸 */
function ExtraRow(props: {
  clause: Extra;
  value: Options;
  errors: OptionErrors;
  contract: Contract;
  clearError: (...ids: string[]) => void;
}) {
  const { clause, value, errors, contract, clearError } = props;
  const { id, title, summary, monthlyOnly, detail, numbers, choices } = clause;
  const tag = monthlyOnly ? "월급제만" : RECOMMENDED.includes(clause) && "추천";
  const { details } = value;
  const on = value.picked.includes(id);
  // 직접 여닫기 전에는, 적을 칸이 있는 특약만 문장을 함께 보여 줘요
  const [opened, setOpened] = useState<boolean>();
  const open = opened ?? (on && Boolean(detail || numbers || choices));
  return (
    <li className="p-4">
      <div className="flex items-start justify-between gap-3">
        <label className="flex cursor-pointer gap-3">
          <input
            type="checkbox"
            id={id}
            className="mt-0.5 size-5 shrink-0 accent-foreground"
            checked={on}
            onChange={() => {
              toggleExtra(id);
              clearError(...fieldIds(clause));
            }}
          />
          <span>
            <span className="block font-medium">
              {title}
              {tag && (
                <span className="ml-2 inline-block rounded border border-foreground/50 px-1.5 text-caption font-normal">
                  {tag}
                </span>
              )}
            </span>
            <span className="block text-caption text-foreground/70">{summary}</span>
          </span>
        </label>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-text`}
          className={LINK}
          onClick={() => setOpened(!open)}
        >
          {open ? "내용 접기" : "내용 보기"}
          <span className="sr-only">: {title}</span>
        </button>
      </div>
      <div
        id={`${id}-text`}
        hidden={!open}
        className="mt-3 rounded-lg bg-foreground/5 p-3 text-caption sm:ml-8"
      >
        <p>{clauseText(clause, value)}</p>
        <ScopeNote {...clause} />
      </div>
      {on && detail && (
        <div className="mt-4 sm:pl-8">
          <NoteField
            id={detailId(id)}
            {...detail}
            need="필수"
            value={details[id] ?? ""}
            error={errors[detailId(id)]}
            onChange={(next) => {
              changeDetail(id, next);
              clearError(detailId(id));
            }}
          />
        </div>
      )}
      {on && numbers && (
        <div className="mt-4 space-y-4 sm:pl-8">
          {numbers.map(({ key, label, unit, placeholder }) => (
            <NumberInput
              key={key}
              id={numberId(id, key)}
              label={label}
              unit={unit}
              placeholder={placeholder}
              value={details[numberId(id, key)] ?? ""}
              error={errors[numberId(id, key)]}
              hint={
                id === "probation" &&
                key === "rate" && (
                  <ProbationHint contract={contract} rate={Number(details[numberId(id, key)])} />
                )
              }
              onChange={(next) => {
                changeDetail(numberId(id, key), next);
                clearError(...fieldIds(clause));
              }}
            />
          ))}
        </div>
      )}
      {on && choices && (
        <div className="mt-4 sm:pl-8">
          <Field
            id={detailId(id)}
            label={choices.label}
            need="필수"
            error={errors[detailId(id)]}
            group
          >
            <div className="space-y-3">
              {choices.items.map((choice, i) => {
                const chosen = value.choices.includes(choice.id);
                const note = detailId(choice.id);
                const rate = rateId(choice.id);
                return (
                  <div key={choice.id}>
                    <Check
                      id={i === 0 ? detailId(id) : choice.id}
                      label={choiceLabel(choice, details)}
                      checked={chosen}
                      onToggle={() => {
                        toggleChoice(choice.id);
                        clearError(detailId(id), note, rate);
                      }}
                    />
                    {chosen && (
                      <div className="mt-3 mb-5 space-y-3 sm:pl-8">
                        {needsRate(choice) && (
                          <NumberInput
                            id={rate}
                            label="할인율"
                            unit="%"
                            placeholder="예: 30"
                            value={details[rate] ?? ""}
                            error={errors[rate]}
                            onChange={(next) => {
                              changeDetail(rate, next);
                              clearError(rate);
                            }}
                          />
                        )}
                        <NoteField
                          id={note}
                          label="그 밖의 내용"
                          need="선택"
                          placeholder={choice.placeholder}
                          value={details[choice.id] ?? ""}
                          error={errors[note]}
                          onChange={(next) => {
                            changeDetail(choice.id, next);
                            clearError(note);
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Field>
        </div>
      )}
      {on && id === "food" && contract.meal === "있음" && (
        <p className="mt-3 rounded-lg border border-foreground/30 p-3 text-caption sm:ml-8">
          근로조건에서 식대를 “있음”으로 골랐어요. 식사도 함께 제공하면 식대에 세금과 보험료가
          붙어요. 둘 중 하나만 고르는 편이 좋아요.
        </p>
      )}
    </li>
  );
}

/** 뺄 수 없는 조항. 제목을 누르면 문장이 펼쳐져요. */
function FixedList({ items }: { items: (Clause & Partial<Scope>)[] }) {
  return (
    <ol className="divide-y divide-foreground/10 border-y border-foreground/10">
      {items.map(({ id, title: name, text, scope, except }) => (
        <li key={id}>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground [&::-webkit-details-marker]:hidden">
              {name}
              <ChevronDown aria-hidden className="size-5 shrink-0 group-open:rotate-180" />
            </summary>
            <div className="pb-4 text-caption">
              <p className="whitespace-pre-line text-foreground/80">{text}</p>
              {scope && except && <ScopeNote scope={scope} except={except} />}
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}

export function OptionsForm() {
  const router = useRouter();
  const saved = useSyncExternalStore(subscribeOptions, getOptions, () => EMPTY_OPTIONS);
  const contract = useSyncExternalStore(subscribeContract, getContract, () => EMPTY_CONTRACT);
  const value = allowedOptions(saved, contract);
  const [errors, setErrors] = useState<OptionErrors>({});
  const [tab, setTab] = useState(0);

  const { picked, custom } = value;
  const hasRecommended = RECOMMENDED.every(({ id }) => picked.includes(id));

  function clearError(...ids: string[]) {
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, undefined])) }));
  }

  function submit() {
    const found = validateOptions(getOptions(), getContract());
    setErrors(found);
    const [first] = Object.keys(found);
    if (!first) return router.push("/contracts/preview");
    // 다른 탭에 있는 칸이면 그 탭을 먼저 열어요
    const index = EXTRA_TABS.findIndex((group) =>
      tabItems(group).some((clause) => fieldIds(clause).includes(first)),
    );
    if (index >= 0) setTab(index);
    focusLater(first);
  }

  /** 탭에서 화살표 키로 옆 탭으로 옮겨요. */
  function moveTab(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (tab + step + EXTRA_TABS.length) % EXTRA_TABS.length;
    setTab(next);
    focusLater(tabId(next));
  }

  function clear() {
    if (!window.confirm("고른 특약과 직접 쓴 특약을 모두 지울까요?")) return;
    resetOptions();
    setErrors({});
  }

  return (
    <form
      noValidate
      // 아래에 고정된 줄이 입력칸을 가리지 않게 여백을 둬요
      className="space-y-10 [&_:is(input,textarea,button)]:scroll-mb-28"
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
            <FixedList items={items} />
          </div>
        ))}
      </Section>

      <Section title="필수 특약">
        <p>모든 계약서의 특약사항 맨 앞에 들어가요.</p>
        <FixedList items={FIXED_CLAUSES} />
      </Section>

      <Section title="선택 특약">
        <div>
          <p>
            “내용 보기”를 누르면 계약서에 들어갈 문장이 보여요. 적용 범위와 예외는 참고용이라
            계약서에는 들어가지 않아요.
          </p>
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-foreground/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold">추천 특약 {RECOMMENDED.length}개</h3>
              <p className="text-caption text-foreground/70">
                {RECOMMENDED.map(({ title }) => title).join(", ")}
              </p>
            </div>
            <button
              type="button"
              className={`${SECONDARY} disabled:cursor-not-allowed disabled:opacity-50`}
              disabled={hasRecommended}
              onClick={() => setExtras(RECOMMENDED, true)}
            >
              {hasRecommended ? "담았어요" : "한 번에 담기"}
            </button>
          </div>
          <div
            role="tablist"
            aria-label="특약 종류"
            className="mt-4 grid grid-cols-3 gap-2"
            onKeyDown={moveTab}
          >
            {EXTRA_TABS.map((group, index) => {
              const count = tabItems(group).filter(({ id }) => picked.includes(id)).length;
              const on = index === tab;
              return (
                <button
                  key={group.title}
                  type="button"
                  role="tab"
                  id={tabId(index)}
                  aria-selected={on}
                  aria-controls="extra-panel"
                  tabIndex={on ? 0 : -1}
                  className={`h-12 rounded-lg border px-2 font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground ${
                    on
                      ? "border-foreground bg-foreground text-background"
                      : "border-foreground/50 hover:bg-foreground/5"
                  }`}
                  onClick={() => setTab(index)}
                >
                  {group.title}
                  {count > 0 && (
                    <span className="ml-1.5 text-caption">
                      {count}
                      <span className="sr-only">개 선택</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div id="extra-panel" role="tabpanel" aria-labelledby={tabId(tab)} className="space-y-8">
          {EXTRA_TABS[tab].groups.map((group, index) => {
            const { title } = group;
            const items = group.items.filter((clause) => isAllowed(clause, contract));
            const all = items.every(({ id }) => picked.includes(id));
            return (
              <div key={title} role="group" aria-labelledby={`extra-group-${index}`}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 id={`extra-group-${index}`} className="font-semibold">
                    {title}
                  </h3>
                  {items.length > 1 && (
                    <button
                      type="button"
                      className={LINK}
                      onClick={() => {
                        setExtras(items, !all);
                        clearError(...items.flatMap(fieldIds));
                      }}
                    >
                      {all ? "전체 해제" : "전체 선택"}
                      <span className="sr-only">: {title}</span>
                    </button>
                  )}
                </div>
                <ul className="divide-y divide-foreground/15 rounded-lg border border-foreground/30">
                  {items.map((clause) => (
                    <ExtraRow
                      key={clause.id}
                      clause={clause}
                      value={value}
                      errors={errors}
                      contract={contract}
                      clearError={clearError}
                    />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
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
                number={FIXED_CLAUSES.length + picked.length + index + 1}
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

      <button type="button" className={`${SECONDARY} w-full sm:w-auto`} onClick={clear}>
        입력 내용 지우기
      </button>

      <div className="sticky bottom-0 flex items-center justify-between gap-4 border-t border-foreground/15 bg-background py-3">
        <p role="status">
          선택한 특약 <strong className="font-semibold">{picked.length}개</strong>
          {custom.length > 0 && (
            <span className="block text-caption text-foreground/70">
              직접 쓴 특약 {custom.length}개
            </span>
          )}
        </p>
        <button type="submit" className={PRIMARY}>
          다음
        </button>
      </div>
    </form>
  );
}
