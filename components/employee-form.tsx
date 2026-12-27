"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Field, FormActions, controlProps, focusFirstError } from "@/components/form-field";
import { getBusinessState, subscribeBusiness } from "@/lib/business";
import {
  EMPTY_EMPLOYEE,
  JOBS,
  changeEmployee,
  getEmployee,
  resetEmployee,
  subscribeEmployee,
  validateEmployee,
  type EmployeeField,
} from "@/lib/employee";

export function EmployeeForm() {
  const value = useSyncExternalStore(subscribeEmployee, getEmployee, () => EMPTY_EMPLOYEE);
  const businessMissing = useSyncExternalStore(
    subscribeBusiness,
    () => Object.values(getBusinessState().value).some((v) => v.trim() === ""),
    () => false,
  );
  const [errors, setErrors] = useState<Partial<Record<EmployeeField, string>>>({});
  const [status, setStatus] = useState("");

  function change(id: EmployeeField, next: string) {
    changeEmployee(id, next);
    setErrors((prev) => ({ ...prev, [id]: undefined }));
    setStatus("");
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
    const failed = focusFirstError(Object.keys(EMPTY_EMPLOYEE), found);
    setStatus(failed ? "" : "근로자 정보를 모두 확인했어요. 근로조건 화면은 준비 중이에요.");
  }

  function clear() {
    if (!window.confirm("입력한 근로자 정보를 모두 지울까요?")) return;
    resetEmployee();
    setErrors({});
    setStatus("");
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
      <Field
        id="job"
        label="직무"
        need="필수"
        error={errors.job}
        hint="오픈, 미들, 마감은 근무를 시작하는 시간을 기준으로 골라 주세요."
        group
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {JOBS.map((job, i) => (
            <label
              key={job.name}
              className={`cursor-pointer rounded-lg border px-4 py-3 outline-offset-2 has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-foreground ${
                errors.job ? "border-status-error" : "border-foreground/50"
              }`}
            >
              <input
                type="radio"
                id={i === 0 ? "job" : undefined}
                name="job"
                value={job.name}
                checked={value.job === job.name}
                onChange={() => change("job", job.name)}
                aria-describedby={errors.job ? "job-hint job-error" : "job-hint"}
                className="sr-only"
              />
              <span className="block font-semibold">{job.name}</span>
              <span className="block text-caption">예: {job.duties}</span>
            </label>
          ))}
        </div>
      </Field>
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
      <FormActions onClear={clear} status={status} />
    </form>
  );
}
