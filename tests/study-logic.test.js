const test = require("node:test");
const assert = require("node:assert/strict");

const {
  addDays,
  isValidDateText,
  startOfWeek,
  toLocalDateText,
  weekdayIndex,
  DEFAULT_GOAL_MINUTES,
  GOAL_MIN,
  GOAL_MAX,
  LEVEL_LABELS,
  MONTH_LABELS_ES,
  parseGoal,
  resolveGoal,
  isValidMinutes,
  summarizeDays,
  percentageOf,
  levelForPercentage,
  formatPercent,
  buildMonthLabels,
  buildHeatMap,
} = require("../logic.js");

test("toLocalDateText usa la fecha local y rellena mes y día", () => {
  assert.equal(toLocalDateText(new Date(2026, 0, 5, 0, 30)), "2026-01-05");
  assert.equal(toLocalDateText(new Date(2026, 11, 20, 23, 30)), "2026-12-20");
  assert.equal(toLocalDateText(new Date(2024, 1, 29, 12, 0)), "2024-02-29");
});

test("isValidDateText acepta fechas reales y rechaza formatos o fechas imposibles", () => {
  assert.equal(isValidDateText("2026-12-20"), true);
  assert.equal(isValidDateText("2024-02-29"), true);
  assert.equal(isValidDateText("2026-02-29"), false);
  assert.equal(isValidDateText("2026-02-30"), false);
  assert.equal(isValidDateText("2026-13-01"), false);
  assert.equal(isValidDateText("2026-00-10"), false);
  assert.equal(isValidDateText("2026-1-01"), false);
  assert.equal(isValidDateText("20/12/2026"), false);
  assert.equal(isValidDateText("2026-12-20T10:00"), false);
  assert.equal(isValidDateText(""), false);
  assert.equal(isValidDateText(null), false);
  assert.equal(isValidDateText(undefined), false);
  assert.equal(isValidDateText(20261220), false);
});

test("addDays cruza meses, años y el 29 de febrero", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-01-01", -1), "2025-12-31");
  assert.equal(addDays("2024-02-28", 1), "2024-02-29");
  assert.equal(addDays("2024-03-01", -1), "2024-02-29");
  assert.equal(addDays("2026-03-29", 1), "2026-03-30");
  assert.equal(addDays("2026-10-25", 1), "2026-10-26");
});

test("startOfWeek devuelve el lunes de la semana natural", () => {
  assert.equal(startOfWeek("2026-12-14"), "2026-12-14");
  assert.equal(startOfWeek("2026-12-20"), "2026-12-14");
  assert.equal(startOfWeek("2026-12-16"), "2026-12-14");
  assert.equal(startOfWeek("2026-01-01"), "2025-12-29");
});

test("weekdayIndex usa lunes = 0 y domingo = 6", () => {
  assert.equal(weekdayIndex("2026-12-14"), 0);
  assert.equal(weekdayIndex("2026-12-17"), 3);
  assert.equal(weekdayIndex("2026-12-20"), 6);
});

test("toLocalDateText no desplaza fechas en los cambios de hora", () => {
  assert.equal(toLocalDateText(new Date(2026, 2, 29, 0, 30)), "2026-03-29");
  assert.equal(toLocalDateText(new Date(2026, 9, 25, 23, 30)), "2026-10-25");
});

test("parseGoal acepta enteros válidos y rechaza el resto", () => {
  for (const value of [1, 60, 1440, "1", "60", "1440", " 60 "]) {
    assert.equal(parseGoal(value).valid, true, `debería aceptar ${String(value)}`);
  }

  for (const value of ["", " ", "abc", "1.5", "60.0", 1.5, 0, -1, 1441, NaN, Infinity, null, undefined, true]) {
    assert.equal(parseGoal(value).valid, false, `debería rechazar ${String(value)}`);
  }

  assert.deepEqual(parseGoal("60"), { valid: true, value: 60 });
  assert.equal(DEFAULT_GOAL_MINUTES, 60);
  assert.equal(GOAL_MIN, 1);
  assert.equal(GOAL_MAX, 1440);
});

test("resolveGoal distingue ausente, válido e inválido", () => {
  assert.deepEqual(resolveGoal(null), { goal: 60, status: "missing" });
  assert.deepEqual(resolveGoal(undefined), { goal: 60, status: "missing" });
  assert.deepEqual(resolveGoal("60"), { goal: 60, status: "ok" });
  assert.deepEqual(resolveGoal(90), { goal: 90, status: "ok" });
  assert.deepEqual(resolveGoal(""), { goal: 60, status: "invalid" });
  assert.deepEqual(resolveGoal("abc"), { goal: 60, status: "invalid" });
  assert.deepEqual(resolveGoal(0), { goal: 60, status: "invalid" });
  assert.deepEqual(resolveGoal(1441), { goal: 60, status: "invalid" });
});

