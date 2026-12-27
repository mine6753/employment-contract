/** 메인 화면 (기획서 4-1). 색은 styles/theme.css 토큰만 써요. */

const STEPS = [
  { title: "사업장 정보", body: "상호, 대표자, 주소, 상시근로자 수를 적어요." },
  { title: "근로자 정보", body: "이름, 직무, 근무 장소, 입사일을 적어요." },
  { title: "근로조건과 특약", body: "근무시간과 임금을 정하고, 필요한 조항만 체크해요." },
  { title: "확인하고 전달", body: "완성된 계약서를 보고 PDF로 저장하거나 인쇄해요." },
];

const PREPARE = [
  "사업장 이름, 대표자 이름, 주소",
  "근로자 이름과 맡을 업무",
  "근무 요일, 출퇴근 시간, 쉬는 시간",
  "임금 금액, 지급일, 지급 방법",
];

const SAMPLE = [
  ["사업장", "우리동네카페"],
  ["근로자", "홍길동"],
  ["업무", "음료 제조와 매장 관리"],
  ["근무일", "월요일부터 금요일"],
  ["근무시간", "09:00 – 15:00"],
  ["휴게시간", "12:00 – 12:30"],
  ["임금", "시급제, 매월 10일 지급"],
];

/** 작성 화면(/business/create)은 다음 단계에서 만들어요. 그때 이 버튼을 링크로 바꿔요. */
function StartButton() {
  return (
    <div>
      <button
        type="button"
        disabled
        aria-describedby="start-note"
        className="h-14 w-full rounded-lg bg-foreground px-8 text-body font-semibold text-background sm:w-auto"
      >
        무료로 작성 시작하기
      </button>
      <p id="start-note" className="mt-3 text-caption text-foreground/70">
        작성 화면은 준비 중이에요.
      </p>
    </div>
  );
}

function SampleContract() {
  return (
    <figure>
      <div className="rounded-lg border border-foreground/15 px-6 py-8 sm:px-10">
        <p className="text-center text-heading font-semibold">근로계약서</p>
        <dl className="mt-6 border-t border-foreground/15">
          {SAMPLE.map(([label, value]) => (
            <div key={label} className="flex gap-4 border-b border-foreground/10 py-3">
              <dt className="w-20 shrink-0 text-foreground/70">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex justify-between text-caption text-foreground/70">
          <span>사업주 (서명)</span>
          <span>근로자 (서명)</span>
        </div>
      </div>
      <figcaption className="mt-3 text-caption text-foreground/70">
        이해를 돕기 위한 예시예요. 실제 계약서에는 더 많은 항목이 들어가요.
      </figcaption>
    </figure>
  );
}

export default function Page() {
  return (
    <div className="flex flex-1 flex-col break-keep text-body">
      <header className="border-b border-foreground/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <span className="font-semibold">무료 근로계약서</span>
          <a href="#guide" className="py-2 underline-offset-4 hover:underline">
            이용 안내
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5">
        <section className="grid items-center gap-12 py-12 md:grid-cols-2 md:py-20">
          <div>
            <h1 className="text-title font-semibold sm:text-4xl sm:leading-tight">
              근로계약서,
              <br />
              빈칸만 채우면 완성돼요
            </h1>
            <p className="mt-5 mb-8 text-foreground/80">
              직원 5인 미만 사업장을 위한 무료 서비스예요. 회원가입 없이 정보를 적고 필요한 조건을
              고르면 계약서를 만들어 드려요.
            </p>
            <StartButton />
          </div>
          <SampleContract />
        </section>

        <section id="guide" className="scroll-mt-6 border-t border-foreground/10 py-12 md:py-16">
          <h2 className="text-title font-semibold">이렇게 만들어요</h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-2 md:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="flex size-8 items-center justify-center rounded-full border border-foreground/30 font-semibold">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-1 text-foreground/80">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-12 border-t border-foreground/10 py-12 md:grid-cols-2 md:py-16">
          <div>
            <h2 className="text-heading font-semibold">미리 준비해 주세요</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-foreground/80">
              {PREPARE.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-4 text-foreground/80">주민등록번호는 묻지 않아요.</p>
          </div>
          <div>
            <h2 className="text-heading font-semibold">누가 쓸 수 있나요?</h2>
            <p className="mt-4 text-foreground/80">
              상시근로자가 <strong className="font-semibold">5인 미만</strong>인 사업장의 사업주를
              위해 만들었어요. 5인 이상 사업장은 적용되는 법 기준이 달라 아직 지원하지 않아요.
            </p>
            <p className="mt-4 text-foreground/80">
              계약서 작성을 돕는 서비스이며 법률 자문을 대신하지 않아요. 판단이 어려운 내용은
              고용노동부나 공인노무사에게 확인해 주세요.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-foreground/10">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-2 px-5 py-8 text-caption text-foreground/70">
          <span>개인정보 처리방침 (준비 중)</span>
          <span>이용약관 (준비 중)</span>
        </div>
      </footer>
    </div>
  );
}
