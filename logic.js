// Pure logic for the study heat map.
// Dates are always local "YYYY-MM-DD" strings; no UTC conversion is used.
(function (root) {
  "use strict";

  const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
  const GOAL_TEXT_PATTERN = /^\d+$/;
  const WEEKS = 52;
  const DAYS_PER_WEEK = 7;

  const DEFAULT_GOAL_MINUTES = 60;
  const GOAL_MIN = 1;
  const GOAL_MAX = 1440;

  const LEVEL_LABELS = [
    "Nivel 0 (sin estudio)",
    "Nivel 1 (muy bajo)",
    "Nivel 2 (bajo)",
    "Nivel 3 (medio)",
    "Nivel 4 (medio-alto)",
    "Nivel 5 (objetivo cumplido)",
    "Nivel 6 (superado 150 % o más)",
  ];

  const MONTH_LABELS_ES = [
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
  ];

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  // Build a local Date at noon to avoid daylight-saving-time edge cases.
  function localDateFromParts(year, month, day) {
    const date = new Date(0);
    date.setHours(12, 0, 0, 0);
    date.setFullYear(year, month - 1, day);
    return date;
  }

  function parseDateText(dateText) {
    const match = DATE_PATTERN.exec(dateText);
    if (!match) return null;

    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }

  function toLocalDateText(date) {
    const year = date.getFullYear();
    const month = pad2(date.getMonth() + 1);
    const day = pad2(date.getDate());
    return `${year}-${month}-${day}`;
  }

  function isValidDateText(value) {
    if (typeof value !== "string") return false;

    const parts = parseDateText(value);
    if (!parts) return false;

    const { year, month, day } = parts;
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;

    const date = localDateFromParts(year, month, day);
    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  }

  function addDays(dateText, amount) {
    const parts = parseDateText(dateText);
    const date = localDateFromParts(parts.year, parts.month, parts.day);
    date.setDate(date.getDate() + amount);
    return toLocalDateText(date);
  }

  function weekdayIndex(dateText) {
    const parts = parseDateText(dateText);
    const date = localDateFromParts(parts.year, parts.month, parts.day);
    // getDay(): Sunday = 0. The map starts on Monday = 0.
    return (date.getDay() + 6) % 7;
  }

  function startOfWeek(dateText) {
    return addDays(dateText, -weekdayIndex(dateText));
  }

  function parseGoal(rawValue) {
    if (typeof rawValue === "number") {
      if (
        Number.isInteger(rawValue) &&
        rawValue >= GOAL_MIN &&
        rawValue <= GOAL_MAX
      ) {
        return { valid: true, value: rawValue };
      }
      return { valid: false, value: null };
    }

    if (typeof rawValue === "string") {
      const trimmed = rawValue.trim();
      if (!GOAL_TEXT_PATTERN.test(trimmed)) {
        return { valid: false, value: null };
      }

      const value = Number(trimmed);
      if (
        Number.isInteger(value) &&
        value >= GOAL_MIN &&
        value <= GOAL_MAX
      ) {
        return { valid: true, value };
      }
    }

    return { valid: false, value: null };
  }

  function resolveGoal(rawValue) {
    if (rawValue === null || rawValue === undefined) {
      return { goal: DEFAULT_GOAL_MINUTES, status: "missing" };
    }

    const parsed = parseGoal(rawValue);
    if (parsed.valid) {
      return { goal: parsed.value, status: "ok" };
    }

    return { goal: DEFAULT_GOAL_MINUTES, status: "invalid" };
  }

  function isValidMinutes(value) {
    return (
      typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0
    );
  }

  function summarizeDays(sessions, today) {
    const daily = new Map();
    if (!Array.isArray(sessions)) return daily;

    for (const session of sessions) {
      if (!session || typeof session !== "object") continue;

      const date = session.fecha;
      if (!isValidDateText(date) || date > today) continue;

      let record = daily.get(date);
      if (!record) {
        record = { hasRecords: true, totalMinutes: 0 };
        daily.set(date, record);
      }

      if (isValidMinutes(session.minutos)) {
        record.totalMinutes += session.minutos;
      }
    }

    return daily;
  }

  function percentageOf(totalMinutes, goal) {
    return (totalMinutes * 100) / goal;
  }

  function levelForPercentage(percentage) {
    if (!Number.isFinite(percentage) || percentage <= 0) return 0;
    if (percentage < 25) return 1;
    if (percentage < 50) return 2;
    if (percentage < 75) return 3;
    if (percentage < 100) return 4;
    if (percentage < 150) return 5;
    return 6;
  }

  function formatPercent(totalMinutes, goal) {
    if (totalMinutes <= 0) return "0 %";

    const rounded = Math.round(percentageOf(totalMinutes, goal));
    return rounded === 0 ? "<1 %" : `${rounded} %`;
  }

  function buildMonthLabels(firstMonday) {
    const labels = [];
    const seenMonths = new Set();

    function addMonth(dateText, column) {
      const month = dateText.slice(0, 7);
      if (seenMonths.has(month)) return;

      const monthNumber = Number(dateText.slice(5, 7));
      labels.push({
        month,
        label: MONTH_LABELS_ES[monthNumber - 1],
        column,
      });
      seenMonths.add(month);
    }

    // The first month can start before the period; label it in column 0.
    addMonth(firstMonday, 0);

    for (let column = 0; column < WEEKS; column += 1) {
      for (let row = 0; row < DAYS_PER_WEEK; row += 1) {
        const date = addDays(firstMonday, column * DAYS_PER_WEEK + row);
        if (Number(date.slice(8, 10)) === 1) {
          addMonth(date, column);
        }
      }
    }

    return labels;
  }

  function buildHeatMap(sessions, goal, today) {
    const safeGoal = resolveGoal(goal).goal;
    const currentWeekStart = startOfWeek(today);
    const firstMonday = addDays(
      currentWeekStart,
      -(WEEKS - 1) * DAYS_PER_WEEK
    );
    const daily = summarizeDays(sessions, today);
    const columns = [];
    const days = [];
    let hasAnyValidSession = false;

    for (let column = 0; column < WEEKS; column += 1) {
      const weekStart = addDays(firstMonday, column * DAYS_PER_WEEK);
      const weekDays = [];

      for (let row = 0; row < DAYS_PER_WEEK; row += 1) {
        const date = addDays(weekStart, row);
        const isFuture = date > today;
        let cell;

        if (isFuture) {
          cell = {
            date,
            column,
            row,
            isToday: false,
            isFuture: true,
            status: "future",
            hasRecords: false,
            totalMinutes: 0,
            level: 0,
            percentageExact: 0,
            percentageRounded: 0,
            percentText: formatPercent(0, safeGoal),
          };
        } else {
          const record = daily.get(date) || {
            hasRecords: false,
            totalMinutes: 0,
          };
          const totalMinutes = record.totalMinutes;
          const status =
            totalMinutes > 0
              ? "available"
              : record.hasRecords
                ? "no-valid-minutes"
                : "no-session";
          const percentageExact =
            totalMinutes > 0 ? percentageOf(totalMinutes, safeGoal) : 0;
          const level =
            totalMinutes > 0 ? levelForPercentage(percentageExact) : 0;

          if (totalMinutes > 0) hasAnyValidSession = true;

          cell = {
            date,
            column,
            row,
            isToday: date === today,
            isFuture: false,
            status,
            hasRecords: record.hasRecords,
            totalMinutes,
            level,
            percentageExact,
            percentageRounded: Math.round(percentageExact),
            percentText: formatPercent(totalMinutes, safeGoal),
          };
        }

        weekDays.push(cell);
        days.push(cell);
      }

      columns.push({ weekStart, days: weekDays });
    }

    return {
      today,
      goal: safeGoal,
      firstMonday,
      currentWeekStart,
      columns,
      days,
      monthLabels: buildMonthLabels(firstMonday),
      hasAnyValidSession,
    };
  }

  const api = {
    DEFAULT_GOAL_MINUTES,
    GOAL_MIN,
    GOAL_MAX,
    LEVEL_LABELS,
    MONTH_LABELS_ES,
    toLocalDateText,
    isValidDateText,
    addDays,
    startOfWeek,
    weekdayIndex,
    parseGoal,
    resolveGoal,
    isValidMinutes,
    summarizeDays,
    percentageOf,
    levelForPercentage,
    formatPercent,
    buildMonthLabels,
    buildHeatMap,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.StudyLogic = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
