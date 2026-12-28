import { probationError, type Contract } from "@/lib/contract";
import { QUESTIONS } from "@/lib/questions";
import { createStore, readFields, session, writeFields } from "@/lib/storage";

/** 이디야 근로규정은 모든 계약서에 들어가고, 특약은 고른 항목만 들어가요. */

export type Clause = { id: string; title: string; text: string };
/** 점주가 참고하는 적용 범위와 예외. 계약서에는 들어가지 않아요. */
export type Scope = { scope: string; except: string };
export type Extra = Clause &
  Scope & {
    /** 목록에서 제목 아래에 보이는 쉬운 설명. 계약서에는 들어가지 않아요. */
    summary: string;
    /** 월급제 계약에만 넣을 수 있는 특약 */
    monthlyOnly?: boolean;
    /** 점주가 적는 칸. 적은 내용은 문장의 {detail} 자리에 들어가요. */
    detail?: { label: string; placeholder: string };
    /** 숫자를 적는 칸. 적은 숫자는 문장의 {key} 자리에 들어가요. */
    numbers?: NumberField[];
    /** 점주가 고르는 목록. 고른 내용은 문장의 {detail} 자리에 들어가요. */
    choices?: { label: string; items: Choice[] };
  };
export type NumberField = {
  key: string;
  /** 오류 문장에 쓰는 이름 (조사 포함) */
  name: string;
  label: string;
  unit: string;
  max: number;
  placeholder: string;
};
/** 이름에 N 이 있으면 할인율을 적는 칸이 함께 열려요. */
export type Choice = { id: string; label: string; placeholder: string };
type Group<T> = { title: string; items: T[] };

/** 이디야에서 제공하는 근로규정 원문이에요. 필수라서 화면에서 뺄 수 없어요. 제목만 화면용으로 붙였으니 문장은 고치지 마세요. */
export const RULE_GROUPS: Group<Clause>[] = [
  {
    title: "기본 복무규율",
    items: [
      {
        id: "health",
        title: "건강진단과 보건증 제출",
        text: "채용이 확정된 근로자(수습기간 포함)는 반드시 건강진단을 받고 그 결과서(보건증)를 사용자에게 제출하여야 합니다.",
      },
      {
        id: "schedule",
        title: "근무일과 근무시간 준수",
        text: "근로자는 본 근로계약에서 정한 본인의 소정근로일 및 소정근로시간을 위반하지 않도록 합니다.",
      },
      {
        id: "hygiene",
        title: "복장과 위생관리",
        text: `아래 각 항목에서와 같이 복장규정을 준수하고, 항시 위생관리를 철저히 해야 합니다.
가. 운영 시작부터 마감시까지, 정해진 절차와 방식에 따라 매대 내∙외부 정리 및 세척작업을 빠짐없이 이행합니다.
나. POS기기 이용 및 결재 등을 한 이후 음료제조시 필히 사전에 손 세척 및 소독을 하여야 합니다.
다. 매장 내에서는 휴게시간을 제외하고 반드시 근무복장을 착용하고, 외출시에는 사복으로 갈아입어야 합니다.
※ 근무복장 : 머리카락이 외부에 드러나지 않도록 위생모 착용
규정 유니폼 상의와 앞치마, 발목을 덮을 수 있는 어두운 색상의 긴 바지와 신발(슬리퍼 제외) 착용
근무시간 중 안경을 제외한 시계, 팔찌, 반지 등 모든 장신구 착용 기타 매니큐어 등 사용 금지
라. 베이커리류 및 원재료 등의 해동, 제조, 소분시 빠짐없이 유통기한 및 안전보관일을 확인하고 기입하여야 하고, 음료 제조에 사용되는 커피원두 및 파우더 등에 이물이 혼합되지 않도록 보관과 사용에 각별히 유의합니다.
마. 근로자는 위 항목에 적시한 사항 기타 관련 세부사항에 대하여 가맹본부의 위생 매뉴얼을 준수하여야 합니다.`,
      },
      {
        id: "safety",
        title: "화상 등 안전사고 주의",
        text: "근무 중에는 온수기, 포터필터 및 에스프레소머신과 스팀기 등 고열의 기구를 다루게 됩니다. 따라서 다른 무엇보다 근무 중에 화상 등의 재해를 입지 않도록 주의하고, 주변 근로자의 안전 또한 배려해 주시기 바랍니다.",
      },
      {
        id: "hazard",
        title: "위험 요소 알리기",
        text: "사업장 내에서 유해 또는 위험한 원재료, 시설물의 결함 등이 발견되는 경우 근로자는 즉시 사용자에게 알려야 합니다.",
      },
      {
        id: "service",
        title: "고객 응대",
        text: "내방 고객에게 친절하게 응대하고, 메뉴 주문시 추가 요청사항 확인 및 할인, 멤버십 적립 등을 빠짐없이 합니다.",
      },
      {
        id: "recipe",
        title: "가맹본부 레시피 준수",
        text: "이디야커피의 음료 및 베이커리류 등의 메뉴 제조시에는 반드시 가맹본부 매뉴얼 기준의 레시피에 따라야 합니다.",
      },
    ],
  },
  {
    title: "금지되는 행위",
    items: [
      {
        id: "harassment",
        title: "괴롭힘과 성희롱 금지",
        text: "동료 메이트 및 근로자들간 업무상 적정범위를 넘어 불쾌감을 유발하거나 업무환경을 악화시키는 괴롭힘 행위 및 모든 유형의 성희롱 행위 등을 엄격히 금지합니다.",
      },
      {
        id: "property",
        title: "매장 물품의 사적 사용 금지",
        text: "사용자의 영업재산에 해당하는 매장 내 기기 및 원재료 기타 비품 등을 사적인 용도로 사용해서는 안되며, 이는 해당 행위로 인한 개인 수익의 창출여부를 묻지 아니합니다.",
      },
      {
        id: "shift-pressure",
        title: "근무시간 변경 강요 금지",
        text: "각 근로자 개인의 근로시간은 급여와 직결되는 주요 근로조건으로, 자신의 직위 또는 직급 등을 이용하여 타인의 자율 의사에 반하는 근무시간 변경행위는 허용되지 않습니다.",
      },
    ],
  },
  {
    title: "근로계약의 종료 및 기타사항",
    items: [
      {
        id: "end-safety",
        title: "안전과 위생관리",
        text: "근로자는 작업장 내의 위험한 물품을 다룰 때에는 항시 안전에 유의하고, 매장 내 위생관리를 철저히 합니다.",
      },
      {
        id: "end-discipline",
        title: "징계사유",
        text: "복장규정을 위반하거나 근태관리를 태만히 하는 경우 등 불량한 업무태도는 해고 등의 징계사유가 될 수 있습니다.",
      },
      {
        id: "end-notice",
        title: "퇴직 30일 전 통보",
        text: `근로자가 개인사유로 퇴직하고자 할 경우 반드시 희망 퇴직일로부터 30일 이전까지 사용자에게 통보하여야 합니다.
근로자가 이를 위반하여 사업장에 피해가 발생할 경우, 사용자는 근로자에 대하여 민∙형사상 책임을 물을 수 있습니다.`,
      },
      {
        id: "end-payment",
        title: "퇴직할 때 임금과 퇴직금 정산",
        text: "근로계약 종료로 인한 임금, 퇴직금 등 금품청산은 퇴직일로부터 14일 이내로 합니다. 단, 퇴직자와 합의한 경우 또는 무단 퇴사 등으로 퇴직일자를 확정하기 어려운 경우에는 이를 돌아오는 급여지급일에 할 수 있습니다.",
      },
    ],
  },
  {
    title: "계약 외의 사항",
    items: [
      {
        id: "others",
        title: "그 밖의 사항은 법령에 따름",
        text: "그 밖에 근로계약 및 본 서면의 적시규정 외의 사항은 해당 사업장의 상시근로자 수에 따라 적용되는 근로기준법의 관련 법령 등에서 정하는 바에 따릅니다.",
      },
    ],
  },
];

