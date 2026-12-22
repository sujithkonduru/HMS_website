import data from "../data/analytics/departmentAnalytics.json";
import { HOSPITAL_CLIENT_ID } from "./hospitalClient";
import { loadAnalyticsResource } from "./analyticsDataSource";

export const loadDepartmentAnalytics = () => loadAnalyticsResource("departments", data);

export function buildDepartmentAnalytics(source, departmentId) {
  const rows = source.departments ?? [];
  const departments = departmentId ? rows.filter((department) => department.id === departmentId) : rows;
  return departments.map((department) => ({
    ...department,
    clientId: source.clientId ?? HOSPITAL_CLIENT_ID,
    changePercent: department.previousPeriodVisits
      ? ((department.visits - department.previousPeriodVisits) / department.previousPeriodVisits) * 100
      : null,
  }));
}