test("isValidMinutes solo acepta números finitos mayores que cero", () => {
  assert.equal(isValidMinutes(1), true);
  assert.equal(isValidMinutes(0.5), true);
  assert.equal(isValidMinutes(1440), true);
  assert.equal(isValidMinutes("45"), false);
  assert.equal(isValidMinutes(null), false);
  assert.equal(isValidMinutes(undefined), false);
  assert.equal(isValidMinutes(NaN), false);
  assert.equal(isValidMinutes(Infinity), false);
  assert.equal(isValidMinutes(0), false);
  assert.equal(isValidMinutes(-1), false);
});

test("summarizeDays suma válidos, descarta inválidos y distingue registros sin minutos", () => {
  const sessions = [
    { fecha: "2026-12-20", minutos: 30 },
    { fecha: "2026-12-20", minutos: 45 },
    { fecha: "2026-12-20", minutos: "60" },
    { fecha: "2026-12-20", minutos: 0 },
    { fecha: "2026-12-20", minutos: NaN },
    { fecha: "2026-12-20", minutos: Infinity },
    { fecha: "2026-12-20", minutos: null },
    { fecha: "2026-12-19", minutos: "30" },
    { fecha: "2026-12-18", minutos: -5 },
    { fecha: "2026-12-21", minutos: 10 },
    { fecha: "2026-02-30", minutos: 10 },
    null,
  ];

  const daily = summarizeDays(sessions, "2026-12-20");

  assert.deepEqual(daily.get("2026-12-20"), { hasRecords: true, totalMinutes: 75 });
  assert.deepEqual(daily.get("2026-12-19"), { hasRecords: true, totalMinutes: 0 });
  assert.deepEqual(daily.get("2026-12-18"), { hasRecords: true, totalMinutes: 0 });
  assert.equal(daily.has("2026-12-21"), false);
  assert.equal(daily.has("2026-02-30"), false);
  assert.equal(summarizeDays(null, "2026-12-20").size, 0);
});

test("percentageOf, levelForPercentage y formatPercent respetan las fronteras", () => {
  assert.equal(percentageOf(30, 60), 50);

  assert.equal(levelForPercentage(0), 0);
  assert.equal(levelForPercentage(0.1), 1);
  assert.equal(levelForPercentage(24.99), 1);
  assert.equal(levelForPercentage(25), 2);
  assert.equal(levelForPercentage(49.99), 2);
  assert.equal(levelForPercentage(50), 3);
  assert.equal(levelForPercentage(74.99), 3);
  assert.equal(levelForPercentage(75), 4);
  assert.equal(levelForPercentage(99.99), 4);
  assert.equal(levelForPercentage(100), 5);
  assert.equal(levelForPercentage(149.99), 5);
  assert.equal(levelForPercentage(150), 6);
  assert.equal(levelForPercentage(248), 6);

  assert.equal(formatPercent(0, 100), "0 %");
  assert.equal(formatPercent(24, 100), "24 %");
  assert.equal(formatPercent(1, 1440), "<1 %");
  assert.equal(formatPercent(100, 100), "100 %");
  assert.equal(formatPercent(248, 100), "248 %");
});

test("LEVEL_LABELS contiene el vocabulario fijo de los siete niveles", () => {
  assert.deepEqual(LEVEL_LABELS, [
    "Nivel 0 (sin estudio)",
    "Nivel 1 (muy bajo)",
    "Nivel 2 (bajo)",
    "Nivel 3 (medio)",
    "Nivel 4 (medio-alto)",
    "Nivel 5 (objetivo cumplido)",
    "Nivel 6 (superado 150 % o más)",
  ]);
});

test("buildMonthLabels etiqueta el mes parcial inicial y cada día 1", () => {
  const labels = buildMonthLabels("2025-12-22");

  assert.deepEqual(labels[0], { month: "2025-12", label: "dic", column: 0 });
  assert.deepEqual(labels.find((item) => item.month === "2026-01"), {
    month: "2026-01",
    label: "ene",
    column: 1,
  });

  const months = labels.map((item) => item.month);
  assert.equal(new Set(months).size, months.length);
  assert.ok(labels.every((item) => MONTH_LABELS_ES.includes(item.label)));
  assert.deepEqual(MONTH_LABELS_ES, [
    "ene",
    "feb",
    "mar",
    "abr",
    "may",
    "jun",
    "jul",
    "ago",
    "sep",
    "oct",
    "nov",
    "dic",
  ]);

  assert.deepEqual(buildMonthLabels("2026-06-01")[0], {
    month: "2026-06",
    label: "jun",
    column: 0,
  });
});

test("buildHeatMap construye 52 columnas y 364 días", () => {
  const map = buildHeatMap([], 60, "2026-12-20");

  assert.equal(map.today, "2026-12-20");
  assert.equal(map.goal, 60);
  assert.equal(map.firstMonday, "2025-12-22");
  assert.equal(map.currentWeekStart, "2026-12-14");
  assert.equal(map.columns.length, 52);
  assert.equal(map.days.length, 364);
  assert.equal(map.columns[0].weekStart, "2025-12-22");
  assert.equal(map.columns[51].weekStart, "2026-12-14");
  assert.equal(map.days[0].date, "2025-12-22");
  assert.equal(map.days[363].date, "2026-12-20");
  assert.equal(map.days[363].isToday, true);
  assert.equal(map.days[363].status, "no-session");
  assert.equal(map.hasAnyValidSession, false);
  assert.ok(map.days.every((cell) => cell.isFuture === false));
});

