import type { Metadata } from "next";
import Link from "next/link";
import { ContractForm } from "@/components/contract-form";

export const metadata: Metadata = {
  title: "근로조건 | 무료 근로계약서",
};

export default function Page() {
  return (
    <div className="flex flex-1 flex-col break-keep text-body">
      <header className="border-b border-foreground/10">
        <div className="mx-auto max-w-xl px-5 py-4">
          <Link
            href="/"
            className="inline-block py-2 font-semibold underline-offset-4 hover:underline"
          >
            무료 근로계약서
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-10 md:py-14">
        <Link href="/contracts/options" className="inline-block py-2 underline underline-offset-4">
          이전: 특약
        </Link>
        <p className="mt-4 text-foreground/70">4단계 중 2단계</p>
        <h1 className="mt-1 text-title font-semibold">근로조건을 정해 주세요</h1>
        <p className="mt-3 mb-10 text-foreground/80">
          상시근로자 5인 미만 사업장 기준으로 확인해 드려요. 적은 내용은 서버로 보내지 않고, 이 창을
          닫으면 사라져요.
        </p>
        <ContractForm />
      </main>
    </div>
  );
}
