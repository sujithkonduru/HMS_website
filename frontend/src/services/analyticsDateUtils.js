export function formatNumber(value) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(Number(value) || 0);
}

export function parseDate(value) {
  if (!(value instanceof Date) && !/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    throw new RangeError("Dates must use YYYY-MM-DD format.");
  }
  const date = value instanceof Date
    ? new Date(value.getFullYear(), value.getMonth(), value.getDate())
    : new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) throw new RangeError("The selected date is invalid.");
  return date;
}

export function dateKey(value) {
  const date = parseDate(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function subtractDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() - amount);
  return result;
}

export function resolveDateRange(range = "30d", asOfDate, customStart, customEnd) {
  const end = parseDate(asOfDate);
  let start;
  switch (range) {
    case "today":
      start = end;
      break;
    case "yesterday":
      start = subtractDays(end, 1);
      end.setDate(end.getDate() - 1);
      break;
    case "7d":
      start = subtractDays(end, 6);
      break;
    case "30d":
      start = subtractDays(end, 29);
      break;
    case "3m":
    case "6m": {
      start = new Date(end.getFullYear(), end.getMonth(), 1);
      start.setMonth(start.getMonth() - (range === "3m" ? 2 : 5));
      break;
    }
    case "year":
      start = new Date(end.getFullYear(), 0, 1);
      break;
    case "custom":
      if (!customStart || !customEnd) throw new RangeError("Choose both dates for a custom range.");
      start = parseDate(customStart);
      end.setTime(parseDate(customEnd).getTime());
      break;
    default:
      throw new RangeError("Choose a supported analytics date range.");
  }
  if (start > end) throw new RangeError("The start date must be on or before the end date.");
  return { start: dateKey(start), end: dateKey(end) };
}

export function chooseGranularity(range, requested) {
  if (["day", "week", "month", "year"].includes(requested)) return requested;
  if (range === "3m" || range === "6m") return "week";
  if (range === "year") return "month";
  return "day";
}

function groupDateKey(value, granularity) {
  const date = parseDate(value);
  if (granularity === "year") return String(date.getFullYear());
  if (granularity === "month") return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  if (granularity === "week") {
    const monday = new Date(date);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return dateKey(monday);
  }
  return dateKey(date);
}

function groupLabel(key, granularity) {
  if (granularity === "year") return key;
  if (granularity === "month") return new Intl.DateTimeFormat("en", { month: "short" }).format(parseDate(`${key}-01`));
  const date = parseDate(key);
  return new Intl.DateTimeFormat("en", granularity === "day"
    ? { month: "short", day: "numeric" }
    : { month: "short", day: "numeric" }).format(date);
}

export function aggregateRecords(records, granularity, valueFields, filters = {}) {
  const buckets = new Map();
  records.forEach((record) => {
    const key = groupDateKey(record.date, granularity);
    const bucket = buckets.get(key) ?? { key, label: groupLabel(key, granularity) };
    valueFields.forEach((field) => {
      bucket[field] = (bucket[field] ?? 0) + Number(record[field] ?? 0);
    });
    buckets.set(key, bucket);
  });
  return [...buckets.values()].sort((a, b) => a.key.localeCompare(b.key)).filter((bucket) => (
    (!filters.start || bucket.key >= filters.start.slice(0, granularity === "year" ? 4 : granularity === "month" ? 7 : 10))
    && (!filters.end || bucket.key <= filters.end.slice(0, granularity === "year" ? 4 : granularity === "month" ? 7 : 10))
  ));
}

export function sumField(records, field) {
  return records.reduce((total, record) => total + Number(record[field] ?? 0), 0);
}
