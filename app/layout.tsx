import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

/**
 * 기본 글꼴: 프리젠테이션 (Freesentation, 제작 이주임, SIL 오픈폰트라이선스(OFL)). 원본은 눈누(noonnu.cc/font_page/1369).
 * 화면에서 쓰는 굵기(400·500·600)만 루트 fonts/ 폴더에 둬요.
 */
const freesentation = localFont({
  src: [
    { path: "../fonts/Freesentation-4Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/Freesentation-5Medium.woff2", weight: "500", style: "normal" },
    { path: "../fonts/Freesentation-6SemiBold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-freesentation",
  display: "swap",
  fallback: ["Apple SD Gothic Neo", "Malgun Gothic", "sans-serif"],
});

export const metadata: Metadata = {
  title: "무료 근로계약서",
  description: "5인 미만 사업장을 위한 무료 근로계약서 작성 서비스. 회원가입 없이 만들 수 있어요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${freesentation.className} ${freesentation.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
