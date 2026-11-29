import { describe, expect, it } from "vitest";

import { findArrivalOptions, findTimedRouteByArrival } from "../lib/subway/network";

describe("findArrivalOptions", () => {
  it("昼間は到着が厳密に早くなる順に複数候補が並び、始発印は付かない", async () => {
    const options = await findArrivalOptions({
      origin: "いりなか",
      destination: "ナゴヤドーム前矢田",
      arrivalByMinutes: 12 * 60,
      dayType: "weekday",
      preference: "fastest",
      count: 3,
    });
    expect(options.length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < options.length; i += 1) {
      expect(options[i].route.arrivalMinutes).toBeLessThan(options[i - 1].route.arrivalMinutes);
      expect(options[i].route.arrivalMinutes).toBeLessThanOrEqual(12 * 60);
    }
    expect(options.every((option) => !option.isFirstTrain)).toBe(true);
    // 先頭は通常の到着検索の結果と一致する
    const primary = await findTimedRouteByArrival({
      origin: "いりなか",
      destination: "ナゴヤドーム前矢田",
      arrivalByMinutes: 12 * 60,
      dayType: "weekday",
      preference: "fastest",
    });
    expect(options[0].route.actualDepartureMinutes).toBe(primary?.actualDepartureMinutes);
    expect(options[0].route.arrivalMinutes).toBe(primary?.arrivalMinutes);
  });

  it("朝の早い締切では残りの便を列挙し、最後の1件だけ始発になる", async () => {
    const options = await findArrivalOptions({
      origin: "上飯田",
      destination: "平安通",
      arrivalByMinutes: 7 * 60,
      dayType: "weekday",
      preference: "fastest",
      count: 20,
    });
    expect(options.length).toBeGreaterThanOrEqual(1);
    expect(options.length).toBeLessThan(20);
    expect(options[options.length - 1].isFirstTrain).toBe(true);
    expect(options.slice(0, -1).every((option) => !option.isFirstTrain)).toBe(true);
    for (let i = 1; i < options.length; i += 1) {
      expect(options[i].route.arrivalMinutes).toBeLessThan(options[i - 1].route.arrivalMinutes);
    }
  });

  it("不正な駅では空を返す", async () => {
    await expect(findArrivalOptions({
      origin: "存在しない駅",
      destination: "平安通",
      arrivalByMinutes: 12 * 60,
      dayType: "weekday",
      preference: "fastest",
    })).resolves.toEqual([]);
  });
});
