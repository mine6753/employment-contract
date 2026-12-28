"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Field, FormActions, controlProps, focusFirstError } from "@/components/form-field";
import { getBusinessState, subscribeBusiness } from "@/lib/business";
import {
  BANKS,
  EMPTY_EMPLOYEE,
  changeEmployee,
  getEmployee,
  resetEmployee,
  subscribeEmployee,
  validateEmployee,
  type EmployeeField,
} from "@/lib/employee";

export function EmployeeForm() {
  const router = useRouter();
  const value = useSyncExternalStore(subscribeEmployee, getEmployee, () => EMPTY_EMPLOYEE);
  const businessMissing = useSyncExternalStore(
    subscribeBusiness,
    () => Object.values(getBusinessState().value).some((v) => v.trim() === ""),
    () => false,
  );
  const [errors, setErrors] = useState<Partial<Record<EmployeeField, string>>>({});

  function change(id: EmployeeField, next: string) {
    changeEmployee(id, next);
    const paired =
      id === "bank" || id === "account" ? { bank: undefined, account: undefined } : null;
    setErrors((prev) => ({ ...prev, [id]: undefined, ...paired }));
  }

  /** 숫자만 받아요. 앞 칸에 13자리를 붙여넣으면 뒤 칸까지 나눠 채워요. */
  function changeResident(id: EmployeeField, next: string) {
    const digits = next.replace(/\D/g, "");
    if (id === "residentBack") {
      change("residentBack", digits.slice(0, 7));
    } else {
      change("residentFront", digits.slice(0, 6));
      if (digits.length > 6) change("residentBack", digits.slice(6, 13));
    }
    setErrors((prev) => ({ ...prev, residentFront: undefined, residentBack: undefined }));
  }

  function submit() {
    const found = validateEmployee(getEmployee());
    setErrors(found);
    if (!focusFirstError(Object.keys(EMPTY_EMPLOYEE), found)) router.push("/contracts/new");
  }

  function clear() {
    if (!window.confirm("입력한 근로자 정보를 모두 지울까요?")) return;
    resetEmployee();
    setErrors({});
  }

  const control = (id: EmployeeField, hasHint = false) =>
    controlProps({ id, value: value[id], error: errors[id], hasHint, onChange: change });

  const residentError = errors.residentFront ?? errors.residentBack;
  const resident = (id: "residentFront" | "residentBack") => ({
    ...controlProps({ id, value: value[id], error: errors[id], onChange: changeResident }),
    "aria-describedby": "residentFront-hint" + (residentError ? " residentFront-error" : ""),
  });

  return (
    <form
      noValidate
      autoComplete="off"
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {businessMissing && (
        <p className="rounded-lg border border-foreground/30 p-4">
          사업장 정보에 빈칸이 있어요.{" "}
          <Link href="/business/create" className="font-semibold underline underline-offset-4">
            사업장 정보 마저 적기
          </Link>
        </p>
      )}
      <Field id="name" label="성명" need="필수" error={errors.name}>
        <input type="text" aria-required {...control("name")} />
      </Field>
      <Field
        id="residentFront"
        label="주민등록번호"
        need="필수"
        error={residentError}
        hint="어디에도 저장하지 않아서 새로고침하면 다시 적어야 해요."
        group
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            aria-required
            aria-label="주민등록번호 앞 6자리"
            {...resident("residentFront")}
          />
          <span aria-hidden>-</span>
          <input
            type="text"
            inputMode="numeric"
            aria-required
            aria-label="주민등록번호 뒤 7자리"
            {...resident("residentBack")}
          />
        </div>
      </Field>
      <Field id="address" label="주소" need="필수" error={errors.address}>
        <input type="text" aria-required {...control("address")} />
      </Field>
      <Field id="phone" label="연락처" need="권장" error={errors.phone}>
        <input type="tel" placeholder="010-1234-5678" {...control("phone")} />
      </Field>
      <Field id="bank" label="은행" need="권장" error={errors.bank}>
        <select {...control("bank")}>
          <option value="">은행 고르기</option>
          {BANKS.map((bank) => (
            <option key={bank} value={bank}>
              {bank}
            </option>
          ))}
        </select>
      </Field>
      <Field
        id="account"
        label="계좌번호"
        need="권장"
        error={errors.account}
        hint="임금을 받을 근로자 본인 명의의 계좌를 적어 주세요. 임금을 계좌로 주려면 꼭 필요해요."
      >
        <input
          type="text"
          inputMode="numeric"
          {...control("account", true)}
          onChange={(e) => change("account", e.target.value.replace(/[^\d-]/g, ""))}
        />
      </Field>
      <FormActions onClear={clear} />
    </form>
  );
}
