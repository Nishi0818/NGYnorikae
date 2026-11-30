import { describe, expect, it } from "vitest";
import { findDepartureRouteResults } from "../lib/subway/network";

describe("所要時間の定義", () => {
  it("栄→藤が丘 22:09検索は 22:10発→22:33着で23分になる", async () => {
    const results = await findDepartureRouteResults({
      origin: "栄",
      destination: "藤が丘",
      departureMinutes: 22 * 60 + 9,
      dayType: "weekday",
    });
    const fastest = results?.options.fastest;
    expect(fastest).not.toBeNull();
    expect(fastest!.actualDepartureMinutes).toBe(22 * 60 + 10);
    expect(fastest!.arrivalMinutes).toBe(22 * 60 + 33);
    expect(fastest!.totalMinutes).toBe(23);
    expect(fastest!.totalMinutes).toBe(fastest!.arrivalMinutes - fastest!.actualDepartureMinutes);
  });
});
