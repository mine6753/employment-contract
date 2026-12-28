"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  Choices,
  ErrorText,
  Field,
  FormActions,
  SECONDARY,
  controlProps,
  describedBy,
  focusFirstError,
} from "@/components/form-field";
import {
  EMPTY_STATE,
  getBusinessState,
  subscribeBusiness,
  today,
  validateBusiness,
} from "@/lib/business";
import {
  CONTRACT_ORDER,
  DAYS,
  EMPTY_CONTRACT,
  INSURANCES,
  JOBS,
  MEAL_LIMIT,
  MINIMUM_WAGE,
  RULE_YEAR,
  changeContract,
  changePayType,
  dayWork,
  formatMinutes,
  getContract,
  insuranceDeductions,
  needsWeeklyRest,
  resetContract,
  subscribeContract,
  timeSlots,
  toggleDay,
  togglePerDay,
  validateContract,
  weeklyMinutes,
  weeklyRestHours,
  won,
  workingDays,
  type Contract,
  type ContractErrors,
  type ContractField,
  type Day,
} from "@/lib/contract";
import { EMPTY_EMPLOYEE, getEmployee, subscribeEmployee, validateEmployee } from "@/lib/employee";

const BREAKS = [0, 30, 60, 90, 120];
const PAY_DAYS = [...Array.from({ length: 28 }, (_, i) => `${i + 1}일`), "말일"];

const plain = (...labels: string[]) => labels.map((label) => ({ value: label, label }));
const hasErrors = (errors: object) => Object.keys(errors).length > 0;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-8 border-t border-foreground/15 pt-8">
      <h2 className="text-heading font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** 앞 화면에 빈칸이 있으면 알려줘요. 주민등록번호는 새로고침하면 지워지므로 여기서 다시 안내해요. */
