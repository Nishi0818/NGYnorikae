import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";

import { useTheme } from "@/lib/theme-context";

type Props = {
  kind: "date" | "time";
  value: string;
  onChange: (value: string) => void;
};

const LIGHT = {
  ink: "#2E2A24",
  navy: "#265347",
  muted: "#6E6455",
  border: "#E3DED2",
  surface: "#FFFFFF",
  chipBg: "rgba(38,83,71,0.06)",
  chipBorder: "rgba(38,83,71,0.12)",
  softBg: "rgba(38,83,71,0.07)",
  softBorder: "rgba(38,83,71,0.16)",
  onNavy: "#FFFFFF",
};

const DARK: typeof LIGHT = {
  ink: "#F2EFE6",
  navy: "#8CBCA7",
  muted: "#B0AEA2",
  border: "#4C504B",
  surface: "#323632",
  chipBg: "rgba(140,188,167,0.10)",
  chipBorder: "rgba(140,188,167,0.22)",
  softBg: "rgba(140,188,167,0.10)",
  softBorder: "rgba(140,188,167,0.25)",
  onNavy: "#12241B",
};

function usePalette() {
  return useTheme().effectiveScheme === "dark" ? DARK : LIGHT;
}

function useFieldStyles() {
  return useTheme().effectiveScheme === "dark" ? darkStyles : lightStyles;
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const WHEEL_ROW_HEIGHT = 44;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) { const now = new Date(); return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }; }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function parseTime(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  return match ? { hour: Number(match[1]), minute: Number(match[2]) } : { hour: 0, minute: 0 };
}

