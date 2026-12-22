import sampleData from "../data/members.json";
import { HOSPITAL_CLIENT_ID } from "./hospitalClient";

const STORAGE_PREFIX = "hms-demo-members:v1:";
const MEMBER_FIELDS = [
  "id",
  "employeeId",
  "fullName",
  "roleId",
  "designation",
  "department",
  "email",
  "contactNumber",
  "joiningDate",
  "employmentStatus",
  "avatarColor",
];
function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function storageKey() {
  return `${STORAGE_PREFIX}${HOSPITAL_CLIENT_ID}`;
}

function requireDemoClient() {
  if (HOSPITAL_CLIENT_ID !== "demo" || sampleData.clientId !== HOSPITAL_CLIENT_ID) {
    throw new Error("Hospital member data is unavailable for this client. A secure, role-protected member API has not been configured.");
  }
}

function sanitizeMembers(rows) {
  if (!Array.isArray(rows)) throw new Error("Saved demo member data is invalid.");
  return rows.map((row) => {
    if (!row || typeof row !== "object" || MEMBER_FIELDS.some((field) => typeof row[field] !== "string")) {
      throw new Error("A saved demo member is missing required profile fields.");
    }
    if (!["active", "inactive"].includes(row.employmentStatus)) {
      throw new Error("A saved demo member has an invalid employment status.");
    }
    if (!sampleData.roles.some(({ id }) => id === row.roleId)) {
      throw new Error("A saved demo member has an invalid role.");
    }
    if (!/^#[0-9a-f]{6}$/i.test(row.avatarColor)) {
      throw new Error("A saved demo member has an invalid avatar colour.");
    }
    return Object.fromEntries(MEMBER_FIELDS.map((field) => [field, row[field]]));
  });
}

function sanitizeRoles(rows) {
  if (!Array.isArray(rows)) throw new Error("Saved demo role data is invalid.");
  if (rows.some((role) => !role || typeof role !== "object")) throw new Error("Saved demo role data contains an invalid entry.");
  const allowedPermissions = new Set(sampleData.permissions.map(({ id }) => id));
  return sampleData.roles.map((baseRole) => {
    const savedRole = rows.find(({ id }) => id === baseRole.id);
    if (!savedRole) return { ...baseRole, designations: [...baseRole.designations], permissions: [...baseRole.permissions] };
    if (!Array.isArray(savedRole.permissions)) throw new Error(`Saved permissions for ${baseRole.name} are invalid.`);
    return {
      ...baseRole,
      designations: [...baseRole.designations],
      permissions: [...new Set(savedRole.permissions.filter((id) => allowedPermissions.has(id)))],
    };
  });
}

function sanitizeData(value) {
  if (!value || typeof value !== "object") throw new Error("Saved demo member data is invalid.");
  return {
    dataSource: "SAMPLE DATA",
    clientId: "demo",
    departments: [...sampleData.departments],
    permissions: clone(sampleData.permissions),
    roles: sanitizeRoles(value.roles ?? sampleData.roles),
    members: sanitizeMembers(value.members ?? sampleData.members),
    dataNotice: sampleData.dataNotice,
  };
}

export async function getMembersData() {
  requireDemoClient();
  const saved = window.localStorage.getItem(storageKey());
  if (!saved) return sanitizeData(sampleData);
  let parsed;
  try {
    parsed = JSON.parse(saved);
  } catch (error) {
    throw new Error(`Saved demo member data could not be read: ${error.message}`);
  }
  return sanitizeData(parsed);
}

export async function saveMembersData(value) {
  requireDemoClient();
  const safeData = sanitizeData(value);
  window.localStorage.setItem(storageKey(), JSON.stringify({
    members: safeData.members,
    roles: safeData.roles,
  }));
  return safeData;
}

export async function resetDemoMembers() {
  requireDemoClient();
  window.localStorage.removeItem(storageKey());
  return sanitizeData(sampleData);
}