function MissingNotice() {
  const business = useSyncExternalStore(subscribeBusiness, getBusinessState, () => EMPTY_STATE);
  const employee = useSyncExternalStore(subscribeEmployee, getEmployee, () => EMPTY_EMPLOYEE);
  const loaded = business !== EMPTY_STATE;
  const missing = [
    {
      name: "사업장 정보",
      href: "/business/create",
      show: hasErrors(validateBusiness(business.value)),
    },
    {
      name: "근로자 정보",
      href: "/employees/new",
      show: loaded && hasErrors(validateEmployee(employee)),
    },
  ].filter(({ show }) => loaded && show);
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

function Check(props: {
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

/** 근로기준법 제60조 요약. 2027년 6월 10일부터는 연차를 시간 단위로도 나눠 쓸 수 있어요. */
const LEAVE_RULES = [
  ["첫 1년", "한 달을 빠짐없이 일할 때마다 1일, 최대 11일"],
  ["1년 뒤", "1년 동안 80% 이상 출근했으면 15일"],
  ["3년 뒤", "16일, 그 뒤로 2년마다 1일씩 늘어 최대 25일"],
  ["못 쓴 연차", "1년 안에 쓰지 못한 날은 수당으로 지급"],
];

function LeaveGuide() {
  return (
    <div className="rounded-lg border border-foreground/30 p-4">
      <p className="font-semibold">근로기준법 기준이면 이렇게 줘요</p>
      <dl className="mt-3 space-y-2">
        {LEAVE_RULES.map(([name, rule]) => (
          <div key={name} className="flex gap-4">
            <dt className="w-20 shrink-0 text-foreground/70">{name}</dt>
            <dd>{rule}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-caption text-foreground/70">
        주 40시간보다 짧게 일하면 그만큼 줄고, 주 15시간 미만이면 생기지 않아요. 의무가 아니어도
        계약서에 적으면 지켜야 해요.
      </p>
    </div>
  );
}

/** 고른 보험에 따라 월급에서 빠지는 금액 */
function Deductions({ value }: { value: Contract }) {
  const now = insuranceDeductions(value);
  if (!now)
    return (
      <p className="text-foreground/80">월급 금액을 적으면 보험별로 얼마씩 빠지는지 알려드려요.</p>
    );
  const minus = (amount: number) => (amount ? `-${won(amount)}` : won(0));
  return (
    <div className="rounded-lg border border-foreground/30 p-4">
      <p className="font-semibold">{RULE_YEAR}년 기준, 매달 월급에서 빠지는 금액</p>
      <dl className="mt-3 space-y-2" aria-live="polite">
        <Row
          name="월급"
          note={
            now.taxFree
              ? `식대 ${won(now.taxFree)}을 뺀 ${won(now.taxed)}으로 보험료를 계산했어요`
              : undefined
          }
        >
          {won(Number(value.amount))}
        </Row>
        {INSURANCES.filter(({ id }) => value[`${id}Insurance`]).map(({ id, name }) => (
          <Row
            key={id}
            name={name}
            note={
              id === "accident"
                ? "사업주가 모두 내요"
                : id === "health"
                  ? `건강보험 ${won(now.health)} + 장기요양 ${won(now.care)}`
                  : undefined
            }
          >
            {minus(now.amounts[id])}
          </Row>
        ))}
        <Row name="빠지는 금액 합계" className="border-t border-foreground/15 pt-2 font-semibold">
          {minus(now.total)}
        </Row>
        <Row name="보험료를 뺀 월급" className="font-semibold">
          {won(now.left)}
        </Row>
      </dl>
      <p className="mt-3 text-caption text-foreground/70">
        직원이 내는 몫만 계산한 예상 금액이에요. 소득세는 빼지 않았어요. 고용보험료는 0.9%로
        계산했고, 1.0%로 오를 수 있어요.
      </p>
    </div>
  );
}

function Row(props: { name: string; note?: string; className?: string; children: ReactNode }) {
  const { name, note, className = "", children } = props;
  return (
    <div className={`flex justify-between gap-4 ${className}`}>
      <dt>
        {name}
        {note && <span className="block text-caption text-foreground/70">{note}</span>}
      </dt>
      <dd className="shrink-0 tabular-nums">{children}</dd>
    </div>
  );
}

export function ContractForm() {
  const value = useSyncExternalStore(subscribeContract, getContract, () => EMPTY_CONTRACT);
  const employee = useSyncExternalStore(subscribeEmployee, getEmployee, () => EMPTY_EMPLOYEE);
  const [errors, setErrors] = useState<ContractErrors>({});
  const [status, setStatus] = useState("");

  const days = workingDays(value);
  const weekly = weeklyMinutes(value);
  const weeklyRest = needsWeeklyRest(weekly);
  const showRestDay = weeklyRest && days.length < 7;
  const deductions = insuranceDeductions(value);

  function clearErrors(...fields: (keyof ContractErrors)[]) {
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(fields.map((f) => [f, undefined])) }));
    setStatus("");
  }

  function change(id: ContractField, next: string) {
    changeContract({ [id]: next });
    clearErrors(id);
  }

  function clearTimeErrors() {
    setErrors((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(
          ([f]) => !/^(days|restDay|restPay|.*(Start|End|Break))$/.test(f),
        ),
      ),
    );
    setStatus("");
  }

  function submit() {
    const found = validateContract(getContract());
    const { account } = getEmployee();
    if (getContract().payMethod === "계좌이체" && !account)
      found.payMethod = "계좌로 주려면 근로자 정보에 은행과 계좌번호를 적어 주세요.";
    setErrors(found);
    const failed = focusFirstError(CONTRACT_ORDER, found);
    setStatus(failed ? "" : "근로조건을 모두 확인했어요. 선택 조항 화면은 준비 중이에요.");
  }

  function clear() {
    if (!window.confirm("입력한 근로조건을 모두 지울까요?")) return;
    resetContract();
    setErrors({});
    setStatus("");
  }

  const control = (id: ContractField, hasHint = false) =>
    controlProps({ id, value: value[id], error: errors[id], hasHint, onChange: change });

  const money = (id: "amount" | "mealPay", hasHint: boolean) => (
    <div className="flex items-center gap-2">
      <input
        type="text"
        inputMode="numeric"
        aria-required
        {...control(id, hasHint)}
        value={value[id] && Number(value[id]).toLocaleString("ko-KR")}
        onChange={(e) => {
          change(id, e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9));
          // 식대가 월급보다 많다는 오류는 월급을 고쳐도 풀려요
          if (id === "amount") clearErrors("mealPay");
        }}
      />
      원
    </div>
  );

  const choice = (id: keyof Contract & keyof ContractErrors) => ({
    id,
    selected: [value[id]],
    error: errors[id],
    onSelect: (next: string) => change(id, next),
  });

  const amountHint =
    value.payType === "시급" && `${RULE_YEAR}년 최저임금은 시급 ${won(MINIMUM_WAGE)}이에요.`;

  const restPayHint =
    weekly === null
      ? "주 15시간 이상 일하면 꼭 줘야 해요."
      : !weeklyRest
        ? "주 15시간 미만이라 의무가 아니에요."
        : value.amount
          ? `시급과 따로, 한 주를 빠짐없이 일하면 약 ${won(Math.round(weeklyRestHours(weekly) * Number(value.amount)))}이에요.`
          : "주 15시간 이상이라 꼭 줘야 해요.";

  return (
    <form
      noValidate
      autoComplete="off"
      className="space-y-10"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <MissingNotice />

      <Section title="직무">
        <Field
          id="job"
          label="직무"
          need="필수"
          error={errors.job}
          hint="오픈, 미들, 마감은 근무를 시작하는 시간을 기준으로 골라 주세요."
          group
        >
          <Choices
            {...choice("job")}
            className="sm:grid-cols-2"
            options={JOBS.map(({ name, duties }) => ({
              value: name,
              label: name,
              note: `예: ${duties}`,
            }))}
            hasHint
          />
        </Field>
      </Section>

      <Section title="계약 기간">
        <Field
          id="writtenOn"
          label="계약서 작성일"
          need="필수"
          error={errors.writtenOn}
          hint="근무를 시작하는 날이에요. 계약서에 근무 시작일로 들어가요."
        >
          <div className="flex gap-2">
            <input
              type="date"
              aria-required
              min={`${RULE_YEAR}-01-01`}
              max={`${RULE_YEAR}-12-31`}
              {...control("writtenOn", true)}
            />
            <button
              type="button"
              className={SECONDARY}
              onClick={() => change("writtenOn", today())}
            >
              오늘
            </button>
          </div>
        </Field>
        <Field id="term" label="계약 종료일" need="필수" error={errors.term} group>
          <Choices {...choice("term")} className="grid-cols-2" options={plain("있음", "없음")} />
        </Field>
        {value.term === "있음" && (
          <Field id="endsOn" label="종료하는 날" need="필수" error={errors.endsOn}>
            <input type="date" aria-required {...control("endsOn")} />
          </Field>
        )}
      </Section>

      <Section title="근무시간">
        <Field id="days" label="일하는 요일" need="필수" error={errors.days} group>
          <Choices
            id="days"
            type="checkbox"
            className="grid-cols-7 gap-1 sm:gap-2"
            options={DAYS.map(({ id, name }) => ({ value: id, label: name }))}
            selected={days.map(({ id }) => id)}
            error={errors.days}
            onSelect={(day) => {
              toggleDay(day as Day);
              clearTimeErrors();
            }}
          />
        </Field>
        {timeSlots(value).map((id, i, slots) => {
          const work = dayWork(value, id);
          const failed = ([`${id}Start`, `${id}End`, `${id}Break`] as const).find((f) => errors[f]);
          return (
            <fieldset key={id}>
              <legend className="mb-2 font-semibold">
                {id === "all" ? "출퇴근 시간" : `${DAYS.find((day) => day.id === id)?.name}요일`}{" "}
                <span className="ml-1 text-caption font-normal text-foreground/70">필수</span>
              </legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label>
                  <span className="mb-1 block text-caption">출근</span>
                  <input type="time" aria-required {...control(`${id}Start`)} />
                </label>
                <label>
                  <span className="mb-1 block text-caption">퇴근</span>
                  <input type="time" aria-required {...control(`${id}End`)} />
                </label>
                <label className="col-span-2 sm:col-span-1">
                  <span className="mb-1 block text-caption">휴게시간</span>
                  <select {...control(`${id}Break`)}>
                    {BREAKS.map((minutes) => (
                      <option key={minutes} value={minutes}>
                        {minutes ? formatMinutes(minutes) : "없음"}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {failed && <ErrorText id={failed}>{errors[failed]}</ErrorText>}
              {work && work.minutes > 0 && (
                <p className="mt-2 text-caption text-foreground/70">
                  휴게시간을 빼고 {formatMinutes(work.minutes)} 일해요.
                  {work.overnight && " 퇴근은 다음 날이에요."}
                </p>
              )}
              {weekly !== null && i === slots.length - 1 && (
                <p className="mt-1 text-caption text-foreground/70">
                  {value.perDay && "모두 더하면 "}한 주에 {formatMinutes(weekly)} 일해요.
                </p>
              )}
            </fieldset>
          );
        })}
        <Check
          id="perDay"
          label="요일마다 시간이 달라요"
          checked={Boolean(value.perDay)}
          onToggle={() => {
            togglePerDay();
            clearTimeErrors();
          }}
        />
        {value.perDay && days.length === 0 && (
          <p className="text-foreground/70">일하는 요일을 고르면 요일별 시간 칸이 나와요.</p>
        )}
      </Section>

      <Section title="임금">
        <Field id="payType" label="계산 방법" need="필수" error={errors.payType} group>
          <Choices
            {...choice("payType")}
            className="grid-cols-2"
            options={plain("시급", "월급")}
            onSelect={(next) => {
              if (next === value.payType) return;
              changePayType(next as Contract["payType"]);
              clearErrors("payType", "amount", "meal", "mealPay", "restPay", "leave", "insurance");
            }}
          />
        </Field>
        {value.payType && (
          <Field
            id="amount"
            label={`${value.payType} 금액`}
            need="필수"
            error={errors.amount}
            hint={amountHint}
          >
            {money("amount", Boolean(amountHint))}
          </Field>
        )}
        {value.payType === "월급" && (
          <Field
            id="meal"
            label="월급에 포함된 식대"
            need="필수"
            error={errors.meal}
            hint='식대가 없거나 매장에서 식사를 제공하면 "없음"을 골라 주세요.'
            group
          >
            <Choices
              {...choice("meal")}
              className="grid-cols-2"
              hasHint
              options={plain("있음", "없음")}
              onSelect={(next) => {
                changeContract({
                  meal: next as Contract["meal"],
                  ...(next === "없음" && { mealPay: "" }),
                });
                clearErrors("meal", "mealPay");
              }}
            />
          </Field>
        )}
        {value.meal === "있음" && (
          <Field
            id="mealPay"
            label="식대 금액"
            need="필수"
            error={errors.mealPay}
            hint={
              Number(value.mealPay) > MEAL_LIMIT
                ? `한 달 ${won(MEAL_LIMIT)}까지만 보험료와 세금이 붙지 않아요. 넘는 ${won(Number(value.mealPay) - MEAL_LIMIT)}에는 붙어요.`
                : `한 달 ${won(MEAL_LIMIT)}까지는 보험료와 세금이 붙지 않아요.`
            }
          >
            {money("mealPay", true)}
          </Field>
        )}
        {value.payType === "시급" && (
          <Check
            id="restPay"
            label="주휴수당을 줘요"
            checked={Boolean(value.restPay)}
            error={errors.restPay}
            hint={restPayHint}
            onToggle={() => change("restPay", value.restPay ? "" : "yes")}
          />
        )}
        <Field id="payDay" label="임금 지급일" need="필수" error={errors.payDay}>
          <select aria-required {...control("payDay")}>
            <option value="">매월 며칠에 주는지 고르기</option>
            {PAY_DAYS.map((day) => (
              <option key={day} value={day}>
                매월 {day}
              </option>
            ))}
          </select>
        </Field>
        <Field id="payMethod" label="지급 방법" need="필수" error={errors.payMethod} group>
          <Choices
            {...choice("payMethod")}
            className="grid-cols-2"
            options={plain("계좌이체", "현금")}
          />
          {value.payMethod === "계좌이체" && (
            <p className="mt-2 text-foreground/80">
              {employee.account
                ? `${employee.bank} ${employee.account}`
                : "아직 계좌번호가 없어요."}{" "}
              <Link
                onClick={() => clearErrors("payMethod")}
                href="/employees/new"
                className="font-semibold underline underline-offset-4"
              >
                {employee.account ? "계좌 고치기" : "계좌번호 적기"}
              </Link>
            </p>
          )}
        </Field>
      </Section>

      {(showRestDay || value.payType === "월급") && (
        <Section title={value.payType === "월급" ? "휴일과 휴가" : "휴일"}>
          {showRestDay && (
            <Field
              id="restDay"
              label="주휴일"
              need="필수"
              error={errors.restDay}
              hint="일하지 않는 요일 중 하루를 유급으로 쉬는 날로 정해요."
              group
            >
              <Choices
                {...choice("restDay")}
                className="grid-cols-4 sm:grid-cols-6"
                hasHint
                options={DAYS.filter(({ id }) => !value[`${id}On`]).map(({ id, name }) => ({
                  value: id,
                  label: name,
                }))}
              />
            </Field>
          )}
          {value.payType === "월급" && (
            <Field
              id="leave"
              label="연차 유급휴가"
              need="필수"
              error={errors.leave}
              hint="상시근로자 5인 미만 사업장은 연차를 줄 법적 의무가 없어요."
              group
            >
              <Choices
                {...choice("leave")}
                className="sm:grid-cols-2"
                hasHint
                options={plain("없음", "근로기준법 기준")}
              />
            </Field>
          )}
          {value.leave === "근로기준법 기준" && <LeaveGuide />}
        </Section>
      )}

      {value.payType === "월급" && (
        <Section title="사회보험">
          <Field
            id="insurance"
            label="사회보험 적용 여부"
            need="필수"
            error={errors.insurance}
            hint="적용되는 보험을 모두 골라 주세요. 산재보험은 모든 직원에게 적용되고, 나머지도 근무시간이나 월급에 따라 의무일 수 있어요."
            group
          >
            <Choices
              id="insurance"
              type="checkbox"
              className="grid-cols-2 sm:grid-cols-4"
              hasHint
              options={INSURANCES.map(({ id, name }) => ({
                value: id,
                label: name,
                note:
                  deductions &&
                  (id === "accident" ? "직원 부담 없음" : `월 ${won(deductions.amounts[id])}`),
              }))}
              selected={INSURANCES.filter(({ id }) => value[`${id}Insurance`]).map(({ id }) => id)}
              error={errors.insurance}
              onSelect={(id) => {
                const field = `${id}Insurance` as ContractField;
                change(field, value[field] ? "" : "yes");
                clearErrors("insurance");
              }}
            />
          </Field>
          <Deductions value={value} />
        </Section>
      )}

      <FormActions onClear={clear} status={status} />
    </form>
  );
}
