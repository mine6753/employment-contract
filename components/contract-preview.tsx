"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ContractDocument } from "@/components/contract-document";
import { EMPTY_STATE, getBusinessState, subscribeBusiness, validateBusiness } from "@/lib/business";
import { EMPTY_CONTRACT, getContract, subscribeContract, validateContract } from "@/lib/contract";
import { EMPTY_EMPLOYEE, getEmployee, subscribeEmployee, validateEmployee } from "@/lib/employee";
import {
  EMPTY_OPTIONS,
  FIXED_CLAUSES,
  findIssues,
  getOptions,
  allowedOptions,
  pickedClauses,
  subscribeOptions,
  validateOptions,
} from "@/lib/options";

/** PDF 파일 이름은 문서 제목을 따라가요. 인쇄 창을 닫으면 원래 제목으로 돌려놔요. */
function print(fileName: string) {
  const { title } = document;
  document.title = fileName;
  window.addEventListener("afterprint", () => (document.title = title), { once: true });
  window.print();
}

/** 계약서 미리보기 (기획서 4-6): 빈칸 검사, 특약 경고, PDF 저장과 인쇄 */
export function ContractPreview() {
  const state = useSyncExternalStore(subscribeBusiness, getBusinessState, () => EMPTY_STATE);
  const employee = useSyncExternalStore(subscribeEmployee, getEmployee, () => EMPTY_EMPLOYEE);
  const contract = useSyncExternalStore(subscribeContract, getContract, () => EMPTY_CONTRACT);
  const saved = useSyncExternalStore(subscribeOptions, getOptions, () => EMPTY_OPTIONS);
  const options = allowedOptions(saved, contract);

  // 브라우저에 저장된 값을 아직 읽기 전이에요
  if (state === EMPTY_STATE) return <p>계약서를 불러오고 있어요.</p>;

  const business = state.value;
  const missing = [
    { name: "특약", href: "/contracts/options", errors: validateOptions(options, contract) },
    { name: "근로조건", href: "/contracts/new", errors: validateContract(contract) },
    {
      name: "근로자 정보",
      href: "/employees/new",
      errors: validateEmployee(employee, contract.payMethod === "계좌이체"),
    },
    { name: "사업장 정보", href: "/business/create", errors: validateBusiness(business) },
  ]
    .map(({ errors, ...step }) => ({ ...step, messages: [...new Set(Object.values(errors))] }))
    .filter(({ messages }) => messages.length > 0);

  if (missing.length > 0)
    return (
      <div className="space-y-6">
        <p className="font-semibold">아래 내용을 채우면 계약서가 만들어져요.</p>
        {missing.map(({ name, href, messages }) => (
          <section key={href} className="rounded-lg border border-foreground/30 p-4">
            <h2 className="font-semibold">{name}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
            <Link
              href={href}
              className="mt-3 inline-block py-2 font-semibold underline underline-offset-4"
            >
              {name} 마저 적기
            </Link>
          </section>
        ))}
      </div>
    );

  // 필수 특약은 정해진 문장이라 검사하지 않아요
  const chosen = pickedClauses(options).filter(
    ({ key }) => !FIXED_CLAUSES.some(({ id }) => id === key),
  );
  const cautions = chosen.flatMap(({ key, title, text }) =>
    findIssues(`${title}\n${text}`).map(({ message }) => ({ id: key + message, title, message })),
  );

  return (
    <div className="space-y-8">
      {cautions.length > 0 && (
        <section className="rounded-lg border border-foreground/30 p-4 print:hidden">
          <h2 className="font-semibold">서명하기 전에 확인해 주세요</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {cautions.map(({ id, title, message }) => (
              <li key={id}>
                {title}: {message}
              </li>
            ))}
          </ul>
        </section>
      )}
      <ContractDocument
        business={business}
        employee={employee}
        contract={contract}
        options={options}
      />
      <div className="border-t border-foreground/10 pt-8 print:hidden">
        <button
          type="button"
          className="h-14 w-full rounded-lg bg-foreground px-10 font-semibold text-background outline-offset-2 hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-foreground sm:w-auto"
          onClick={() => print(`근로계약서_${employee.name.trim()}_${contract.writtenOn}`)}
        >
          PDF로 저장 또는 인쇄
        </button>
        <p className="mt-4 text-caption text-foreground/70">
          인쇄 창의 대상에서 “PDF로 저장”을 고르면 파일로 저장돼요. 계약서에 주민등록번호가 들어
          있으니 다른 사람이 볼 수 없는 곳에 보관해 주세요.
        </p>
      </div>
    </div>
  );
}