function formatDateValue(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function displayValue(kind: "date" | "time", value: string) {
  if (kind === "time") return value;
  const { year, month, day } = parseDate(value);
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  return `${year}年${month}月${day}日(${weekday})`;
}

/**
 * 日付・時刻の選択フィールド。テキスト入力はなく、タップで開くパネルから選ぶ。
 * 時刻は「時」と「分」のドラム（ホイール）とクイックチップ、日付はカレンダーから選択する。
 */
export function DateTimeField({ kind, value, onChange }: Props) {
  const styles = useFieldStyles();
  const colors = usePalette();
  const [open, setOpen] = useState(false);
  const panelProgress = useRef(new Animated.Value(0)).current;
  const parsedDate = parseDate(value);
  const [viewYear, setViewYear] = useState(parsedDate.year);
  const [viewMonth, setViewMonth] = useState(parsedDate.month);

  useEffect(() => {
    if (!open) { panelProgress.setValue(0); return; }
    const animation = Animated.timing(panelProgress, { toValue: 1, duration: 180, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [open, panelProgress]);

  const toggle = () => {
    if (!open && kind === "date") { setViewYear(parsedDate.year); setViewMonth(parsedDate.month); }
    setOpen((current) => !current);
  };

  return (
    <View>
      <Pressable
        style={({ pressed }) => [styles.field, pressed && styles.fieldPressed]}
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${kind === "date" ? "日付" : "時刻"}: ${displayValue(kind, value)}`}
      >
        <Ionicons name={kind === "date" ? "calendar-outline" : "time-outline"} size={18} color={colors.navy} />
        <Text style={styles.fieldValue}>{displayValue(kind, value)}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.muted} />
      </Pressable>
      {open && (
        <Animated.View style={[styles.panel, { opacity: panelProgress, transform: [{ translateY: panelProgress.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] }) }] }]}>
          {kind === "time" ? <TimePanel value={value} onChange={onChange} /> : (
            <DatePanel
              value={value}
              viewYear={viewYear}
              viewMonth={viewMonth}
              onNavigate={(year, month) => { setViewYear(year); setViewMonth(month); }}
              onSelect={(next) => { onChange(next); setOpen(false); }}
            />
          )}
          <Pressable style={({ pressed }) => [styles.closeRow, pressed && styles.fieldPressed]} onPress={() => setOpen(false)} accessibilityRole="button">
            <Text style={styles.closeText}>閉じる</Text>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

function TimePanel({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const styles = useFieldStyles();
  const { hour, minute } = parseTime(value);
  const setPart = (nextHour: number, nextMinute: number) => onChange(`${pad(nextHour)}:${pad(nextMinute)}`);
  const shiftMinutes = (delta: number) => {
    const total = ((hour * 60 + minute + delta) % 1440 + 1440) % 1440;
    setPart(Math.floor(total / 60), total % 60);
  };
  const setNow = () => {
    const now = new Date();
    setPart(now.getHours(), now.getMinutes());
  };
  return (
    <View>
      <View style={styles.quickRow}>
        <Pressable style={({ pressed }) => [styles.quickChip, pressed && styles.fieldPressed]} onPress={setNow} accessibilityRole="button">
          <Text style={styles.quickChipText}>今</Text>
        </Pressable>
        {[{ label: "+15分", delta: 15 }, { label: "+30分", delta: 30 }, { label: "+1時間", delta: 60 }].map(({ label, delta }) => (
          <Pressable key={label} style={({ pressed }) => [styles.quickChip, pressed && styles.fieldPressed]} onPress={() => shiftMinutes(delta)} accessibilityRole="button">
            <Text style={styles.quickChipText}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.wheelLabelRow}>
        <Text style={styles.wheelLabel}>時</Text>
        <View style={styles.wheelColonSpacer} />
        <Text style={styles.wheelLabel}>分</Text>
      </View>
      <View style={styles.wheelWrap}>
        <View style={styles.wheelBand} pointerEvents="none" />
        <WheelColumn values={HOURS} selectedIndex={hour} onSelect={(index) => setPart(index, minute)} format={(v) => String(v)} accessibilityLabel="時" />
        <Text style={styles.wheelColon}>:</Text>
        <WheelColumn values={MINUTES} selectedIndex={minute} onSelect={(index) => setPart(hour, index)} format={(v) => pad(v)} accessibilityLabel="分" />
      </View>
    </View>
  );
}

/**
 * ドラム式（ホイール）の1列分。スクロール位置がそのまま選択値になり、
 * 止まった位置へ吸着（スナップ）する。行をタップしても選べる。
 * クイックチップなど外部から値が変わった場合は、位置を追随させる。
 */
function WheelColumn({ values, selectedIndex, onSelect, format, accessibilityLabel }: {
  values: number[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  format: (value: number) => string;
  accessibilityLabel: string;
}) {
  const styles = useFieldStyles();
  const scrollRef = useRef<ScrollView | null>(null);
  const selfIndexRef = useRef(selectedIndex);
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 初期位置合わせ（contentOffsetだけでは効かない環境向け）
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: selfIndexRef.current * WHEEL_ROW_HEIGHT, animated: false });
    });
    return () => cancelAnimationFrame(frame);
    // 初回マウント時のみでよい
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 外部からの値変更にホイール位置を追随させる（自分のスクロール由来の変更では動かさない）
  useEffect(() => {
    if (selfIndexRef.current !== selectedIndex) {
      selfIndexRef.current = selectedIndex;
      scrollRef.current?.scrollTo({ y: selectedIndex * WHEEL_ROW_HEIGHT, animated: true });
    }
  }, [selectedIndex]);

  useEffect(() => () => {
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
  }, []);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.max(0, Math.min(values.length - 1, Math.round(event.nativeEvent.contentOffset.y / WHEEL_ROW_HEIGHT)));
    if (index !== selfIndexRef.current) {
      selfIndexRef.current = index;
      onSelect(index);
    }
    // マウスホイール等ではスクロール終了イベントが来ない環境があるため、止まったら吸着させる
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    snapTimerRef.current = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: selfIndexRef.current * WHEEL_ROW_HEIGHT, animated: true });
    }, 140);
  };

  const snapToCurrent = () => {
    scrollRef.current?.scrollTo({ y: selfIndexRef.current * WHEEL_ROW_HEIGHT, animated: true });
  };

  return (
    <View style={styles.wheelColumn}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ROW_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        contentOffset={{ x: 0, y: selectedIndex * WHEEL_ROW_HEIGHT }}
        onScroll={handleScroll}
        onMomentumScrollEnd={snapToCurrent}
        onScrollEndDrag={snapToCurrent}
        accessibilityLabel={accessibilityLabel}
      >
        <View style={{ height: WHEEL_ROW_HEIGHT * 2 }} />
        {values.map((v, index) => {
          const distance = Math.abs(index - selectedIndex);
          return (
            <Pressable
              key={v}
              style={styles.wheelRow}
              onPress={() => {
                selfIndexRef.current = index;
                onSelect(index);
                scrollRef.current?.scrollTo({ y: index * WHEEL_ROW_HEIGHT, animated: true });
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: index === selectedIndex }}
            >
              <Text style={[styles.wheelText, distance === 1 && styles.wheelTextNear, distance >= 2 && styles.wheelTextFar, index === selectedIndex && styles.wheelTextActive]}>{format(v)}</Text>
            </Pressable>
          );
        })}
        <View style={{ height: WHEEL_ROW_HEIGHT * 2 }} />
      </ScrollView>
    </View>
  );
}

function DatePanel({ value, viewYear, viewMonth, onNavigate, onSelect }: {
  value: string;
  viewYear: number;
  viewMonth: number;
  onNavigate: (year: number, month: number) => void;
  onSelect: (value: string) => void;
}) {
  const styles = useFieldStyles();
  const colors = usePalette();
  const selected = parseDate(value);
  const today = new Date();
  const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const cells: (number | null)[] = [...Array.from({ length: firstWeekday }, () => null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const move = (delta: number) => {
    const next = new Date(viewYear, viewMonth - 1 + delta, 1);
    onNavigate(next.getFullYear(), next.getMonth() + 1);
  };
  return (
    <View>
      <View style={styles.monthHeader}>
        <Pressable style={({ pressed }) => [styles.monthNav, pressed && styles.fieldPressed]} onPress={() => move(-1)} accessibilityRole="button" accessibilityLabel="前の月">
          <Ionicons name="chevron-back" size={17} color={colors.navy} />
        </Pressable>
        <Text style={styles.monthTitle}>{viewYear}年{viewMonth}月</Text>
        <Pressable style={({ pressed }) => [styles.monthNav, pressed && styles.fieldPressed]} onPress={() => move(1)} accessibilityRole="button" accessibilityLabel="次の月">
          <Ionicons name="chevron-forward" size={17} color={colors.navy} />
        </Pressable>
      </View>
      <View style={styles.weekHeader}>
        {WEEKDAYS.map((weekday) => <Text key={weekday} style={styles.weekHeaderText}>{weekday}</Text>)}
      </View>
      <View style={styles.dayGrid}>
        {cells.map((day, index) => {
          if (day === null) return <View key={`blank-${index}`} style={styles.dayCell} />;
          const isSelected = selected.year === viewYear && selected.month === viewMonth && selected.day === day;
          const isToday = today.getFullYear() === viewYear && today.getMonth() + 1 === viewMonth && today.getDate() === day;
          return (
            <Pressable
              key={day}
              style={[styles.dayCell, isToday && styles.dayCellToday, isSelected && styles.dayCellSelected]}
              onPress={() => onSelect(formatDateValue(viewYear, viewMonth, day))}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>{day}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function createStyles(C: typeof LIGHT) {
  return StyleSheet.create({
    field: { minHeight: 50, marginTop: 9, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 13, borderRadius: 15, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
    fieldPressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
    fieldValue: { flex: 1, color: C.ink, fontFamily: "NotoSansJP", fontSize: 15, fontWeight: "700", paddingVertical: 8 },
    panel: { marginTop: 8, padding: 13, borderRadius: 15, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
    quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 },
    quickChip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: C.chipBg, borderWidth: 1, borderColor: C.chipBorder },
    quickChipText: { color: C.navy, fontSize: 12, fontWeight: "800" },
    wheelLabelRow: { flexDirection: "row", justifyContent: "center", marginBottom: 2 },
    wheelLabel: { width: 92, textAlign: "center", color: C.muted, fontSize: 11, fontWeight: "800" },
    wheelColonSpacer: { width: 24 },
    wheelWrap: { position: "relative", flexDirection: "row", justifyContent: "center", alignItems: "center", height: WHEEL_ROW_HEIGHT * 5 },
    wheelBand: { position: "absolute", left: 0, right: 0, top: WHEEL_ROW_HEIGHT * 2, height: WHEEL_ROW_HEIGHT, borderRadius: 12, backgroundColor: C.softBg, borderWidth: 1, borderColor: C.softBorder },
    wheelColumn: { width: 92, height: WHEEL_ROW_HEIGHT * 5 },
    wheelRow: { height: WHEEL_ROW_HEIGHT, alignItems: "center", justifyContent: "center" },
    wheelText: { color: C.ink, fontFamily: "NotoSansJP", fontSize: 20, fontWeight: "700" },
    wheelTextNear: { opacity: 0.55 },
    wheelTextFar: { opacity: 0.28 },
    wheelTextActive: { color: C.navy, fontSize: 23, fontWeight: "800", opacity: 1 },
    wheelColon: { width: 24, textAlign: "center", color: C.ink, fontFamily: "NotoSansJP", fontSize: 22, fontWeight: "800" },
    monthHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
    monthNav: { width: 30, height: 30, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: C.softBg },
    monthTitle: { color: C.ink, fontSize: 14, fontWeight: "800" },
    weekHeader: { flexDirection: "row" },
    weekHeaderText: { width: "14.28%", textAlign: "center", color: C.muted, fontSize: 11, fontWeight: "700", paddingVertical: 4 },
    dayGrid: { flexDirection: "row", flexWrap: "wrap" },
    dayCell: { width: "14.28%", aspectRatio: 1, maxHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: 10 },
    dayCellToday: { borderWidth: 1, borderColor: C.navy },
    dayCellSelected: { backgroundColor: C.navy },
    dayText: { color: C.ink, fontSize: 13, fontWeight: "700" },
    dayTextSelected: { color: C.onNavy },
    closeRow: { alignSelf: "flex-end", marginTop: 10, paddingHorizontal: 10, paddingVertical: 5 },
    closeText: { color: C.navy, fontSize: 12, fontWeight: "800" },
  });
}

const lightStyles = createStyles(LIGHT);
const darkStyles = createStyles(DARK);
