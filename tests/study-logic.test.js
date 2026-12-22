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
  MAIN_LIST_LIMIT,
  MONTH_NAMES_ES,
  SESSION_TEXTS,
  isSessionRecord,
  getSessionDisplay,
  buildDeleteAriaLabel,
  orderSessions,
  buildSessionViews,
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

test("constantes y textos de sesiones tienen los valores aprobados", () => {
  assert.equal(MAIN_LIST_LIMIT, 5);
  assert.deepEqual(MONTH_NAMES_ES, [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ]);
  assert.deepEqual(SESSION_TEXTS, {
    noTheme: "Sin tema",
    noDate: "Sin fecha válida",
    noMinutes: "Sin minutos válidos",
    emptyMonth: "Sin sesiones este mes",
    invalidGroupTitle: "Sesiones sin fecha válida",
    showHistory: "Ver todas las sesiones",
    hideHistory: "Ocultar historial",
  });
});

test("isSessionRecord distingue sesiones guardadas de elementos ignorados", () => {
  assert.equal(isSessionRecord({}), true);
  assert.equal(isSessionRecord({ fecha: "2026-12-20" }), true);
  assert.equal(isSessionRecord(null), false);
  assert.equal(isSessionRecord(undefined), false);
  assert.equal(isSessionRecord("sesión"), false);
  assert.equal(isSessionRecord(42), false);
  assert.equal(isSessionRecord(true), false);
  assert.equal(isSessionRecord([]), false);
  assert.equal(isSessionRecord([{ fecha: "2026-12-20" }]), false);
});

test("getSessionDisplay usa valores seguros para el tema", () => {
  for (const session of [{}, { tema: null }, { tema: "" }, { tema: "   " }, { tema: 123 }]) {
    const display = getSessionDisplay(session);
    assert.equal(display.themeText, "Sin tema");
    assert.equal(display.themeMissing, true);
  }

  const display = getSessionDisplay({ tema: "Historia" });
  assert.equal(display.themeText, "Historia");
  assert.equal(display.themeMissing, false);
  assert.equal(getSessionDisplay({ tema: "  Historia  " }).themeText, "  Historia  ");
});

test("getSessionDisplay usa valores seguros para los minutos", () => {
  for (const minutos of ["45", null, undefined, NaN, Infinity, 0, -5]) {
    const display = getSessionDisplay({ minutos });
    assert.equal(
      display.minutesText,
      "Sin minutos válidos",
      `debería rechazar ${String(minutos)}`
    );
  }

  assert.equal(getSessionDisplay({ minutos: 45 }).minutesText, "45 min");
  assert.equal(getSessionDisplay({ minutos: 0.5 }).minutesText, "0.5 min");
});

test("getSessionDisplay valida la fecha de la sesión", () => {
  for (const fecha of [
    undefined,
    null,
    "2026-02-30",
    "2026-12-20T10:00",
    "20/12/2026",
    "2026-1-01",
    "2026-12-1",
    20261220,
  ]) {
    const display = getSessionDisplay({ fecha });
    assert.equal(display.hasValidDate, false, `debería rechazar ${String(fecha)}`);
    assert.equal(display.dateText, null);
  }

  const valid = getSessionDisplay({ fecha: "2024-02-29" });
  assert.equal(valid.hasValidDate, true);
  assert.equal(valid.dateText, "2024-02-29");
});

test("buildDeleteAriaLabel arma los cuatro formatos del nombre accesible", () => {
  const withTheme = getSessionDisplay({ fecha: "2026-12-20", tema: "Historia" });
  const invalidDate = getSessionDisplay({ fecha: "2026-02-30", tema: "Historia" });
  const withoutTheme = getSessionDisplay({ fecha: "2026-12-20", tema: "  " });
  const withoutBoth = getSessionDisplay({ fecha: "2026-12-20T10:00" });

  assert.equal(
    buildDeleteAriaLabel(withTheme, "20 dic 2026"),
    "Eliminar sesión de Historia del 20 dic 2026"
  );
  assert.equal(
    buildDeleteAriaLabel(invalidDate, null),
    "Eliminar sesión de Historia sin fecha válida"
  );
  assert.equal(
    buildDeleteAriaLabel(withoutTheme, "20 dic 2026"),
    "Eliminar sesión sin tema del 20 dic 2026"
  );
  assert.equal(
    buildDeleteAriaLabel(withoutBoth, null),
    "Eliminar sesión sin tema ni fecha válida"
  );
});