test("buildHeatMap marca los días futuros de la semana en curso", () => {
  const map = buildHeatMap([], 60, "2026-12-14");
  const today = map.days.find((cell) => cell.date === "2026-12-14");
  const future = map.days.find((cell) => cell.date === "2026-12-15");

  assert.equal(today.isToday, true);
  assert.equal(today.isFuture, false);
  assert.equal(future.isFuture, true);
  assert.equal(future.status, "future");
  assert.equal(future.totalMinutes, 0);
  assert.equal(map.hasAnyValidSession, false);
});

test("buildHeatMap aplica sesiones, niveles y porcentajes a las celdas", () => {
  const map = buildHeatMap(
    [
      { fecha: "2026-12-20", minutos: 60 },
      { fecha: "2026-12-19", minutos: 30 },
      { fecha: "2026-12-18", minutos: "60" },
    ],
    60,
    "2026-12-20"
  );

  const today = map.days.find((cell) => cell.date === "2026-12-20");
  const yesterday = map.days.find((cell) => cell.date === "2026-12-19");
  const invalidDay = map.days.find((cell) => cell.date === "2026-12-18");

  assert.equal(today.status, "available");
  assert.equal(today.totalMinutes, 60);
  assert.equal(today.level, 5);
  assert.equal(today.percentText, "100 %");
  assert.equal(today.hasRecords, true);

  assert.equal(yesterday.totalMinutes, 30);
  assert.equal(yesterday.level, 3);
  assert.equal(yesterday.percentText, "50 %");

  assert.equal(invalidDay.status, "no-valid-minutes");
  assert.equal(invalidDay.totalMinutes, 0);
  assert.equal(invalidDay.level, 0);
  assert.equal(invalidDay.hasRecords, true);
  assert.equal(invalidDay.percentText, "0 %");

  assert.equal(map.hasAnyValidSession, true);
});

test("buildHeatMap ignora futuras, inválidas y fechas fuera del periodo", () => {
  const map = buildHeatMap(
    [
      { fecha: "2026-12-15", minutos: 10 },
      { fecha: "2026-02-30", minutos: 10 },
      { fecha: "2020-01-01", minutos: 10 },
      { fecha: "2026-12-14", minutos: "10" },
    ],
    60,
    "2026-12-14"
  );

  assert.equal(map.days.find((cell) => cell.date === "2026-12-15").status, "future");
  assert.equal(map.days.find((cell) => cell.date === "2026-12-14").status, "no-valid-minutes");
  assert.equal(map.hasAnyValidSession, false);
  assert.equal(buildHeatMap(null, 60, "2026-12-20").hasAnyValidSession, false);
});

test("buildHeatMap cubre cambio de año, 29 de febrero y muchas sesiones", () => {
  const yearMap = buildHeatMap([], 60, "2026-01-01");
  assert.equal(yearMap.firstMonday, "2025-01-06");
  assert.equal(yearMap.days[0].date, "2025-01-06");
  assert.equal(yearMap.days[363].date, "2026-01-04");

  const leapMap = buildHeatMap(
    [{ fecha: "2024-02-29", minutos: 60 }],
    60,
    "2024-03-01"
  );
  const leapDay = leapMap.days.find((cell) => cell.date === "2024-02-29");
  assert.equal(leapDay.status, "available");
  assert.equal(leapDay.level, 5);

  const manySessions = Array.from({ length: 1000 }, () => ({
    fecha: "2026-12-20",
    minutos: 1,
  }));
  const manyMap = buildHeatMap(manySessions, 60, "2026-12-20");
  const manyDay = manyMap.days.find((cell) => cell.date === "2026-12-20");
  assert.equal(manyDay.totalMinutes, 1000);
  assert.equal(manyDay.level, 6);
  assert.equal(manyDay.percentText, "1667 %");
});

test("objetivo y sesiones corruptas son independientes", () => {
  assert.deepEqual(resolveGoal("corrupto"), { goal: 60, status: "invalid" });

  const sessions = [{ fecha: "2026-12-20", minutos: 45 }];
  const daily = summarizeDays(sessions, "2026-12-20");
  assert.equal(daily.get("2026-12-20").totalMinutes, 45);

  const mapWithBadGoal = buildHeatMap(sessions, "corrupto", "2026-12-20");
  assert.equal(mapWithBadGoal.goal, 60);
  assert.equal(mapWithBadGoal.hasAnyValidSession, true);
  assert.equal(
    mapWithBadGoal.days.find((cell) => cell.date === "2026-12-20").totalMinutes,
    45
  );

  const mapWithBadSessions = buildHeatMap(null, 90, "2026-12-20");
  assert.equal(mapWithBadSessions.goal, 90);
  assert.equal(mapWithBadSessions.hasAnyValidSession, false);
});


