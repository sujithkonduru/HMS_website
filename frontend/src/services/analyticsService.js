import overviewSample from "../data/analytics/hospitalOverview.json";
import bedSample from "../data/analytics/bedOccupancy.json";
import laboratorySample from "../data/analytics/laboratoryAnalytics.json";
import pharmacySample from "../data/analytics/pharmacyAnalytics.json";
import { buildDepartmentAnalytics, loadDepartmentAnalytics } from "./departmentAnalyticsService";
import { buildPatientVisitAnalytics, loadPatientVisitData } from "./patientAnalyticsService";
import { buildDoctorAnalytics, loadDoctorAnalytics } from "./doctorAnalyticsService";
import { buildAppointmentAnalytics, loadAppointmentData } from "./appointmentAnalyticsService";
import { buildRevenueAnalytics, loadRevenueData } from "./revenueAnalyticsService";
import { dateKey, parseDate } from "./analyticsDateUtils";
import { loadAnalyticsResource } from "./analyticsDataSource";

export { loadAnalyticsResource } from "./analyticsDataSource";

function percentChange(value, previousValue) {
  if (!Number.isFinite(previousValue) || previousValue === 0) return null;
  return ((value - previousValue) / previousValue) * 100;
}

function metric(label, value, previousValue, unit = "number") {
  return {
    label,
    value,
    unit,
    previousValue: Number.isFinite(previousValue) ? previousValue : null,
    changePercent: percentChange(value, previousValue),
  };
}

function dateMinusDays(value, days) {
  const date = parseDate(value);
  date.setDate(date.getDate() - days);
  return dateKey(date);
}

export async function getAnalyticsDashboard(filters = {}) {
  const [
    overview,
    departmentSource,
    patientSource,
    doctorSource,
    appointmentSource,
    revenueSource,
    beds,
    laboratory,
    pharmacy,
  ] = await Promise.all([
    loadAnalyticsResource("hospital-overview", overviewSample),
    loadDepartmentAnalytics(),
    loadPatientVisitData(),
    loadDoctorAnalytics(),
    loadAppointmentData(),
    loadRevenueData(),
    loadAnalyticsResource("bed-occupancy", bedSample),
    loadAnalyticsResource("laboratory", laboratorySample),
    loadAnalyticsResource("pharmacy", pharmacySample),
  ]);

  const departments = buildDepartmentAnalytics(departmentSource);
  const departmentId = filters.departmentId || null;
  const selectedDepartments = departmentId
    ? departments.filter((department) => department.id === departmentId)
    : departments;
  const patients = buildPatientVisitAnalytics(patientSource, filters);
  const doctors = buildDoctorAnalytics(doctorSource, departmentId);
  const appointments = buildAppointmentAnalytics(appointmentSource, filters, departments);
  const revenue = buildRevenueAnalytics(revenueSource, filters);
  const previous = overview.previousPeriod ?? {};
  const matchingPreviousDay = patientSource.dailyRecords.find(
    (record) => record.date === dateMinusDays(patientSource.asOfDate, 7),
  );
  const previousTodayVisits = departmentId
    ? Number(matchingPreviousDay?.departments?.[departmentId]?.visits ?? 0)
    : Number(matchingPreviousDay?.totalVisits ?? 0);
  const totalDoctors = selectedDepartments.reduce((total, department) => total + department.doctors, 0);
  const totalDepartmentVisits = selectedDepartments.reduce((total, department) => total + department.visits, 0);
  const totalDepartmentAppointments = selectedDepartments.reduce((total, department) => total + department.appointments, 0);
  const completedAppointments = selectedDepartments.reduce((total, department) => total + department.completed, 0);
  const pendingAppointments = selectedDepartments.reduce((total, department) => total + department.pending, 0);
  const cancelledAppointments = selectedDepartments.reduce((total, department) => total + department.cancelled, 0);
  const todayVisits = departmentId
    ? Number(departments.find((department) => department.id === departmentId)?.todayVisits ?? 0)
    : patients.summary.todayVisits;
  const nurses = overview.workforce?.nurses ?? 0;
  const otherStaff = overview.workforce?.otherStaff ?? 0;
  const hospitalDoctorCount = departments.reduce((total, department) => total + department.doctors, 0);
  const totalStaff = hospitalDoctorCount + nurses + otherStaff;
  const selectedRevenue = departmentId
    ? revenue.departmentRevenue.find((item) => item.key === departmentId)?.value ?? 0
    : revenue.totalRevenue;

  const metrics = [
    metric("Total Doctors", totalDoctors, departmentId ? null : previous.totalDoctors),
    metric("Total Patients", overview.registeredPatients, previous.totalPatients),
    metric("Total Patient Visits", departmentId ? totalDepartmentVisits : patients.summary.currentYearVisits, departmentId ? null : previous.patientVisits),
    metric("Today's Patient Visits", todayVisits, departmentId ? null : previousTodayVisits),
    metric("Total Departments", departments.length, previous.departments),
    metric("Total Appointments", totalDepartmentAppointments, departmentId ? null : previous.appointments),
    metric("Completed Appointments", completedAppointments, departmentId ? null : previous.completedAppointments),
    metric("Pending Appointments", pendingAppointments, departmentId ? null : previous.pendingAppointments),
    metric("Cancelled Appointments", cancelledAppointments, departmentId ? null : previous.cancelledAppointments),
    metric("Total Nurses", nurses, previous.nurses),
    metric("Total Staff", totalStaff, departmentId ? null : previous.staff),
    metric("Available Doctors", doctorSource.availabilityTotals?.available ?? 0, previous.availableDoctors),
  ];
  const pharmacySales = (pharmacy.salesRecords ?? []).reduce((total, record) => total + record.amount, 0);
  const sources = [overview, departmentSource, patientSource, doctorSource, appointmentSource, revenueSource, beds, laboratory, pharmacy];

  return {
    dataSource: sources.every((source) => source.dataSource === "SAMPLE DATA") ? "SAMPLE DATA" : "LIVE DATA",
    asOfDate: overview.asOfDate,
    currency: revenue.currency,
    metrics,
    departments: selectedDepartments,
    allDepartments: departments,
    patients,
    doctors,
    appointments,
    revenue: { ...revenue, selectedDepartmentRevenue: selectedRevenue },
    beds,
    laboratory,
    pharmacy: { ...pharmacy, salesTotal: pharmacySales },
    staffDistribution: [
      { name: "Doctors", value: departments.reduce((total, department) => total + department.doctors, 0) },
      { name: "Nurses", value: nurses },
      { name: "Other staff", value: otherStaff },
    ],
    empty: patients.records.length === 0 && appointments.trend.length === 0,
  };
}
