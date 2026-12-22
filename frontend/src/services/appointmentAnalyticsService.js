import data from "../data/analytics/appointmentAnalytics.json";
import { loadAnalyticsResource } from "./analyticsDataSource";
import { aggregateRecords, resolveDateRange } from "./analyticsDateUtils";

export const loadAppointmentData = () => loadAnalyticsResource("appointments", data);

export function buildAppointmentAnalytics(source, filters = {}, departments = []) {
  const appointments = source.appointments ?? [];
  const dateRange = resolveDateRange(filters.range, source.asOfDate, filters.start, filters.end);
  const inDepartment = appointments.filter((appointment) => !filters.departmentId || appointment.departmentId === filters.departmentId);
  const inRange = inDepartment.filter((appointment) => (
    appointment.date >= dateRange.start && appointment.date <= dateRange.end
  ));
  const countByStatus = (rows) => rows.reduce((counts, appointment) => {
    counts[appointment.status] = (counts[appointment.status] ?? 0) + 1;
    return counts;
  }, {});
  const allStatusCounts = countByStatus(inDepartment);
  const rangeStatusCounts = countByStatus(inRange);
  const dailyCounts = inRange.reduce((buckets, appointment) => {
    const bucket = buckets[appointment.date] ?? { date: appointment.date, appointments: 0 };
    bucket.appointments += 1;
    buckets[appointment.date] = bucket;
    return buckets;
  }, {});
  const departmentAppointments = departments.map((department) => ({
    name: department.name,
    id: department.id,
    appointments: department.appointments,
  }));

  return {
    dateRange,
    statusCounts: allStatusCounts,
    rangeStatusCounts,
    total: inDepartment.length,
    completed: allStatusCounts.completed ?? 0,
    pending: allStatusCounts.pending ?? 0,
    upcoming: inDepartment.filter((appointment) => appointment.status === "pending" && appointment.date > source.asOfDate).length,
    cancelled: allStatusCounts.cancelled ?? 0,
    missed: allStatusCounts.missed ?? 0,
    trend: aggregateRecords(Object.values(dailyCounts), "day", ["appointments"]),
    departmentAppointments,
  };
}