function validateMember(data, values, existingId = null) {
  const required = ["employeeId", "fullName", "roleId", "designation", "department", "email", "contactNumber", "joiningDate", "employmentStatus"];
  for (const field of required) {
    if (!String(values[field] ?? "").trim()) throw new Error(`${field} is required.`);
  }
  const employeeId = String(values.employeeId).trim().toUpperCase();
  if (data.members.some((member) => member.id !== existingId && member.employeeId.toLowerCase() === employeeId.toLowerCase())) {
    throw new Error("That employee ID is already in use.");
  }
  const role = data.roles.find(({ id }) => id === values.roleId);
  if (!role) throw new Error("Choose a valid member role.");
  if (!role.designations.includes(values.designation)) throw new Error("Choose a designation for the selected role.");
  if (!data.departments.includes(values.department)) throw new Error("Choose a valid department.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(values.email).trim())) throw new Error("Enter a valid email address.");
  if (!["active", "inactive"].includes(values.employmentStatus)) throw new Error("Choose a valid employment status.");
  const [year, month, day] = String(values.joiningDate).split("-").map(Number);
  const parsedDate = new Date(year, month - 1, day);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(values.joiningDate) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    throw new Error("Enter a valid joining date.");
  }
  return {
    employeeId,
    fullName: String(values.fullName).trim(),
    roleId: values.roleId,
    designation: values.designation,
    department: values.department,
    email: String(values.email).trim().toLowerCase(),
    contactNumber: String(values.contactNumber).trim(),
    joiningDate: values.joiningDate,
    employmentStatus: values.employmentStatus,
  };
}

export function createMember(data, values) {
  const details = validateMember(data, values);
  const nextNumber = data.members.reduce((largest, member) => {
    const match = member.id.match(/^demo-member-(\d+)$/);
    return match ? Math.max(largest, Number(match[1])) : largest;
  }, 0) + 1;
  const colors = ["#0f766e", "#2563eb", "#7e22ce", "#be123c", "#15803d", "#c2410c"];
  const member = {
    id: `demo-member-${String(nextNumber).padStart(3, "0")}`,
    ...details,
    avatarColor: colors[nextNumber % colors.length],
  };
  return { ...data, members: [member, ...data.members] };
}

export function updateMember(data, memberId, values) {
  const existing = data.members.find(({ id }) => id === memberId);
  if (!existing) throw new Error("The selected member is no longer available.");
  const details = validateMember(data, values, memberId);
  return {
    ...data,
    members: data.members.map((member) => member.id === memberId ? { ...member, ...details } : member),
  };
}

export function updateMemberStatus(data, memberId) {
  let found = false;
  const members = data.members.map((member) => {
    if (member.id !== memberId) return member;
    found = true;
    return { ...member, employmentStatus: member.employmentStatus === "active" ? "inactive" : "active" };
  });
  if (!found) throw new Error("The selected member is no longer available.");
  return { ...data, members };
}

export function deleteMember(data, memberId) {
  if (!data.members.some(({ id }) => id === memberId)) {
    throw new Error("The selected member is no longer available.");
  }
  return { ...data, members: data.members.filter(({ id }) => id !== memberId) };
}

export function updateRolePermission(data, roleId, permissionId, enabled) {
  const permissionExists = data.permissions.some(({ id }) => id === permissionId);
  if (!permissionExists) throw new Error("Choose a valid role permission.");
  let found = false;
  const roles = data.roles.map((role) => {
    if (role.id !== roleId) return role;
    found = true;
    const permissions = new Set(role.permissions);
    if (enabled) permissions.add(permissionId);
    else permissions.delete(permissionId);
    return { ...role, permissions: [...permissions] };
  });
  if (!found) throw new Error("Choose a valid member role.");
  return { ...data, roles };
}

export function countMembersByRole(members, roleId) {
  return members.filter((member) => member.roleId === roleId).length;
}

export function getMemberRoleName(roles, roleId) {
  return roles.find((role) => role.id === roleId)?.name ?? "Unassigned";
}