test("orderSessions ordena por fecha y desempata por creadaEn y storedIndex", () => {
  const sessions = [
    { fecha: "2026-12-18", tema: "A", minutos: 10, creadaEn: 100 },
    { fecha: "2026-12-20", tema: "B", minutos: 10, creadaEn: 50 },
    { fecha: "2026-12-20", tema: "C", minutos: 10, creadaEn: 200 },
    { fecha: "2026-12-20", tema: "D", minutos: 10, creadaEn: 200 },
    { fecha: "2026-12-19", tema: "E", minutos: 10, creadaEn: 999 },
  ];
  const snapshot = sessions.slice();

  const ordered = orderSessions(sessions);

  assert.deepEqual(ordered.map((entry) => entry.storedIndex), [2, 3, 1, 4, 0]);
  assert.deepEqual(Object.keys(ordered[0]), [
    "storedIndex",
    "session",
    "hasValidDate",
    "dateText",
    "themeText",
    "themeMissing",
    "minutesText",
  ]);
  assert.equal(ordered[0].session, sessions[2]);
  assert.equal(ordered[0].hasValidDate, true);
  assert.equal(ordered[0].dateText, "2026-12-20");
  assert.equal(ordered[0].themeText, "C");
  assert.equal(ordered[0].themeMissing, false);
  assert.equal(ordered[0].minutesText, "10 min");

  assert.deepEqual(sessions, snapshot);
});

test("orderSessions coloca las fechas inválidas al final y las ordena por registro", () => {
  const sessions = [
    { fecha: "2026-02-30", tema: "inv1", minutos: 10, creadaEn: 100 },
    { fecha: "2026-12-20", tema: "val1", minutos: 10, creadaEn: 50 },
    { fecha: "2026-12-20T10:00", tema: "inv2", minutos: 10, creadaEn: 300 },
    { fecha: "2026-12-19", tema: "val2", minutos: 10, creadaEn: 999 },
    { tema: "inv3", minutos: 10, creadaEn: 300 },
  ];

  const ordered = orderSessions(sessions);

  assert.deepEqual(ordered.map((entry) => entry.storedIndex), [1, 3, 2, 4, 0]);
  assert.deepEqual(
    ordered.map((entry) => entry.hasValidDate),
    [true, true, false, false, false]
  );
  assert.equal(ordered[2].dateText, null);
});

test("orderSessions desempata por storedIndex si creadaEn no es comparable o se repite", () => {
  const absent = [
    { fecha: "2026-12-20", tema: "primera", minutos: 10 },
    { fecha: "2026-12-20", tema: "segunda", minutos: 10, creadaEn: 100 },
  ];
  assert.deepEqual(
    orderSessions(absent).map((entry) => entry.storedIndex),
    [0, 1]
  );

  for (const creadaEn of [undefined, NaN, Infinity, "500", null]) {
    const sessions = [
      { fecha: "2026-12-20", tema: "primera", minutos: 10, creadaEn },
      { fecha: "2026-12-20", tema: "segunda", minutos: 10, creadaEn: 100 },
    ];
    const ordered = orderSessions(sessions);
    assert.deepEqual(
      ordered.map((entry) => entry.storedIndex),
      [0, 1],
      `debería conservar el orden guardado con creadaEn=${String(creadaEn)}`
    );
  }

  const repeated = [
    { fecha: "2026-12-20", tema: "A", minutos: 10, creadaEn: 50 },
    { fecha: "2026-12-20", tema: "B", minutos: 10, creadaEn: 80 },
    { fecha: "2026-12-20", tema: "C", minutos: 10, creadaEn: 50 },
  ];
  assert.deepEqual(
    orderSessions(repeated).map((entry) => entry.storedIndex),
    [1, 0, 2]
  );
});

test("orderSessions ignora elementos que no son sesiones y no lanza con entradas no válidas", () => {
  const sessions = [
    null,
    { fecha: "2026-12-20", tema: "A", minutos: 10, creadaEn: 1 },
    "texto",
    42,
    [],
    { fecha: "2026-12-19", tema: "B", minutos: 10, creadaEn: 2 },
    true,
    undefined,
  ];

  const ordered = orderSessions(sessions);

  assert.deepEqual(ordered.map((entry) => entry.storedIndex), [1, 5]);
  assert.equal(ordered[0].session, sessions[1]);
  assert.equal(ordered[1].session, sessions[5]);

  for (const input of [null, undefined, "texto", 42, {}]) {
    assert.deepEqual(orderSessions(input), []);
  }
});

