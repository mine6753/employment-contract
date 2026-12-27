/** 입력 화면들이 함께 쓰는 브라우저 저장 기능. 서버로는 아무것도 보내지 않아요. */

/** 창을 닫으면 사라져요. 작성 중인 내용에 써요. */
export const session = () => sessionStorage;
/** 창을 닫아도 남아요. 사용자가 직접 "저장"을 누른 내용에만 써요. */
export const local = () => localStorage;

/** 저장이 막힌 브라우저에서는 false. 이때도 화면에 있는 동안은 입력이 유지돼요. */
export function writeFields(storage: () => Storage, key: string, value: object | null) {
  try {
    if (value) storage().setItem(key, JSON.stringify(value));
    else storage().removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** 저장된 값에서 아는 칸만 골라요. 칸이 모자라거나 내용이 깨졌으면 있는 만큼만 돌려줘요. */
export function readFields<K extends string>(
  storage: () => Storage,
  key: string,
  fields: K[],
): Partial<Record<K, string>> {
  const result: Partial<Record<K, string>> = {};
  try {
    const saved: unknown = JSON.parse(storage().getItem(key) ?? "null");
    if (saved && typeof saved === "object") {
      for (const field of fields) {
        const v = (saved as Record<string, unknown>)[field];
        if (typeof v === "string") result[field] = v;
      }
    }
  } catch {
    // 빈 칸으로 시작해요.
  }
  return result;
}

/** useSyncExternalStore 에 넣어 쓰는 작은 저장소. 처음 읽을 때 load 를 한 번 불러요. */
export function createStore<S>(load: () => S) {
  const listeners = new Set<() => void>();
  let current: { state: S } | null = null;
  return {
    get: () => (current ??= { state: load() }).state,
    set(state: S) {
      current = { state };
      listeners.forEach((notify) => notify());
    },
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
  };
}
