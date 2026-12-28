import type { ReactNode } from "react";
import type { Business } from "@/lib/business";
import {
  DAYS,
  INSURANCES,
  JOBS,
  dayWork,
  formatMinutes,
  needsWeeklyRest,
  timeSlots,
  weeklyMinutes,
  won,
  workingDays,
  type Contract,
} from "@/lib/contract";
import type { Employee } from "@/lib/employee";
import { RULE_GROUPS, pickedClauses, type Options } from "@/lib/options";

/**
 * 계약서 본문. 고용노동부 표준근로계약서의 항목과 순서를 따라요.
 * 빈칸 검사를 모두 통과한 값만 받아요. 문장은 배포 전에 노무사 검토가 필요해요.
 */

const formatDate = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
};

const CELL = "border border-foreground/40 px-1.5 py-1.5 sm:px-2 print:py-1";

function Party({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <tbody>
      {rows
        .filter(([, value]) => value.trim())
        .map(([name, value], i, shown) => (
          <tr key={name}>
            {i === 0 && (
              <th
                scope="rowgroup"
                rowSpan={shown.length}
                className={`${CELL} w-14 font-semibold sm:w-20`}
              >
                {title}
              </th>
            )}
            <th scope="row" className={`${CELL} w-28 text-left font-medium sm:w-32`}>
              {name}
            </th>
            <td className={`${CELL} wrap-anywhere`}>{value.trim()}</td>
          </tr>
        ))}
    </tbody>
  );
}

function Article({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="break-inside-avoid">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-1 space-y-1 wrap-anywhere">{children}</div>
    </li>
  );
}

