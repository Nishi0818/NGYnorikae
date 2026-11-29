import { describe, expect, it } from "vitest";

import { buildSearchQuery, parseSearchQuery, type SearchUrlState } from "../lib/search-url";

describe("search-url", () => {
  it("往復で検索条件が一致する（到着モード・曜日指定あり）", () => {
    const state: SearchUrlState = {
      origin: "栄",
      destination: "名古屋",
      dateText: "2026-11-29",
      timeText: "08:30",
      dayMode: "holiday",
      timeMode: "arrival",
    };
    expect(parseSearchQuery(buildSearchQuery(state))).toEqual(state);
  });

  it("既定値（auto・出発）はクエリに含めず、復元時に既定値へ戻る", () => {
    const state: SearchUrlState = {
      origin: "金山",
      destination: "平安通",
      dateText: "2026-11-30",
      timeText: "12:05",
      dayMode: "auto",
      timeMode: "departure",
    };
    const query = buildSearchQuery(state);
    expect(query).not.toContain("day=");
    expect(query).not.toContain("mode=");
    expect(parseSearchQuery(query)).toEqual(state);
  });

  it("必須項目が欠けたら null", () => {
    expect(parseSearchQuery("?d=名古屋&date=2026-11-29&time=08:30")).toBeNull();
    expect(parseSearchQuery("?o=栄&date=2026-11-29&time=08:30")).toBeNull();
    expect(parseSearchQuery("?o=栄&d=栄&date=2026-11-29&time=08:30")).toBeNull();
    expect(parseSearchQuery("")).toBeNull();
  });

  it("日付・時刻の形式が不正なら null", () => {
    expect(parseSearchQuery("?o=栄&d=名古屋&date=2026/11/29&time=08:30")).toBeNull();
    expect(parseSearchQuery("?o=栄&d=名古屋&date=2026-11-29&time=25:30")).toBeNull();
    expect(parseSearchQuery("?o=栄&d=名古屋&date=2026-11-29&time=8:30")).toBeNull();
  });

  it("未知の day / mode は既定値に丸める", () => {
    const parsed = parseSearchQuery("?o=栄&d=名古屋&date=2026-11-29&time=08:30&day=xxx&mode=yyy");
    expect(parsed?.dayMode).toBe("auto");
    expect(parsed?.timeMode).toBe("departure");
  });
});
