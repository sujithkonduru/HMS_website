import data from "../data/analytics/doctorAnalytics.json";
import { loadAnalyticsResource } from "./analyticsDataSource";

export const loadDoctorAnalytics = () => loadAnalyticsResource("doctors", data);

export function buildDoctorAnalytics(source, departmentId) {
  const doctors = (source.doctors ?? []).filter((doctor) => !departmentId || doctor.departmentId === departmentId);
  return {
    totalDoctors: (source.specializationTotals ?? []).reduce((total, item) => total + item.count, 0),
    availability: source.availabilityTotals ?? {},
    specializations: source.specializationTotals ?? [],
    doctors,
    mostVisited: [...doctors].sort((first, second) => second.consultations - first.consultations),
    mostAppointments: [...doctors].sort((first, second) => second.appointments - first.appointments),
    doctorRecordsCount: doctors.length,
  };
}