test("orderSessions devuelve los valores seguros de cada sesión", () => {
  const ordered = orderSessions([{ fecha: "2026-02-30", minutos: null }]);

  assert.equal(ordered.length, 1);
  assert.equal(ordered[0].storedIndex, 0);
  assert.equal(ordered[0].hasValidDate, false);
  assert.equal(ordered[0].dateText, null);
  assert.equal(ordered[0].themeText, "Sin tema");
  assert.equal(ordered[0].themeMissing, true);
  assert.equal(ordered[0].minutesText, "Sin minutos válidos");
});

test("orderSessions conserva los duplicados exactos en su orden guardado", () => {
  const first = { fecha: "2026-12-20", tema: "Historia", minutos: 45, creadaEn: 100 };
  const second = { fecha: "2026-12-20", tema: "Historia", minutos: 45, creadaEn: 100 };

  const ordered = orderSessions([first, second]);

  assert.equal(ordered.length, 2);
  assert.deepEqual(ordered.map((entry) => entry.storedIndex), [0, 1]);
  assert.equal(ordered[0].session, first);
  assert.equal(ordered[1].session, second);
});

test("buildSessionViews recorta a 5 y muestra el botón solo con más de 5 sesiones", () => {
  function makeSessions(count) {
    return Array.from({ length: count }, (_, index) => ({
      fecha: "2026-12-20",
      tema: `Sesión ${index + 1}`,
      minutos: 10,
      creadaEn: index + 1,
    }));
  }

  for (const count of [0, 1, 5, 6, 500]) {
    const sessions = makeSessions(count);
    const views = buildSessionViews(sessions, "2026-12-20");

    assert.equal(views.today, "2026-12-20");
    assert.equal(views.total, count);
    assert.equal(views.main.length, Math.min(count, MAIN_LIST_LIMIT));
    assert.equal(views.canOpenHistory, count > 5);
    assert.deepEqual(
      views.main.map((entry) => entry.storedIndex),
      Array.from(
        { length: Math.min(count, MAIN_LIST_LIMIT) },
        (_, position) => count - 1 - position
      )
    );
  }
});

test("buildSessionViews no cuenta elementos ignorados para el umbral del botón", () => {
  const sessions = [
    null,
    { fecha: "2026-12-20", tema: "A", minutos: 10, creadaEn: 4 },
    "texto",
    42,
    { fecha: "2026-12-19", tema: "B", minutos: 10, creadaEn: 3 },
    true,
    [],
    { fecha: "2026-12-18", tema: "C", minutos: 10, creadaEn: 2 },
    undefined,
    null,
    { fecha: "2026-12-17", tema: "D", minutos: 10, creadaEn: 1 },
    null,
    "x",
    7,
  ];

  const views = buildSessionViews(sessions, "2026-12-20");

  assert.equal(views.total, 4);
  assert.equal(views.main.length, 4);
  assert.equal(views.canOpenHistory, false);
  assert.deepEqual(views.main.map((entry) => entry.storedIndex), [1, 4, 7, 10]);
});

test("buildSessionViews no muta la lista original y tolera entradas no válidas", () => {
  const sessions = [
    { fecha: "2026-12-19", tema: "A", minutos: 10, creadaEn: 1 },
    { fecha: "2026-12-20", tema: "B", minutos: 20, creadaEn: 2 },
  ];
  const snapshot = sessions.slice();

  const views = buildSessionViews(sessions, "2026-12-20");

  assert.deepEqual(views.main.map((entry) => entry.storedIndex), [1, 0]);
  assert.deepEqual(sessions, snapshot);

  for (const input of [null, undefined, "texto", 42, {}]) {
    const emptyViews = buildSessionViews(input, "2026-12-20");
    assert.equal(emptyViews.today, "2026-12-20");
    assert.equal(emptyViews.total, 0);
    assert.equal(emptyViews.canOpenHistory, false);
    assert.deepEqual(emptyViews.main, []);
    assert.deepEqual(emptyViews.history, { years: [], invalid: null });
  }
});