/** 모든 계약서의 특약사항 맨 앞에 들어가는 필수 특약. 문장은 배포 전에 노무사 검토가 필요해요. */
export const FIXED_CLAUSES: (Clause & Scope)[] = [
  {
    id: "loss",
    title: "매장 손실에 대한 변상",
    text: "근로자가 고의 또는 과실로 매장에 손실을 입힌 경우 근로자는 실제 손해의 범위에서 과실 정도에 따라 이를 변상하여야 합니다. 점주는 손실의 내용과 금액을 확인할 수 있는 자료를 근로자에게 알리고, 변상 금액과 방법은 서로 협의하여 정합니다. 변상 금액은 임금에서 공제하지 않으며, 정상적인 업무 중에 생기는 통상적인 손실과 근로자에게 책임이 없는 손실은 변상 대상에서 제외합니다.",
    scope: "기계와 비품 파손, 현금 부족, 재료 손실 등 매장에 생긴 실제 손해",
    except: "정상적인 업무 중에 생기는 통상적인 손실, 근로자에게 책임이 없는 손실",
  },
];

const DRINK = "예: 커피류와 베버리지만 한정, 신규 음료는 제외";
const BAKERY = "예: 하루 1개까지";

/**
 * 선택 특약 (기획서 4-5). 탭 > 세부항목 > 특약 순서로 묶어요.
 * 문장은 배포 전에 노무사 검토가 필요해요.
 */
