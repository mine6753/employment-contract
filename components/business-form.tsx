"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  Field,
  FormActions,
  MissingNotice,
  SECONDARY,
  controlProps,
  focusFirstError,
} from "@/components/form-field";
import {
  EMPTY_BUSINESS,
  EMPTY_STATE,
  changeBusiness,
  deleteProfile,
  getBusinessState,
  resetBusiness,
  saveProfile,
  subscribeBusiness,
  validateBusiness,
  type BusinessField,
} from "@/lib/business";
import { EMPTY_CONTRACT, getContract, subscribeContract, validateContract } from "@/lib/contract";
import { EMPTY_EMPLOYEE, getEmployee, subscribeEmployee, validateEmployee } from "@/lib/employee";

export function BusinessForm() {
  const router = useRouter();
  const state = useSyncExternalStore(subscribeBusiness, getBusinessState, () => EMPTY_STATE);
  const contract = useSyncExternalStore(subscribeContract, getContract, () => EMPTY_CONTRACT);
  const employee = useSyncExternalStore(subscribeEmployee, getEmployee, () => EMPTY_EMPLOYEE);
  const { value, profile } = state;
  // 브라우저에 저장된 값을 읽기 전에는 빈칸 안내를 보여 주지 않아요
  const loaded = state !== EMPTY_STATE;
  const byAccount = contract.payMethod === "계좌이체";
  const [errors, setErrors] = useState<Partial<Record<BusinessField, string>>>({});
  const [profileMessage, setProfileMessage] = useState("");

  function change(id: BusinessField, next: string) {
    changeBusiness(id, next);
    setErrors((prev) => ({ ...prev, [id]: undefined }));
    setProfileMessage("");
  }

  /** 오류가 있으면 보여주고 첫 번째 오류 칸으로 이동해요. 없으면 true */
  function report(found: typeof errors) {
    setErrors(found);
    return !focusFirstError(Object.keys(EMPTY_BUSINESS), found);
  }

  function save() {
    const result = saveProfile();
    if (!report(result.errors)) return setProfileMessage("");
    setProfileMessage(
      result.saved
        ? "저장했어요. 다음에 계약서를 쓸 때 자동으로 채워져요."
        : "이 브라우저에서는 저장할 수 없어요. 시크릿 창이라면 일반 창에서 열어 주세요.",
    );
  }

  function removeProfile() {
    if (!window.confirm("저장해 둔 기본 정보를 삭제할까요? 지금 화면에 적힌 내용은 남아요."))
      return;
    deleteProfile();
    setProfileMessage("저장해 둔 기본 정보를 삭제했어요.");
  }

  function clear() {
    const question = profile
      ? "입력한 내용을 지울까요? 저장해 둔 기본 정보는 남아요."
      : "입력한 내용을 모두 지울까요?";
    if (!window.confirm(question)) return;
    resetBusiness();
    setErrors({});
    setProfileMessage("");
  }

  const control = (id: BusinessField, hasHint = false) =>
    controlProps({ id, value: value[id], error: errors[id], hasHint, onChange: change });

  return (
    <form
      noValidate
      autoComplete="off"
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        setProfileMessage("");
        if (report(validateBusiness(getBusinessState().value))) router.push("/contracts/preview");
      }}
    >
      <MissingNotice
        steps={[
          {
            name: "근로조건",
            href: "/contracts/new",
            show: loaded && Object.keys(validateContract(contract)).length > 0,
          },
          {
            // 주민등록번호는 새로고침하면 지워지므로 여기서 다시 안내해요
            name: "근로자 정보",
            href: "/employees/new",
            show: loaded && Object.keys(validateEmployee(employee, byAccount)).length > 0,
          },
        ]}
      />
      <section
        aria-labelledby="profile-title"
        className="space-y-6 rounded-lg border border-foreground/15 p-5 sm:p-6"
      >
        <div>
          <h2 id="profile-title" className="text-heading font-semibold">
            기본 정보 설정
          </h2>
          <p className="mt-1 text-foreground/80">저장해 두면 다음에도 자동으로 채워져요.</p>
        </div>
        <Field id="name" label="사업장명" need="필수" error={errors.name}>
          <input type="text" aria-required placeholder="이디야커피 ○○점" {...control("name")} />
        </Field>
        <Field id="owner" label="대표자명" need="필수" error={errors.owner}>
          <input type="text" aria-required {...control("owner")} />
        </Field>
        <Field
          id="registrationNumber"
          label="사업자등록번호"
          need="필수"
          error={errors.registrationNumber}
        >
          <input
            type="text"
            inputMode="numeric"
            aria-required
            placeholder="123-45-67891"
            {...control("registrationNumber")}
          />
        </Field>
        <Field id="address" label="사업장 주소" need="필수" error={errors.address}>
          <input type="text" aria-required {...control("address")} />
        </Field>
        <Field
          id="workplace"
          label="근무 장소"
          need="필수"
          error={errors.workplace}
          hint="직원이 일하는 매장을 적어 주세요. 예: 이디야커피 ○○점"
        >
          <input
            type="text"
            aria-required
            placeholder="이디야커피 ○○점"
            {...control("workplace", true)}
          />
          {value.address.trim() && value.workplace !== value.address && (
            <button
              type="button"
              className={`${SECONDARY} mt-3`}
              onClick={() => change("workplace", value.address)}
            >
              사업장 주소와 같음
            </button>
          )}
        </Field>
        <Field id="phone" label="사업장 연락처" need="필수" error={errors.phone}>
          <input type="tel" aria-required placeholder="02-123-4567" {...control("phone")} />
        </Field>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={SECONDARY} onClick={save}>
            저장
          </button>
          {profile && (
            <button
              type="button"
              className="h-12 px-3 text-foreground/80 underline underline-offset-4 hover:text-foreground"
              onClick={removeProfile}
            >
              저장한 정보 삭제
            </button>
          )}
        </div>
        <p role="status" className="font-medium empty:hidden">
          {profileMessage}
        </p>
      </section>

      <FormActions onClear={clear} />
    </form>
  );
}
