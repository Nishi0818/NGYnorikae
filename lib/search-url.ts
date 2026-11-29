// 検索条件をURLクエリに載せて、共有・ブックマーク・リロード時の復元を可能にするための純粋関数群。
// dayMode は DayMode（"auto" | "weekday" | "holiday"）を文字列として扱う。
export type SearchUrlState = {
  origin: string;
  destination: string;
  dateText: string;
  timeText: string;
  dayMode: string;
  timeMode: "departure" | "arrival";
};

const DAY_MODES: readonly string[] = ["auto", "weekday", "holiday"];

/** 検索条件からクエリ文字列を作る。既定値（dayMode=auto / timeMode=departure）は省略する。 */
export function buildSearchQuery(state: SearchUrlState): string {
  const params = new URLSearchParams();
  params.set("o", state.origin);
  params.set("d", state.destination);
  params.set("date", state.dateText);
  params.set("time", state.timeText);
  if (state.dayMode !== "auto") params.set("day", state.dayMode);
  if (state.timeMode !== "departure") params.set("mode", state.timeMode);
  return params.toString();
}

/** クエリ文字列から検索条件を復元する。必須項目が欠ける・形式が不正なら null。 */
export function parseSearchQuery(search: string): SearchUrlState | null {
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  } catch {
    return null;
  }
  const origin = params.get("o") ?? "";
  const destination = params.get("d") ?? "";
  if (!origin || !destination || origin === destination) return null;
  const dateText = params.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return null;
  const timeText = params.get("time") ?? "";
  if (!/^\d{2}:\d{2}$/.test(timeText)) return null;
  const hour = Number(timeText.slice(0, 2));
  const minute = Number(timeText.slice(3, 5));
  if (hour > 23 || minute > 59) return null;
  const dayRaw = params.get("day") ?? "auto";
  const dayMode = DAY_MODES.includes(dayRaw) ? dayRaw : "auto";
  const timeMode = params.get("mode") === "arrival" ? "arrival" : "departure";
  return { origin, destination, dateText, timeText, dayMode, timeMode };
}