export const EXTRA_TABS: { title: string; groups: Group<Extra>[] }[] = [
  {
    title: "근무",
    groups: [
      {
        title: "근무 일정",
        items: [
          {
            id: "change",
            title: "근무 일정 변경",
            summary: "서로 합의하면 근무일과 시간을 바꿀 수 있어요",
            text: "근무일과 근무시간은 점주와 근로자가 서로 합의하여 변경할 수 있으며, 변경한 내용은 문자메시지나 서면으로 남깁니다. 근로자의 개인 사정으로 변경이 필요한 경우 근로자는 되도록 빨리 알리고 점주의 승인을 받습니다. 변경된 일정이 계속되는 경우에는 근로계약서를 다시 작성하여 교부합니다.",
            scope: "근무일, 근무시간, 근무 요일의 변경",
            except: "점주와 근로자가 합의하지 않은 변경",
          },
          {
            id: "rotation",
            title: "교대근무",
            summary: "오픈, 미들, 마감을 번갈아 근무해요",
            text: "근로자는 오픈, 미들, 마감으로 나누어 교대로 근무할 수 있습니다. 점주는 근무표를 미리 알려 주고, 정해진 근무표를 바꿀 때에는 근로자의 동의를 받습니다.",
            scope: "오픈, 미들, 마감 교대와 근무표 변경",
            except: "근로자가 동의하지 않은 근무표 변경",
          },
          {
            id: "extra-work",
            title: "별도 근무",
            summary: "재고조사나 교육 때 동의를 받고 추가로 근무해요",
            text: "재고조사, 교육, 행사 등으로 정해진 근무시간 외에 근무가 필요한 경우 점주는 미리 근로자의 동의를 받고, 추가로 근무한 시간에 대한 임금을 지급합니다.",
            scope: "재고조사, 교육, 행사 등 정해진 시간 외의 근무",
            except: "근로자가 동의하지 않은 추가 근무",
          },
        ],
      },
      {
        title: "근로시간과 휴게",
        items: [
          {
            id: "work-record",
            title: "출퇴근 기록과 연장근로",
            summary: "출퇴근은 기록으로 확인하고, 연장근로는 미리 승인받아요",
            text: "근로시간은 매장에서 정한 출퇴근 기록(POS, 앱 등)을 기준으로 확인하며, 기록이 실제와 다른 경우에는 실제로 근무한 시간을 확인하여 바로잡습니다. 연장근로는 점주의 사전 승인을 받아 하고, 승인은 메신저 등 기록이 남는 방법으로 합니다. 점주가 지시한 준비와 정리 시간은 근로시간에 포함합니다.",
            scope: "출퇴근 기록, 연장근로 승인, 근무 전후 준비와 정리",
            except: "기록이 실제 근무한 시간과 다른 경우",
          },
          {
            id: "break-use",
            title: "휴게시간 이용",
            summary: "정해진 시간에 매장 밖에서도 자유롭게 쉬어요",
            text: "휴게시간은 매장 상황을 고려하여 점주가 정한 시간에 근무 도중에 줍니다. 휴게시간에 근로자는 고객 응대와 대기에서 벗어나 매장 외출을 포함하여 자유롭게 쉴 수 있습니다.",
            scope: "근무 도중에 주는 휴게시간",
            except: "휴게시간에 점주의 지시로 일한 경우 (근로시간으로 계산)",
          },
          {
            id: "unworked",
            title: "일하지 않은 시간의 임금",
            summary: "지각이나 조퇴는 그 시간만큼만 빼요",
            text: "지각, 조퇴, 사적인 외출로 일하지 않은 시간은 분 단위로 계산하여 그 시간만큼만 임금에서 공제합니다. 이 밖에 벌금을 매기거나 더 많이 공제하지 않습니다.",
            scope: "지각, 조퇴, 사적인 외출",
            except: "연차 등 유급으로 쉬는 시간, 점주의 사정으로 일하지 못한 시간",
          },
        ],
      },
      {
        title: "근무 태도",
        items: [
          {
            id: "no-show",
            title: "무단결근",
            summary: "이틀 연속이나 한 달 3회 이상이면 징계할 수 있어요",
            text: "근로자가 정당한 사유와 사전 연락 없이 연속하여 2일 이상 또는 한 달에 3회 이상 결근한 경우 점주는 사유를 확인한 뒤 징계하거나 근로계약을 해지할 수 있습니다. 해고하는 경우에는 근로기준법의 해고예고 규정을 따릅니다.",
            scope: "사유와 연락 없이 연속 2일 이상 또는 한 달 3회 이상 결근한 경우",
            except: "질병이나 사고 등 정당한 사유가 있는 경우",
          },
          {
            id: "health-renew",
            title: "보건증 갱신과 위생",
            summary: "보건증이 끝나기 전에 갱신하고, 진한 향수는 쓰지 않아요",
            text: "근로자는 건강진단결과서(보건증)의 유효기간이 끝나기 전에 갱신하여 제출합니다. 보건증이 없거나 만료되어 법령상 근무할 수 없는 경우에는 제출할 때까지 휴무하며, 이 기간은 무급으로 합니다. 또한 식품 위생을 위하여 근무 중에는 진한 향수를 사용하지 않습니다.",
            scope: "보건증 갱신과 제출, 근무 중 향수 사용",
            except: "유효한 보건증을 이미 제출한 경우",
          },
        ],
      },
      {
        title: "업무",
        items: [
          {
            id: "job-scope",
            title: "업무 범위",
            summary: "제조, 응대, 결제, 포장, 청소, 재고 정리를 포함해요",
            text: "근로자의 업무는 음료와 디저트 제조, 고객 응대, POS 결제, 배달 주문 접수와 포장, 매장 청소와 설거지, 원부자재 소분과 재고 정리를 포함합니다.",
            scope: "음료와 디저트 제조, 고객 응대, 결제, 포장, 청소, 재고 정리",
            except: "계약서에 없는 업무 (근로자와 따로 합의)",
          },
          {
            id: "checklist",
            title: "오픈과 마감 점검",
            summary: "점검표에 따라 문, 전원, 가스 등을 확인해요",
            text: "오픈과 마감 근무자는 점주가 제공한 점검표에 따라 출입문 잠금, 냉난방기·제빙기·커피머신·가스·전원 상태, 동파 방지 조치, CCTV 작동 여부를 확인하고 점주에게 보고합니다. 점검에 쓴 시간은 근로시간에 포함합니다.",
            scope: "오픈 근무자와 마감 근무자의 점검과 보고",
            except: "오픈과 마감을 맡지 않는 근무자",
          },
        ],
      },
      {
        title: "신규 직원",
        items: [
          {
            id: "probation",
            title: "수습기간",
            summary: "수습기간과 그동안의 임금 비율을 정해요",
            text: "수습기간은 근무 시작일부터 {months}개월로 하고, 이 기간에는 이 계약서에서 정한 임금의 {rate}%를 지급합니다.",
            scope: "새로 근무를 시작하는 근로자",
            except: "수습기간을 두지 않기로 한 근로자",
            numbers: [
              {
                key: "months",
                name: "수습기간을",
                label: "수습기간은 몇 개월인가요?",
                unit: "개월",
                max: 12,
                placeholder: "예: 3",
              },
              {
                key: "rate",
                name: "임금 비율을",
                label: "수습기간에 임금의 몇 %를 주나요?",
                unit: "%",
                max: 100,
                placeholder: "예: 90 또는 100",
              },
            ],
          },
          {
            id: "probation-review",
            title: "수습 평가와 본채용",
            summary: "수습기간에 평가하고 본채용을 정해요",
            text: "점주는 수습기간 동안 근로자의 업무 능력, 근태, 지시 이행, 위생과 안전 수칙 준수를 평가하며, 계속 근무하기 어렵다고 판단하는 경우 그 이유를 알리고 본채용을 하지 않거나 근로계약을 해지할 수 있습니다. 해고하는 경우에는 근로기준법의 해고예고 규정을 따릅니다.",
            scope: "수습기간 중인 근로자",
            except: "수습기간을 정하지 않았거나 이미 끝난 근로자",
          },
        ],
      },
      {
        title: "복지",
        items: [
          {
            id: "food",
            title: "식사 제공",
            summary: "근무시간 중에 식사를 제공해요",
            text: "점주는 근무시간 중에 근로자에게 식사를 제공합니다.",
            scope: "근무시간 중에 제공하는 식사",
            except: "시급제 근로자, 근무하지 않는 날",
            monthlyOnly: true,
          },
          {
            id: "snack",
            title: "취식",
            summary: "근무하는 날 음료와 베이커리를 무료나 직원가로 제공해요",
            text: "점주는 근로자가 근무하는 날 다음과 같이 매장 제품을 제공하거나 할인합니다: {detail}. 근무하지 않는 날에는 제공하거나 할인하지 않습니다. 다만 근로자가 미리 점주에게 따로 연락하여 확인받은 경우에는 점주의 재량으로 허용할 수 있습니다.",
            scope: "근무하는 날 본인이 먹는 음료와 베이커리",
            except:
              "근무하지 않는 날 (미리 점주에게 연락하여 확인받은 경우만 가능), 지인에게 제공하는 경우",
            choices: {
              label: "무엇을 제공하나요?",
              items: [
                { id: "bakery-free", label: "베이커리 무료", placeholder: BAKERY },
                { id: "drink-sale", label: "음료 직원가 N% 할인", placeholder: DRINK },
                { id: "bakery-sale", label: "베이커리 직원가 N% 할인", placeholder: BAKERY },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    title: "매장",
    groups: [
      {
        title: "고객 응대",
        items: [
          {
            id: "claim",
            title: "고객 불만과 사고 보고",
            summary: "임의로 환불하거나 다시 보내지 않고 먼저 보고해요",
            text: "잘못 만든 음료, 음료 파손, 배달 누락 등으로 고객 불만이나 사고가 생긴 경우 근로자는 임의로 현금 환불이나 무상 재발송을 하지 않고, 즉시 점주에게 보고하여 지시에 따라 처리합니다.",
            scope: "잘못 만든 음료, 음료 파손, 배달 누락, 고객 불만",
            except: "다친 사람이 있는 등 긴급한 조치가 먼저 필요한 경우",
          },
        ],
      },
      {
        title: "비품과 기계",
        items: [
          {
            id: "uniform",
            title: "유니폼과 비품 지급",
            summary: "무상으로 지급하고 퇴직할 때 돌려받아요",
            text: "점주는 근무에 필요한 다음의 물품을 무상으로 지급하고, 근로자는 퇴직할 때 이를 반납합니다: {detail}",
            scope: "점주가 무상으로 지급한 유니폼과 비품",
            except: "근로자가 개인적으로 준비한 물품",
            detail: { label: "무엇을 지급하나요?", placeholder: "예: 유니폼 상의, 앞치마, 위생모" },
          },
          {
            id: "machine",
            title: "기계 사용과 고장",
            summary: "고장을 바로 알리고, 실제 손해가 생기면 변상을 청구할 수 있어요",
            text: "근로자는 매장 기계를 사용 방법에 맞게 다루고, 고장이나 이상을 발견하면 바로 점주에게 알립니다. 근로자의 고의나 과실로 기계가 고장 난 경우 점주는 실제 손해의 범위에서 과실 정도에 따라 변상을 청구할 수 있습니다. 변상 금액은 서로 협의하여 정하고, 임금에서 공제하지 않습니다.",
            scope: "커피머신, 그라인더, 제빙기 등 매장 기계",
            except: "정상적으로 사용하던 중의 고장, 노후로 생긴 고장",
          },
          {
            id: "cctv",
            title: "고장 원인 CCTV 확인",
            summary: "고장 원인을 CCTV 영상으로 확인할 수 있어요",
            text: "기계의 고장이나 이상이 발견된 경우 점주는 원인을 확인하기 위하여 매장의 안전을 위해 설치한 CCTV의 녹화 영상을 확인하고 보관할 수 있으며, 이를 근거로 실제 손해의 범위에서 변상을 청구할 수 있습니다. CCTV 영상은 근무 태도를 감시하는 데 사용하지 않습니다.",
            scope: "기계의 고장이나 이상이 발견된 경우의 원인 확인",
            except: "근무 태도 감시, 고장과 관계없는 영상 확인",
          },
        ],
      },
    ],
  },
];

export const tabItems = ({ groups }: (typeof EXTRA_TABS)[number]) =>
  groups.flatMap(({ items }) => items);
const EXTRAS = EXTRA_TABS.flatMap(tabItems);

export const needsRate = ({ label }: Choice) => label.includes("N%");
export const choiceLabel = (choice: Choice, details: Options["details"]) =>
  choice.label.replace("N", details[rateId(choice.id)] || "N");

const pickedChoices = ({ choices }: Extra, options: Options) =>
  choices?.items.filter(({ id }) => options.choices.includes(id)) ?? [];

export function clauseText(clause: Extra, options: Options) {
  const { details } = options;
  const chosen = pickedChoices(clause, options).map((choice) => {
    const note = details[choice.id]?.trim();
    return choiceLabel(choice, details) + (note ? ` (${note})` : "");
  });
  const filled = clause.choices
    ? chosen.join(", ") || "(아래에서 골라요)"
    : details[clause.id]?.trim() || "(직접 적어요)";
  return (clause.numbers ?? []).reduce(
    (text, { key }) => text.replace(`{${key}}`, details[numberId(clause.id, key)] || "N"),
    clause.text.replace("{detail}", () => filled),
  );
}

/* ── 특약 검사 ─────────────────────────────────────────────── */

export type Issue = {
  /** true 면 고치기 전에는 계약서에 넣을 수 없어요. */
  block: boolean;
  message: string;
};

const WAGE = "(임금|급여|월급|시급|일당)";
const NOT = "(않|없|안 |못|금지|포기|미지급|미적용|제외)";

/**
 * 상시근로자 5인 미만 사업장에도 적용되는 규정을 기준으로, 자주 쓰이는 표현만 찾아요.
 * 모든 위법 문구를 걸러내지는 못해요. hit 에 걸리고 except 에 걸리지 않은 문장만 알려줘요.
 */
const CHECKS: { hit: RegExp; except?: RegExp; block: boolean; message: string }[] = [
  {
    // 근로기준법 제20조
    hit: /벌금|위약금|범칙금|(배상|변상|물어).*(\d|[만천백]) ?원|(\d|[만천백]) ?원.*(배상|변상|물어)/,
    except: /(벌금|위약금|범칙금|배상|변상).*(않|없|금지)/,
    block: true,
    message: "벌금이나 배상 금액을 미리 정할 수 없어요. 금액을 빼고, 지켜야 할 내용만 적어 주세요.",
  },
  {
    // 근로기준법 제43조
    hit: new RegExp(
      `${WAGE}.*(공제|차감|삭감|깎|제하고|빼고)|((부족한|모자란) ?(금액|돈|현금|시재)|차액).*(채우|채워|채운|메꾸|메꿔|부담|물어)`,
    ),
    except: /보험|세금|소득세|법령|시간만큼|시간에 해당|않|금지/,
    block: true,
    message:
      "임금에서 임의로 돈을 뺄 수 없어요. 임금을 깎거나 부족한 돈을 채우게 하는 내용을 빼 주세요.",
  },
  {
    // 근로기준법 제43조
    hit: new RegExp(
      `${WAGE}.*(지급하지 않|주지 않|지급 안|안 [주준줌]|미지급|포기|없[다음습])|무급`,
    ),
    except: /가산|휴게|휴일|휴가|휴무|결근|시간만큼/,
    block: true,
    message:
      "일한 시간의 임금은 교육이나 수습 기간에도 지급해야 해요. 임금을 주지 않는 내용을 빼 주세요.",
  },
  {
    // 최저임금법 제6조
    hit: /최저임금.*(미만|이하|보다 (적|낮)|포기|미적용|적용하지 않)/,
    except: /(미만|이하|낮|적).*(않|없)/,
    block: true,
    message: "최저임금보다 적게 주기로 한 약속은 효력이 없어요. 이 내용을 빼 주세요.",
  },
  {
    hit: /수습.*(\d+ ?(%|퍼센트|프로|할)|감액|삭감)/,
    except: /수습.*(100 ?%|감액하지 않|삭감하지 않)/,
    block: false,
    message:
      "수습 기간에 최저임금보다 적게 주려면 1년 이상 계약이어야 하고, 3개월까지 10%만 줄일 수 있어요. 단순노무 업무는 줄일 수 없어요.",
  },
  {
    // 근로기준법 제55조
    hit: new RegExp(`주휴.*${NOT}`),
    except: /15시간 미만/,
    block: true,
    message: "주 15시간 이상 일하는 직원에게는 주휴수당을 지급해야 해요. 이 내용을 빼 주세요.",
  },
  {
    // 근로자퇴직급여 보장법
    hit: new RegExp(`(퇴직금|퇴직급여).*(${NOT}|포함)`),
    except: /1년 미만|15시간 미만/,
    block: true,
    message:
      "1년 이상, 주 15시간 이상 일한 직원에게는 퇴직금을 지급해야 해요. 미리 포기하게 하거나 임금에 포함할 수 없어요.",
  },
  {
    // 근로기준법 제7조
    hit: /(퇴사|퇴직|사직|그만두|그만둘).*(할 수 없|수 없|못|불가|금지|제한)/,
    block: true,
    message:
      "그만두지 못하게 할 수 없어요. “퇴사 30일 전에 알려 주세요”처럼 협조를 부탁하는 내용으로 바꿔 주세요.",
  },
  {
    hit: /(후임|대체 ?근무자|대타|대신 (일|근무)할).*(구하|구해|찾)/,
    block: false,
    message:
      "대신 일할 사람을 구하는 것은 사업주의 책임이에요. 직원의 의무로 정하지 않는 편이 안전해요.",
  },
  {
    // 근로기준법 제26조
    hit: /(즉시|바로|언제든|당일|예고 ?없이|통보 ?없이).*해고/,
    except: /해고.*(않|없|금지)/,
    block: false,
    message:
      "3개월 이상 일한 직원을 해고하려면 30일 전에 알리거나 30일분 이상의 통상임금을 지급해야 해요.",
  },
  {
    // 남녀고용평등법 제11조
    hit: /(결혼|혼인|임신|출산|육아).*(퇴사|퇴직|사직|해고|그만|종료|금지)/,
    except: /(퇴사|퇴직|사직|해고|종료).*(않|없|금지)/,
    block: true,
    message: "결혼, 임신, 출산을 이유로 그만두게 할 수 없어요. 이 내용을 빼 주세요.",
  },
  {
    hit: new RegExp(`(4대 ?보험|사대보험|고용보험|산재|국민연금|건강보험).*${NOT}|미가입`),
    except: /60시간 미만/,
    block: true,
    message: "사회보험 가입은 법에서 정해요. 가입하지 않기로 약속할 수 없으니 이 내용을 빼 주세요.",
  },
  {
    hit: /3\.3|프리랜서|개인사업자|사업소득/,
    block: true,
    message: "근로계약을 맺은 직원은 3.3% 프리랜서로 처리할 수 없어요. 이 내용을 빼 주세요.",
  },
  {
    // 근로기준법 제54조
    hit: new RegExp(`휴게.*(${NOT}|미제공)`),
    except: /4시간 미만|지장을 주지 않|휴게.*(제외|무급)|근무(를|하지|시키지|를 시키지)/,
    block: true,
    message:
      "4시간 일하면 30분, 8시간 일하면 1시간 이상 쉬는 시간을 줘야 해요. 이 내용을 빼 주세요.",
  },
  {
    hit: /(노동청|노동부|노동위원회|민.{0,2}형사|이의를? ?제기|이의제기).*(않|못|없|금지|포기)/,
    block: true,
    message: "신고하거나 이의를 제기할 권리를 막을 수 없어요. 이 내용을 빼 주세요.",
  },
  {
    // 근로기준법 제22조
    hit: /(통장|신분증|여권).*(맡|보관)|강제 ?저축|(임금|급여|월급|시급).*(저축|적립)/,
    except: /사본/,
    block: true,
    message: "통장이나 신분증을 맡아 두거나 임금을 저축하게 할 수 없어요. 이 내용을 빼 주세요.",
  },
  {
    hit: /보증금|예치금|(배상|변상)/,
    except:
      /(보증금|예치금|배상|변상).*(않|없)|실제 손해의 범위에서|(배상|변상).*(\d|[만천백]) ?원/,
    block: false,
    message:
      "실제 손해가 생겨도 임금에서 바로 뺄 수 없고, 보증금을 미리 받는 것도 피하는 편이 안전해요.",
  },
];

/** 문장마다 따로 봐요. 막아야 하는 내용이 먼저 나와요. */
export function findIssues(text: string): Issue[] {
  const sentences = text.split(/\n|(?<!\d)\.|\.(?!\d)|[!?;]/);
  return CHECKS.filter(({ hit, except }) => sentences.some((s) => hit.test(s) && !except?.test(s)))
    .map(({ block, message }) => ({ block, message }))
    .sort((a, b) => Number(b.block) - Number(a.block));
}

/* ── 입력값 ────────────────────────────────────────────────── */

export type CustomClause = { id: number; title: string; body: string };
export type Options = {
  picked: string[];
  details: Record<string, string>;
  /** 특약 안에서 고른 선택지 */
  choices: string[];
  custom: CustomClause[];
  /** 질문(lib/questions.ts)마다 고른 답의 이름. 이름이 바뀐 답은 다시 골라야 해요. */
  answers: Record<string, string>;
};
export type OptionErrors = Record<string, string | undefined>;

export const EMPTY_OPTIONS: Options = {
  picked: [],
  details: {},
  choices: [],
  custom: [],
  answers: {},
};

export const detailId = (id: string) => `${id}-detail`;
export const numberId = (id: string, key: string) => `${id}-${key}`;
export const rateId = (id: string) => numberId(id, "rate");
/** 특약 하나에 딸린 칸들. 오류를 찾거나 지울 때 써요. */
export const fieldIds = ({ id, numbers, choices }: Extra) => [
  detailId(id),
  ...(numbers ?? []).map(({ key }) => numberId(id, key)),
  ...(choices?.items ?? []).flatMap((c) => [rateId(c.id), detailId(c.id)]),
];
export const titleId = ({ id }: CustomClause) => `clause-${id}-title`;
export const bodyId = ({ id }: CustomClause) => `clause-${id}-body`;

const BLOCKED = "이대로는 계약서에 넣을 수 없어요. 아래 안내를 보고 고쳐 주세요.";
const isBlocked = (text: string) => findIssues(text).some(({ block }) => block);

/** 고른 수습기간이 근로조건과 맞는지 봐요. 고칠 점이 있으면 알려줘요. */
export function probationIssue({ picked, details }: Options, contract: Contract) {
  if (!picked.includes("probation")) return undefined;
  const [months, rate] = ["months", "rate"].map((key) =>
    Number(details[numberId("probation", key)]),
  );
  return months && rate ? probationError(contract, months, rate) : undefined;
}

/** 화면에 보이는 순서대로 담아서, 첫 번째 오류로 바로 이동할 수 있어요. */
export function validateOptions(options: Options, contract: Contract) {
  const { picked, details, custom } = options;
  const e: OptionErrors = {};
  for (const clause of EXTRAS) {
    const { id, detail, numbers = [], choices } = clause;
    if (!picked.includes(id)) continue;
    if (detail) {
      const text = details[id] ?? "";
      if (!text.trim()) e[detailId(id)] = "내용을 적어 주세요.";
      else if (isBlocked(text)) e[detailId(id)] = BLOCKED;
    }
    for (const { key, name, max } of numbers) {
      const n = Number(details[numberId(id, key)]);
      if (!(n >= 1 && n <= max)) {
        e[numberId(id, key)] = `${name} 1부터 ${max} 사이의 숫자로 적어 주세요.`;
      }
    }
    if (id === "probation" && numbers.every(({ key }) => !e[numberId(id, key)])) {
      const message = probationIssue(options, contract);
      if (message) e[numberId(id, "rate")] = message;
    }
    const chosen = pickedChoices(clause, options);
    if (choices && chosen.length === 0) e[detailId(id)] = "하나 이상 골라 주세요.";
    for (const choice of chosen) {
      const rate = Number(details[rateId(choice.id)]);
      if (needsRate(choice) && !(rate >= 1 && rate <= 100)) {
        e[rateId(choice.id)] = "할인율을 1부터 100 사이의 숫자로 적어 주세요.";
      }
      if (isBlocked(details[choice.id] ?? "")) e[detailId(choice.id)] = BLOCKED;
    }
  }
  for (const clause of custom) {
    if (!clause.title.trim()) e[titleId(clause)] = "특약 제목을 적어 주세요.";
    else if (isBlocked(clause.title)) e[titleId(clause)] = BLOCKED;
    if (!clause.body.trim()) e[bodyId(clause)] = "특약 내용을 적어 주세요.";
    else if (isBlocked(clause.body)) e[bodyId(clause)] = BLOCKED;
  }
  return e;
}

/** 계약서에 들어가는 특약: 필수 특약, 고른 특약, 직접 쓴 특약 순서예요. */
/** 이 계약에 넣을 수 있는 특약인지. 임금 형태를 아직 안 골랐으면 모두 보여 줘요. */
export const isAllowed = ({ monthlyOnly }: Extra, { payType }: Contract) =>
  !(monthlyOnly && payType === "시급");

/** 고른 뒤에 시급제로 바꿨을 때, 월급제에만 넣는 특약을 빼요. */
export const allowedOptions = (options: Options, contract: Contract): Options => ({
  ...options,
  picked: options.picked.filter((id) =>
    EXTRAS.some((clause) => clause.id === id && isAllowed(clause, contract)),
  ),
});

/** 질문에서 고른 운영 기준을 계약서 문장으로 바꿔요. 문장이 없는 답은 계약서에 넣지 않아요. */
export const answeredClauses = ({ answers }: Options) =>
  QUESTIONS.flatMap(({ id, title, answers: choices }) => {
    const text = choices.find(({ label }) => label === answers[id])?.text;
    return text ? [{ key: id, title, text }] : [];
  });

export const pickedClauses = (options: Options) => [
  ...FIXED_CLAUSES.map(({ id, title, text }) => ({ key: id, title, text })),
  ...answeredClauses(options),
  ...EXTRAS.filter(({ id }) => options.picked.includes(id)).map((clause) => ({
    key: clause.id,
    title: clause.title,
    text: clauseText(clause, options),
  })),
  ...options.custom.map((clause) => ({
    key: titleId(clause),
    title: clause.title.trim(),
    text: clause.body.trim(),
  })),
];

/* ── 저장 ──────────────────────────────────────────────────── */

const DRAFT_KEY = "employment-contract:options-draft";
const EXTRA_IDS = EXTRAS.map(({ id }) => id);
const CHOICE_IDS = EXTRAS.flatMap(({ choices }) => choices?.items.map(({ id }) => id) ?? []);
const DETAIL_KEYS = [
  ...EXTRAS.flatMap(({ id, numbers = [] }) => [id, ...numbers.map(({ key }) => numberId(id, key))]),
  ...CHOICE_IDS.flatMap((id) => [id, rateId(id)]),
];

function parse(text: string | undefined): unknown {
  try {
    return JSON.parse(text ?? "null");
  } catch {
    return null;
  }
}

function load(): Options {
  const saved = readFields(session, DRAFT_KEY, [
    "picked",
    "details",
    "choices",
    "custom",
    "answers",
  ]);
  const picked = parse(saved.picked);
  const details = parse(saved.details);
  const choices = parse(saved.choices);
  const custom = parse(saved.custom);
  const answers = parse(saved.answers);
  return {
    picked: Array.isArray(picked) ? EXTRA_IDS.filter((id) => picked.includes(id)) : [],
    details: Object.fromEntries(
      Object.entries(details && typeof details === "object" ? details : {}).filter(
        ([key, text]) => DETAIL_KEYS.includes(key) && typeof text === "string",
      ),
    ),
    choices: Array.isArray(choices) ? CHOICE_IDS.filter((id) => choices.includes(id)) : [],
    custom: (Array.isArray(custom) ? custom : [])
      .filter((c) => typeof c?.title === "string" && typeof c?.body === "string")
      .map(({ title, body }, i) => ({ id: i + 1, title, body })),
    answers: Object.fromEntries(
      Object.entries(answers && typeof answers === "object" ? answers : {}).filter(([id, label]) =>
        QUESTIONS.some(
          (question) =>
            question.id === id && question.answers.some((answer) => answer.label === label),
        ),
      ),
    ),
  };
}

const store = createStore<Options>(load);

export const getOptions = store.get;
export const subscribeOptions = store.subscribe;

function change(patch: Partial<Options>) {
  const value = { ...store.get(), ...patch };
  const { picked, details, choices, custom, answers } = value;
  writeFields(session, DRAFT_KEY, {
    picked: JSON.stringify(picked),
    details: JSON.stringify(details),
    choices: JSON.stringify(choices),
    custom: JSON.stringify(custom),
    answers: JSON.stringify(answers),
  });
  store.set(value);
}

const flip = (list: string[], item: string) =>
  list.includes(item) ? list.filter((v) => v !== item) : [...list, item];

export function toggleExtra(id: string) {
  change({ picked: flip(store.get().picked, id) });
}

/** 여러 특약을 한 번에 담거나 빼요. */
export function setExtras(items: Extra[], on: boolean) {
  const ids = items.map(({ id }) => id);
  const rest = store.get().picked.filter((id) => !ids.includes(id));
  change({ picked: on ? [...rest, ...ids] : rest });
}

export function answerQuestion(id: string, label: string) {
  change({ answers: { ...store.get().answers, [id]: label } });
}

export function toggleChoice(id: string) {
  change({ choices: flip(store.get().choices, id) });
}

export function changeDetail(key: string, text: string) {
  change({ details: { ...store.get().details, [key]: text } });
}

export function addClause() {
  const { custom } = store.get();
  const clause = { id: Math.max(0, ...custom.map(({ id }) => id)) + 1, title: "", body: "" };
  change({ custom: [...custom, clause] });
  return clause;
}

export function changeClause(id: number, patch: Partial<Pick<CustomClause, "title" | "body">>) {
  change({ custom: store.get().custom.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
}

export function removeClause(id: number) {
  change({ custom: store.get().custom.filter((c) => c.id !== id) });
}

export function moveClause(id: number, step: -1 | 1) {
  const custom = [...store.get().custom];
  const from = custom.findIndex((c) => c.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= custom.length) return;
  [custom[from], custom[to]] = [custom[to], custom[from]];
  change({ custom });
}

/** 목록에서 고른 특약과 직접 쓴 특약만 지워요. 질문에서 고른 답은 남겨요. */
export function resetExtras() {
  change({ ...EMPTY_OPTIONS, answers: store.get().answers });
}
