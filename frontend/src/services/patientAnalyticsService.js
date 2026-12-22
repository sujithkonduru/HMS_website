import data from "../data/analytics/patientVisits.json";
import { loadAnalyticsResource } from "./analyticsDataSource";
import {
  aggregateRecords,
  chooseGranularity,
  dateKey,
  parseDate,
  resolveDateRange,
  sumField,
} from "./analyticsDateUtils";

export const loadPatientVisitData = () => loadAnalyticsResource("patient-visits", data);

function selectedMetrics(record, departmentId) {
  if (!departmentId) {
    return {
      visits: record.totalVisits,
      newPatients: record.newPatients,
      returningPatients: record.returningPatients,
      opVisits: record.opVisits,
      ipAdmissions: record.ipAdmissions,
    };
  }
  return record.departments?.[departmentId] ?? {
    visits: 0,
    newPatients: 0,
    returningPatients: 0,
    opVisits: 0,
    ipAdmissions: 0,
  };
}

export function buildPatientVisitAnalytics(source, filters = {}) {
  const records = source.dailyRecords ?? [];
  const asOfDate = source.asOfDate;
  const dateRange = resolveDateRange(filters.range, asOfDate, filters.start, filters.end);
  const departmentId = filters.departmentId || null;
  const rows = records
    .filter((record) => record.date >= dateRange.start && record.date <= dateRange.end)
    .map((record) => ({ date: record.date, ...selectedMetrics(record, departmentId) }));
  const year = asOfDate.slice(0, 4);
  const currentYear = records.filter((record) => record.date.startsWith(year));
  const currentYearVisits = currentYear.reduce((total, record) => total + selectedMetrics(record, departmentId).visits, 0);
  const today = records.find((record) => record.date === asOfDate);
  const todayMetrics = today ? selectedMetrics(today, departmentId) : {};
  const previousComparableDate = parseDate(asOfDate);
  previousComparableDate.setDate(previousComparableDate.getDate() - 7);
  const previousComparableDay = records.find((record) => record.date === dateKey(previousComparableDate));
  const granularity = chooseGranularity(filters.range, filters.granularity);
  const trendFields = ["visits", "newPatients", "returningPatients", "opVisits", "ipAdmissions"];

  return {
    dateRange,
    granularity,
    records: rows,
    trend: aggregateRecords(rows, granularity, trendFields),
    trends: {
      day: aggregateRecords(rows, "day", trendFields),
      week: aggregateRecords(rows, "week", trendFields),
      month: aggregateRecords(rows, "month", trendFields),
      year: aggregateRecords(rows, "year", trendFields),
    },
    summary: {
      visits: sumField(rows, "visits"),
      newPatients: sumField(rows, "newPatients"),
      returningPatients: sumField(rows, "returningPatients"),
      opVisits: sumField(rows, "opVisits"),
      ipAdmissions: sumField(rows, "ipAdmissions"),
      currentYearVisits,
      todayVisits: Number(todayMetrics.visits ?? 0),
      previousComparableDayVisits: previousComparableDay
        ? selectedMetrics(previousComparableDay, departmentId).visits
        : null,
      registeredPatients: source.registeredPatients,
      previousPeriodRegisteredPatients: source.previousPeriodRegisteredPatients,
      previousPeriodVisits: source.previousPeriodVisits,
    },
  };
}
