import hospital from "../data/hospital.json";
import departments from "../data/departments.json";
import facilities from "../data/facilities.json";
import faqs from "../data/faqs.json";
import appointments from "../data/appointments.json";
import doctors from "../data/doctors.json";
import { HOSPITAL_CLIENT_ID } from "./hospitalClient";

function clientRows(rows, clientId) {
  return rows.filter((record) => record.clientId === clientId);
}

export function getHospitalDetails(clientId = HOSPITAL_CLIENT_ID) {
  return hospital.clientId === clientId ? hospital : null;
}

export function getDepartments(clientId = HOSPITAL_CLIENT_ID) {
  return clientRows(departments, clientId);
}

export function getDepartmentDetails(departmentId, clientId = HOSPITAL_CLIENT_ID) {
  const normalized = String(departmentId).trim().toLowerCase();
  return getDepartments(clientId).find(
    (department) =>
      department.id === normalized ||
      department.name.toLowerCase() === normalized
  ) ?? null;
}

export function getFacilities(clientId = HOSPITAL_CLIENT_ID) {
  return clientRows(facilities, clientId);
}

export function getFacilityById(facilityId, clientId = HOSPITAL_CLIENT_ID) {
  return getFacilities(clientId).find((facility) => facility.id === facilityId) ?? null;
}

export function getFAQs(clientId = HOSPITAL_CLIENT_ID) {
  return clientRows(faqs, clientId);
}

export function getAppointmentGuidance(clientId = HOSPITAL_CLIENT_ID) {
  return appointments.clientId === clientId ? appointments : null;
}

export function getDoctors(clientId = HOSPITAL_CLIENT_ID) {
  return clientRows(doctors, clientId);
}

export function getDoctorById(doctorId, clientId = HOSPITAL_CLIENT_ID) {
  return getDoctors(clientId).find((doctor) => doctor.id === doctorId) ?? null;
}

export function getDoctorsBySpecialization(specialization, clientId = HOSPITAL_CLIENT_ID) {
  const normalized = String(specialization).trim().toLowerCase();
  return getDoctors(clientId).filter(
    (doctor) => doctor.specialization.toLowerCase() === normalized
  );
}

export function findDoctorByMention(query, clientId = HOSPITAL_CLIENT_ID) {
  const normalized = ` ${String(query).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  return getDoctors(clientId).find((doctor) =>
    [doctor.name, ...doctor.aliases].some((alias) => {
      const normalizedAlias = ` ${alias.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
      return normalized.includes(normalizedAlias);
    })
  ) ?? null;
}

export function formatHospitalAddress(hospitalDetails) {
  if (!hospitalDetails?.address) return "";
  const { address } = hospitalDetails;
  return [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.postalCode ? `PIN ${address.postalCode}` : null,
    address.country,
  ].filter(Boolean).join(", ");
}

export function getMapLinks(destination, clientId = HOSPITAL_CLIENT_ID) {
  const hospitalDetails = getHospitalDetails(clientId);
  if (!hospitalDetails) return null;

  const query = destination || hospitalDetails.mapQuery || formatHospitalAddress(hospitalDetails);
  if (!query) return null;

  const encodedQuery = encodeURIComponent(query);
  return {
    query,
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodedQuery}`,
  };
}

export function getHospitalLocation(clientId = HOSPITAL_CLIENT_ID) {
  const hospitalDetails = getHospitalDetails(clientId);
  if (!hospitalDetails) return null;
  const links = getMapLinks(hospitalDetails.mapQuery, clientId);
  if (!links) return null;

  return {
    title: hospitalDetails.name,
    address: formatHospitalAddress(hospitalDetails),
    mapUrl: links.mapUrl,
    directionsUrl: links.directionsUrl,
    note: "Sample address for demonstration only. No real hospital coordinates are configured.",
    isDemo: true,
  };
}

export function getDepartmentLocation(department, clientId = HOSPITAL_CLIENT_ID) {
  const hospitalDetails = getHospitalDetails(clientId);
  if (!hospitalDetails || !department) return null;
  const address = `${department.name}, ${department.location}, ${formatHospitalAddress(hospitalDetails)}`;
  const links = getMapLinks(address, clientId);
  if (!links) return null;
  return {
    title: department.name,
    subtitle: department.location,
    address: formatHospitalAddress(hospitalDetails),
    mapUrl: links.mapUrl,
    directionsUrl: links.directionsUrl,
    note: "Map links point to the sample hospital address. Indoor department directions are not configured.",
    isDemo: true,
  };
}
