import data from "../data/analytics/revenueAnalytics.json";
import { loadAnalyticsResource } from "./analyticsDataSource";
import { aggregateRecords, resolveDateRange } from "./analyticsDateUtils";

export const loadRevenueData = () => loadAnalyticsResource("revenue", data);

function sum(records) {
  return records.reduce((total, record) => total + Number(record.amount ?? 0), 0);
}

function sumGroups(records, keyField, labelField, valueField = "amount") {
  const groups = new Map();
  records.forEach((record) => {
    const key = record[keyField];
    const group = groups.get(key) ?? { key, name: record[labelField], value: 0 };
    group.value += Number(record[valueField] ?? 0);
    groups.set(key, group);
  });
  return [...groups.values()].sort((a, b) => b.value - a.value);
}

export function buildRevenueAnalytics(source, filters = {}) {
  const allRecords = source.billingRecords ?? [];
  const paidRecords = allRecords.filter((record) => record.status === "paid");
  const unpaidRecords = allRecords.filter((record) => record.status === "unpaid");
  const dateRange = resolveDateRange(filters.range, source.asOfDate, filters.start, filters.end);
  const departmentId = filters.departmentId || null;
  const records = allRecords.filter((record) => (
    (!departmentId || record.departmentId === departmentId)
    && record.date >= dateRange.start && record.date <= dateRange.end
  ));
  const paidInRange = records.filter((record) => record.status === "paid");
  const allSelectedPaid = paidRecords.filter((record) => !departmentId || record.departmentId === departmentId);
  const allSelectedUnpaid = unpaidRecords.filter((record) => !departmentId || record.departmentId === departmentId);
  const todayRecords = allSelectedPaid.filter((record) => record.date === source.asOfDate);
  const monthKey = source.asOfDate.slice(0, 7);
  const monthRecords = allSelectedPaid.filter((record) => record.date.startsWith(monthKey));
  const monthlyRows = allSelectedPaid.map((record) => ({ date: record.date, amount: record.amount }));

  return {
    currency: source.currency ?? "INR",
    dateRange,
    totalRevenue: sum(allSelectedPaid),
    todayRevenue: sum(todayRecords),
    monthlyRevenue: sum(monthRecords),
    pendingPayments: sum(allSelectedUnpaid),
    paidInvoices: allSelectedPaid.length,
    unpaidInvoices: allSelectedUnpaid.length,
    rangeRevenue: sum(paidInRange),
    monthlyTrend: aggregateRecords(monthlyRows.filter((record) => record.date >= dateRange.start && record.date <= dateRange.end), "month", ["amount"], dateRange),
    departmentRevenue: sumGroups(paidInRange, "departmentId", "department"),
    paymentMethods: sumGroups(paidInRange, "paymentMethod", "paymentMethod"),
  };
}