function WorkTime({ value }: { value: Contract }) {
  const days = workingDays(value);
  const weekly = weeklyMinutes(value) ?? 0;
  return (
    <>
      <table className="w-full border-collapse text-center text-caption wrap-normal tabular-nums sm:text-body">
        <thead>
          <tr>
            {["근무일", "시작", "종료", "휴게", "근로시간"].map((name) => (
              <th key={name} scope="col" className={`${CELL} font-medium`}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {timeSlots(value).map((slot) => {
            const work = dayWork(value, slot);
            const rest = Number(value[`${slot}Break`]);
            return (
              <tr key={slot}>
                <td className={CELL}>
                  {slot === "all"
                    ? days.map(({ name }) => name).join(", ")
                    : DAYS.find(({ id }) => id === slot)?.name}
                </td>
                <td className={CELL}>{value[`${slot}Start`]}</td>
                <td className={CELL}>
                  {work?.overnight && "다음 날 "}
                  {value[`${slot}End`]}
                </td>
                <td className={CELL}>{rest ? formatMinutes(rest) : "없음"}</td>
                <td className={CELL}>{formatMinutes(work?.minutes ?? 0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        1주에 {days.length}일, {formatMinutes(weekly)} 근무합니다. 휴게시간은 근무시간 도중에 주며
        근로시간에 포함하지 않습니다.
      </p>
    </>
  );
}

function Pay({
  value,
  employee,
  hasAllowance,
}: {
  value: Contract;
  employee: Employee;
  hasAllowance: boolean;
}) {
  const amount = Number(value.amount);
  const meal = value.meal === "있음" ? Number(value.mealPay) : 0;
  const weeklyRest = needsWeeklyRest(weeklyMinutes(value));
  return (
    <>
      {value.payType === "시급" ? (
        <>
          <p>시급: {won(amount)}</p>
          <p>
            주휴수당:{" "}
            {value.restPay
              ? "1주 동안 정해진 근무일에 모두 출근한 경우 별도로 지급합니다. (1주 근로시간 ÷ 40 × 8 × 시급, 최대 8시간분)"
              : "1주 근로시간이 15시간 미만이므로 지급하지 않습니다."}
          </p>
        </>
      ) : (
        <p>
          월급: {won(amount)} (기본급 {won(amount - meal)}
          {weeklyRest && ", 주휴수당 포함"}
          {meal > 0 && ` / 식대 ${won(meal)}`})
        </p>
      )}
      <p>상여금과 그 밖의 수당: {hasAllowance ? "특약사항에 따릅니다." : "없음"}</p>
      <p>지급일: 매월 {value.payDay} (지급일이 휴일이면 그 전날에 지급합니다.)</p>
      <p>
        지급방법:{" "}
        {value.payMethod === "계좌이체"
          ? `근로자 명의의 계좌로 입금합니다. (${employee.bank} ${employee.account.trim()})`
          : "근로자에게 현금으로 직접 지급합니다."}
      </p>
    </>
  );
}

export function ContractDocument(props: {
  business: Business;
  employee: Employee;
  contract: Contract;
  options: Options;
}) {
  const { business, employee, contract, options } = props;
  const job = JOBS.find(({ name }) => name === contract.job);
  const monthly = contract.payType === "월급";
  const clauses = pickedClauses(options);
  const restDay =
    needsWeeklyRest(weeklyMinutes(contract)) &&
    DAYS.find(({ id }) => id === contract.restDay)?.name;

  return (
    <article className="space-y-8 rounded-lg border border-foreground/30 p-4 sm:p-10 print:space-y-5 print:rounded-none print:border-0 print:p-0">
      <h2 className="text-center text-title font-semibold">근로계약서</h2>
      <p>
        아래의 사용자와 근로자는 다음과 같이 근로계약을 체결하고, 이를 성실히 이행하기로 합니다.
      </p>

      <table className="w-full border-collapse">
        <Party
          title="사용자"
          rows={[
            ["사업장명", business.name],
            ["대표자", business.owner],
            ["사업자등록번호", business.registrationNumber],
            ["주소", business.address],
            ["연락처", business.phone],
          ]}
        />
        <Party
          title="근로자"
          rows={[
            ["성명", employee.name],
            ["주민등록번호", `${employee.residentFront}-${employee.residentBack}`],
            ["주소", employee.address],
            ["연락처", employee.phone],
          ]}
        />
      </table>

      <section>
        <h2 className="text-heading font-semibold">근로조건</h2>
        <ol className="mt-3 list-decimal space-y-4 pl-6 print:mt-2 print:space-y-2.5 marker:font-semibold">
          <Article title="근로계약기간">
            <p>
              {formatDate(contract.writtenOn)}부터
              {contract.term === "있음"
                ? ` ${formatDate(contract.endsOn)}까지`
                : " (계약 종료일을 정하지 않음)"}
            </p>
          </Article>
          <Article title="근무 장소">
            <p>{business.workplace.trim()}</p>
          </Article>
          <Article title="업무 내용">
            <p>
              {contract.job}
              {job && ` (${job.duties})`}
            </p>
          </Article>
          <Article title="근무일과 근로시간">
            <WorkTime value={contract} />
          </Article>
          <Article title="휴일">
            <p>
              {restDay
                ? `주휴일은 매주 ${restDay}요일이며, 1주 동안 정해진 근무일에 모두 출근한 경우 유급으로 합니다.`
                : "1주 근로시간이 15시간 미만이므로 주휴일을 따로 정하지 않습니다."}
            </p>
          </Article>
          <Article title="임금">
            <Pay
              value={contract}
              employee={employee}
              hasAllowance={options.picked.includes("allowance")}
            />
          </Article>
          <Article title="연차 유급휴가">
            <p>
              {monthly && contract.leave === "근로기준법 기준"
                ? "근로기준법에서 정한 기준에 따라 부여합니다."
                : "상시근로자 5인 미만 사업장이므로 적용하지 않습니다."}
            </p>
          </Article>
          {monthly && (
            <Article title="사회보험 적용">
              <p>
                {INSURANCES.map(({ id, name }) => (
                  <span key={id} className="mr-4 inline-block">
                    {contract[`${id}Insurance`] ? "☑" : "☐"} {name}
                  </span>
                ))}
              </p>
            </Article>
          )}
          <Article title="근로계약서 교부">
            <p>
              사용자는 근로계약을 체결하면서 이 계약서의 사본을 근로자가 요구하지 않아도 근로자에게
              교부합니다. (근로기준법 제17조)
            </p>
          </Article>
        </ol>
      </section>

      {RULE_GROUPS.map(({ title, items }) => (
        <section key={title}>
          <h2 className="break-after-avoid text-heading font-semibold">{title}</h2>
          {items.length > 1 ? (
            <ol className="mt-3 list-decimal space-y-2 pl-6 print:mt-2 print:space-y-1">
              {items.map(({ id, text }) => (
                <li key={id} className="whitespace-pre-line">
                  {text}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3">{items[0].text}</p>
          )}
        </section>
      ))}

      <section>
        <h2 className="break-after-avoid text-heading font-semibold">기타 특약사항</h2>
        {clauses.length > 0 ? (
          <ol className="mt-3 list-decimal space-y-3 pl-6 print:mt-2 print:space-y-2 marker:font-semibold">
            {clauses.map(({ key, title, text }) => (
              <li key={key} className="break-inside-avoid wrap-anywhere">
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 whitespace-pre-wrap">{text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3">없음</p>
        )}
      </section>

      <section className="break-inside-avoid space-y-6 pt-4">
        <p className="text-center">{formatDate(contract.writtenOn)}</p>
        {[
          ["사용자", `${business.name.trim()} 대표 ${business.owner.trim()}`],
          ["근로자", employee.name.trim()],
        ].map(([role, name]) => (
          <p key={role} className="flex items-baseline gap-4">
            <span className="shrink-0 font-semibold">{role}</span>
            <span className="flex-1 border-b border-foreground/40 pb-1 wrap-anywhere">{name}</span>
            <span className="shrink-0">(서명 또는 인)</span>
          </p>
        ))}
      </section>
    </article>
  );
}
