import type { Metadata } from "next";
import Link from "next/link";
import { ContractPreview } from "@/components/contract-preview";

export const metadata: Metadata = {
  title: "계약서 미리보기 | 무료 근로계약서",
};

export default function Page() {
  return (
    <div className="flex flex-1 flex-col break-keep text-body print:block">
      <header className="border-b border-foreground/10 print:hidden">
        <div className="mx-auto max-w-3xl px-5 py-4">
          <Link
            href="/"
            className="inline-block py-2 font-semibold underline-offset-4 hover:underline"
          >
            무료 근로계약서
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 md:py-14 print:max-w-none print:p-0">
        <div className="print:hidden">
          <Link
            href="/contracts/options"
            className="inline-block py-2 underline underline-offset-4"
          >
            이전: 규정과 특약
          </Link>
          <h1 className="mt-4 text-title font-semibold">계약서를 확인해 주세요</h1>
          <p className="mt-3 mb-10 text-foreground/80">
            내용이 맞는지 직원과 함께 확인하고 서명해 주세요. 서명한 계약서는 직원에게도 한 부 줘야
            해요.
          </p>
        </div>
        <ContractPreview />
      </main>
    </div>
  );
}