test("buildSessionViews agrupa por año y mes con encabezados exactos y doce meses", () => {
  const sessions = [
    { fecha: "2026-12-20", tema: "A", minutos: 10, creadaEn: 100 },
    { fecha: "2026-12-05", tema: "B", minutos: 20, creadaEn: 300 },
    { fecha: "2026-12-20", tema: "C", minutos: 30, creadaEn: 200 },
    { fecha: "2026-01-10", tema: "D", minutos: 40, creadaEn: 50 },
  ];

  const views = buildSessionViews(sessions, "2026-12-20");
  const years = views.history.years;

  assert.equal(years.length, 1);
  const year = years[0];
  assert.deepEqual(Object.keys(year), ["year", "headerText", "headingId", "months"]);
  assert.equal(year.year, 2026);
  assert.equal(year.headerText, "Año 2026");
  assert.equal(year.headingId, "anio-2026");
  assert.equal(year.months.length, 12);
  assert.deepEqual(year.months.map((month) => month.month), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(year.months.map((month) => month.name), MONTH_NAMES_ES);

  const january = year.months[0];
  assert.equal(january.key, "2026-01");
  assert.equal(january.count, 1);
  assert.equal(january.isEmpty, false);
  assert.equal(january.headerText, "Enero 2026 · 1 sesión");
  assert.equal(january.headingId, "mes-2026-01");
  assert.deepEqual(january.sessions.map((entry) => entry.storedIndex), [3]);

  const december = year.months[11];
  assert.equal(december.month, 12);
  assert.equal(december.key, "2026-12");
  assert.equal(december.name, "Diciembre");
  assert.equal(december.count, 3);
  assert.equal(december.isEmpty, false);
  assert.equal(december.headerText, "Diciembre 2026 · 3 sesiones");
  assert.equal(december.headingId, "mes-2026-12");
  assert.deepEqual(december.sessions.map((entry) => entry.storedIndex), [2, 0, 1]);

  assert.deepEqual(year.months[1], {
    month: 2,
    key: "2026-02",
    name: "Febrero",
    count: 0,
    headerText: "Febrero 2026",
    isEmpty: true,
    headingId: "mes-2026-02",
    sessions: [],
  });
});

test("buildSessionViews ordena años del más reciente al más antiguo y omite años sin sesiones", () => {
  const sessions = [
    { fecha: "2024-02-29", tema: "Bisiesto", minutos: 25, creadaEn: 1 },
    { fecha: "2026-12-20", tema: "Actual", minutos: 30, creadaEn: 2 },
    { fecha: "2026-01-01", tema: "Enero", minutos: 15, creadaEn: 3 },
    { fecha: "2025-02-30", tema: "Inválida", minutos: 10, creadaEn: 4 },
  ];

  const views = buildSessionViews(sessions, "2026-12-20");
  const years = views.history.years;

  assert.deepEqual(years.map((year) => year.year), [2026, 2024]);
  assert.deepEqual(years.map((year) => year.headerText), ["Año 2026", "Año 2024"]);
  assert.equal(years.some((year) => year.year === 2025), false);

  const leapFebruary = years[1].months[1];
  assert.equal(leapFebruary.key, "2024-02");
  assert.equal(leapFebruary.count, 1);
  assert.equal(leapFebruary.headerText, "Febrero 2024 · 1 sesión");
  assert.deepEqual(leapFebruary.sessions.map((entry) => entry.storedIndex), [0]);
  assert.equal(leapFebruary.sessions[0].dateText, "2024-02-29");

  assert.equal(years[0].months[0].count, 1);
  assert.equal(years[0].months[11].count, 1);
  assert.deepEqual(views.history.invalid.sessions.map((entry) => entry.storedIndex), [3]);
});

test("buildSessionViews separa diciembre y enero en años distintos", () => {
  const sessions = [
    { fecha: "2025-12-31", tema: "Fin de año", minutos: 10, creadaEn: 1 },
    { fecha: "2026-01-01", tema: "Año nuevo", minutos: 20, creadaEn: 2 },
  ];

  const views = buildSessionViews(sessions, "2026-01-01");

  assert.deepEqual(views.history.years.map((year) => year.year), [2026, 2025]);
  const y2026 = views.history.years[0];
  const y2025 = views.history.years[1];
  assert.equal(y2026.months[0].headerText, "Enero 2026 · 1 sesión");
  assert.deepEqual(y2026.months[0].sessions.map((entry) => entry.storedIndex), [1]);
  assert.equal(y2026.months[11].count, 0);
  assert.equal(y2025.months[11].headerText, "Diciembre 2025 · 1 sesión");
  assert.deepEqual(y2025.months[11].sessions.map((entry) => entry.storedIndex), [0]);
  assert.equal(y2025.months[0].count, 0);
});

test("buildSessionViews cuenta fechas futuras válidas en su mes y año", () => {
  const sameYear = buildSessionViews(
    [{ fecha: "2026-12-25", tema: "Futura", minutos: 10, creadaEn: 1 }],
    "2026-12-20"
  );

  assert.deepEqual(sameYear.history.years.map((year) => year.year), [2026]);
  const december = sameYear.history.years[0].months[11];
  assert.equal(december.count, 1);
  assert.equal(december.headerText, "Diciembre 2026 · 1 sesión");
  assert.deepEqual(december.sessions.map((entry) => entry.storedIndex), [0]);
  assert.deepEqual(sameYear.main.map((entry) => entry.storedIndex), [0]);

  const nextYear = buildSessionViews(
    [{ fecha: "2027-01-15", tema: "Futura", minutos: 10, creadaEn: 1 }],
    "2026-12-20"
  );

  assert.deepEqual(nextYear.history.years.map((year) => year.year), [2027]);
  assert.equal(nextYear.history.years[0].months[0].headerText, "Enero 2027 · 1 sesión");
  assert.equal(nextYear.history.years[0].months[0].count, 1);
  assert.equal(nextYear.history.invalid, null);
});

test("buildSessionViews agrupa las sesiones sin fecha válida en el grupo final", () => {
  const sessions = [
    { fecha: "2026-12-20", tema: "Válida", minutos: 10, creadaEn: 10 },
    { fecha: "2026-02-30", tema: "Inv1", minutos: 10, creadaEn: 50 },
    { fecha: "2026-12-20T10:00", tema: "Inv2", minutos: 10, creadaEn: 200 },
    { tema: "Inv3", minutos: 10, creadaEn: 200 },
  ];

  const views = buildSessionViews(sessions, "2026-12-20");
  const invalid = views.history.invalid;

  assert.notEqual(invalid, null);
  assert.deepEqual(Object.keys(invalid), ["headerText", "headingId", "sessions"]);
  assert.equal(invalid.headerText, "Sesiones sin fecha válida");
  assert.equal(invalid.headingId, "grupo-sin-fecha");
  assert.deepEqual(invalid.sessions.map((entry) => entry.storedIndex), [2, 3, 1]);

  const december = views.history.years[0].months[11];
  assert.equal(december.count, 1);
  assert.deepEqual(december.sessions.map((entry) => entry.storedIndex), [0]);
  assert.deepEqual(views.history.years.map((year) => year.year), [2026]);

  const onlyInvalid = buildSessionViews(
    [
      { fecha: "2026-02-30", tema: "A", minutos: 10, creadaEn: 1 },
      { fecha: "sin-fecha", tema: "B", minutos: 10, creadaEn: 2 },
    ],
    "2026-12-20"
  );
  assert.deepEqual(onlyInvalid.history.years, []);
  assert.deepEqual(onlyInvalid.history.invalid.sessions.map((entry) => entry.storedIndex), [1, 0]);
  assert.equal(onlyInvalid.total, 2);

  const noInvalid = buildSessionViews(
    [{ fecha: "2026-12-20", tema: "Válida", minutos: 10, creadaEn: 10 }],
    "2026-12-20"
  );
  assert.equal(noInvalid.history.invalid, null);
});

test("buildSessionViews trata datos corruptos y listas solo con elementos ignorados como vistas vacías", () => {
  for (const input of [null, undefined, "texto", 42, true, {}]) {
    const views = buildSessionViews(input, "2026-12-20");
    assert.equal(views.today, "2026-12-20");
    assert.equal(views.total, 0);
    assert.equal(views.canOpenHistory, false);
    assert.deepEqual(views.main, []);
    assert.deepEqual(views.history, { years: [], invalid: null });
  }

  const ignoredOnly = [null, undefined, "texto", 42, true, false, [], ["sesión"]];
  const views = buildSessionViews(ignoredOnly, "2026-12-20");
  assert.equal(views.total, 0);
  assert.equal(views.canOpenHistory, false);
  assert.deepEqual(views.main, []);
  assert.deepEqual(views.history, { years: [], invalid: null });
});

test("buildSessionViews manda todas las variantes de fecha inválida al grupo final sin crear años", () => {
  const invalidDates = [
    undefined,
    null,
    "",
    "2026-02-29",
    "2026-02-30",
    "2026-13-01",
    "2026-00-10",
    "2026-12-32",
    "2026-12-20T10:00",
    "20/12/2026",
    "2026-1-01",
    "2026-12-1",
    20261220,
  ];
  const sessions = invalidDates.map((fecha, index) => ({
    fecha,
    tema: `Inválida ${index}`,
    minutos: 10,
    creadaEn: index,
  }));

  const views = buildSessionViews(sessions, "2026-12-20");

  assert.equal(views.total, invalidDates.length);
  assert.equal(views.canOpenHistory, true);
  assert.deepEqual(views.history.years, []);
  assert.deepEqual(views.history.invalid.headerText, "Sesiones sin fecha válida");
  assert.equal(views.history.invalid.headingId, "grupo-sin-fecha");
  assert.equal(views.history.invalid.sessions.length, invalidDates.length);
  assert.deepEqual(
    views.history.invalid.sessions.map((entry) => entry.storedIndex),
    invalidDates.map((_, index) => invalidDates.length - 1 - index)
  );
  assert.ok(
    views.history.invalid.sessions.every(
      (entry) => entry.hasValidDate === false && entry.dateText === null
    )
  );
  assert.equal(views.main.length, MAIN_LIST_LIMIT);
  assert.deepEqual(views.main.map((entry) => entry.storedIndex), [12, 11, 10, 9, 8]);

  const emptyRecord = buildSessionViews([{}], "2026-12-20");
  assert.equal(emptyRecord.total, 1);
  assert.deepEqual(emptyRecord.history.years, []);
  assert.equal(emptyRecord.history.invalid.sessions.length, 1);
  assert.equal(emptyRecord.history.invalid.sessions[0].themeText, "Sin tema");
  assert.equal(emptyRecord.history.invalid.sessions[0].minutesText, "Sin minutos válidos");
});

test("buildSessionViews conserva sesiones con tema o minutos inválidos usando valores seguros", () => {
  const sessions = [
    { fecha: "2026-12-20", tema: "Matemáticas", minutos: 45, creadaEn: 1 },
    { fecha: "2026-12-20", tema: "", minutos: "45", creadaEn: 2 },
    { fecha: "2026-12-20", tema: "   ", minutos: null, creadaEn: 3 },
    { fecha: "2026-12-20", tema: 123, minutos: undefined, creadaEn: 4 },
    { fecha: "2026-12-20", minutos: NaN, creadaEn: 5 },
    { fecha: "2026-12-20", tema: "Álgebra", minutos: Infinity, creadaEn: 6 },
    { fecha: "2026-12-20", tema: "Química", minutos: 0, creadaEn: 7 },
    { fecha: "2026-12-20", tema: "Física", minutos: -5, creadaEn: 8 },
  ];

  const views = buildSessionViews(sessions, "2026-12-20");

  assert.equal(views.total, 8);
  assert.equal(views.main.length, MAIN_LIST_LIMIT);
  assert.deepEqual(views.main.map((entry) => entry.storedIndex), [7, 6, 5, 4, 3]);

  const december = views.history.years[0].months[11];
  assert.equal(december.count, 8);
  assert.equal(december.sessions.length, 8);
  const entries = new Map(december.sessions.map((entry) => [entry.storedIndex, entry]));

  assert.equal(entries.get(0).themeText, "Matemáticas");
  assert.equal(entries.get(0).themeMissing, false);
  assert.equal(entries.get(0).minutesText, "45 min");

  for (const index of [1, 2, 3, 4]) {
    assert.equal(entries.get(index).themeText, "Sin tema");
    assert.equal(entries.get(index).themeMissing, true);
  }
  for (const index of [1, 2, 3, 4, 5, 6, 7]) {
    assert.equal(entries.get(index).minutesText, "Sin minutos válidos");
  }

  assert.equal(
    buildDeleteAriaLabel(entries.get(2), "20 dic 2026"),
    "Eliminar sesión sin tema del 20 dic 2026"
  );
  assert.equal(
    buildDeleteAriaLabel(entries.get(0), "20 dic 2026"),
    "Eliminar sesión de Matemáticas del 20 dic 2026"
  );
});

test("buildSessionViews conserva duplicados exactos con storedIndex distintos", () => {
  const first = { fecha: "2026-12-20", tema: "Historia", minutos: 45, creadaEn: 100 };
  const second = { fecha: "2026-12-20", tema: "Historia", minutos: 45, creadaEn: 100 };

  const views = buildSessionViews([first, second], "2026-12-20");

  assert.equal(views.total, 2);
  assert.deepEqual(views.main.map((entry) => entry.storedIndex), [0, 1]);
  assert.equal(views.main[0].session, first);
  assert.equal(views.main[1].session, second);

  const december = views.history.years[0].months[11];
  assert.equal(december.count, 2);
  assert.deepEqual(december.sessions.map((entry) => entry.storedIndex), [0, 1]);
  assert.equal(new Set(december.sessions.map((entry) => entry.storedIndex)).size, 2);
});

test("buildSessionViews ignora elementos mezclados sin alterar total, umbral ni los datos originales", () => {
  const sessions = [
    null,
    { fecha: "2026-12-20", tema: "A", minutos: 10, creadaEn: 6 },
    "texto",
    { fecha: "2026-12-19", tema: "B", minutos: 10, creadaEn: 5 },
    undefined,
    { fecha: "2026-12-18", tema: "C", minutos: 10, creadaEn: 4 },
    42,
    { fecha: "2026-12-17", tema: "D", minutos: 10, creadaEn: 3 },
    true,
    { fecha: "2026-12-16", tema: "E", minutos: 10, creadaEn: 2 },
    [],
    { fecha: "2026-12-15", tema: "F", minutos: 10, creadaEn: 1 },
    null,
  ];
  const snapshot = sessions.map((session) =>
    session && typeof session === "object" && !Array.isArray(session)
      ? { ...session }
      : session
  );

  const views = buildSessionViews(sessions, "2026-12-20");

  assert.equal(views.total, 6);
  assert.equal(views.canOpenHistory, true);
  assert.equal(views.main.length, MAIN_LIST_LIMIT);
  assert.deepEqual(views.main.map((entry) => entry.storedIndex), [1, 3, 5, 7, 9]);
  assert.equal(views.history.invalid, null);

  const december = views.history.years[0].months[11];
  assert.equal(december.count, 6);
  assert.deepEqual(
    december.sessions.map((entry) => entry.storedIndex),
    [1, 3, 5, 7, 9, 11]
  );

  assert.deepEqual(sessions, snapshot);
  assert.equal(sessions[0], null);
  assert.equal(sessions[2], "texto");
  assert.equal(sessions[4], undefined);
  assert.equal(sessions[10].length, 0);
});

test("buildSessionViews agrupa 500 sesiones repartidas en tres años", () => {
  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  const expectedByMonth = new Map();
  const sessions = Array.from({ length: 500 }, (_, index) => {
    const year = 2024 + (index % 3);
    const month = (Math.floor(index / 3) % 12) + 1;
    const day = (Math.floor(index / 36) % 28) + 1;
    const key = `${year}-${pad2(month)}`;
    expectedByMonth.set(key, (expectedByMonth.get(key) || 0) + 1);

    return {
      fecha: `${key}-${pad2(day)}`,
      tema: `Sesión ${index + 1}`,
      minutos: (index % 60) + 1,
      creadaEn: index + 1,
    };
  });

  const views = buildSessionViews(sessions, "2026-12-20");

  assert.equal(views.total, 500);
  assert.equal(views.canOpenHistory, true);
  assert.equal(views.main.length, MAIN_LIST_LIMIT);
  assert.equal(new Set(views.main.map((entry) => entry.storedIndex)).size, MAIN_LIST_LIMIT);
  assert.deepEqual(views.history.years.map((year) => year.year), [2026, 2025, 2024]);
  assert.equal(views.history.invalid, null);

  let groupedTotal = 0;
  for (const year of views.history.years) {
    assert.equal(year.months.length, 12);
    for (const month of year.months) {
      const expected = expectedByMonth.get(month.key) || 0;
      assert.equal(month.count, expected);
      assert.equal(month.sessions.length, expected);
      assert.equal(month.isEmpty, expected === 0);
      assert.ok(expected > 0, `el mes ${month.key} debería tener sesiones`);
      assert.ok(
        month.sessions.every((entry) => entry.dateText.slice(0, 7) === month.key)
      );
      groupedTotal += month.count;
    }
  }
  assert.equal(groupedTotal, 500);
});


