import { describe, expect, it } from "vitest";

import { findNearestStation, haversineMeters } from "../lib/nearest-station";
import { STATION_LOCATIONS } from "../lib/subway/station-locations.generated";

describe("station locations data", () => {
  it("地下鉄・名鉄の主要駅に座標がある", () => {
    for (const station of ["栄", "名古屋", "金山", "藤が丘", "上飯田", "平安通", "名鉄名古屋", "常滑", "犬山"]) {
      expect(STATION_LOCATIONS[station], station).toBeDefined();
    }
    expect(Object.keys(STATION_LOCATIONS).length).toBeGreaterThanOrEqual(180);
  });

  it("座標が愛知周辺の範囲に収まる", () => {
    for (const [station, location] of Object.entries(STATION_LOCATIONS)) {
      expect(location.lat, station).toBeGreaterThan(34.5);
      expect(location.lat, station).toBeLessThan(35.7);
      expect(location.lng, station).toBeGreaterThan(136.4);
      expect(location.lng, station).toBeLessThan(138.1);
    }
  });
});

describe("findNearestStation", () => {
  it("栄駅の座標では栄が最寄りになる", () => {
    const result = findNearestStation(35.16999, 136.908031);
    expect(result?.station).toBe("栄");
    expect(result?.distanceMeters).toBeLessThan(50);
  });

  it("名古屋駅付近では名古屋か名鉄名古屋が返る", () => {
    const result = findNearestStation(35.1705, 136.8835);
    expect(["名古屋", "名鉄名古屋"]).toContain(result?.station);
  });

  it("haversineMeters は既知の距離と概ね一致する", () => {
    // 栄→名古屋は直線で約2.2km
    const distance = haversineMeters(35.16999, 136.908031, 35.171252, 136.883925);
    expect(distance).toBeGreaterThan(2000);
    expect(distance).toBeLessThan(2400);
  });
});
