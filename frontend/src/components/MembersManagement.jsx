import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ClipboardList,
  Eye,
  FlaskConical,
  HeartPulse,
  Info,
  Lock,
  Mail,
  Pencil,
  Phone,
  Pill,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserCheck,
  UserPlus,
  UserRound,
  UserX,
  UsersRound,
  X,
} from "lucide-react";
import ThemeCustomizer from "./ThemeCustomizer";
import {
  countMembersByRole,
  createMember,
  deleteMember,
  getMemberRoleName,
  getMembersData,
  resetDemoMembers,
  saveMembersData,
  updateMember,
  updateMemberStatus,
  updateRolePermission,
} from "../services/membersService";
import "./MembersManagement.css";

const ROLE_ICONS = {
  doctor: Stethoscope,
  nurse: HeartPulse,
  receptionist: ClipboardList,
  administrator: ShieldCheck,
  pharmacist: Pill,
  laboratory: FlaskConical,
  other: Briefcase,
};

const EMPTY_FORM = {
  employeeId: "",
  fullName: "",
  roleId: "",
  designation: "",
  department: "",
  email: "",
  contactNumber: "",
  joiningDate: "",
  employmentStatus: "active",
};

const formatDate = (date) => {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" })
    .format(new Date(`${date}T00:00:00`));
};

function MemberAvatar({ member, large = false }) {
  const initials = member.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={`members-avatar${large ? " is-large" : ""}`}
      style={{ "--member-avatar-color": member.avatarColor }}
      aria-label={`${member.fullName} initials`}
    >
      {initials}
    </span>
  );
}

function MemberFormModal({ member, data, onClose, onSubmit }) {
  const [values, setValues] = useState(() => ({
    ...EMPTY_FORM,
    ...(member ?? {}),
    joiningDate: member?.joiningDate ?? new Date().toISOString().slice(0, 10),
    roleId: member?.roleId ?? data.roles[0]?.id ?? "",
    department: member?.department ?? data.departments[0] ?? "",
  }));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const selectedRole = data.roles.find(({ id }) => id === values.roleId);

  function change(field, value) {
    setValues((current) => ({
      ...current,
      [field]: value,
      ...(field === "roleId" ? { designation: "" } : {}),
    }));
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const saved = await onSubmit(values);
      if (saved) onClose();
    } catch (submitError) {
      setError(submitError.message || "The member could not be saved.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="members-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="members-modal members-form-modal" role="dialog" aria-modal="true" aria-labelledby="member-form-title">
        <header className="members-modal-header">
          <span className="members-modal-icon"><UserPlus size={19} /></span>
          <div>
            <p className="members-eyebrow">MEMBER DIRECTORY</p>
            <h2 id="member-form-title">{member ? "Edit member" : "Add a member"}</h2>
          </div>
          <button type="button" className="members-icon-button" onClick={onClose} aria-label="Close form"><X size={19} /></button>
        </header>
        <form className="members-form" onSubmit={submit}>
          <div className="members-form-grid">
            <label>
              Employee ID
              <input
                required
                maxLength={32}
                value={values.employeeId}
                onChange={(event) => change("employeeId", event.target.value)}
                placeholder="DEMO-EMP-022"
              />
            </label>
            <label>
              Full name
              <input
                required
                maxLength={90}
                value={values.fullName}
                onChange={(event) => change("fullName", event.target.value)}
                placeholder="Member name"
              />
            </label>
            <label>
              Role
              <select required value={values.roleId} onChange={(event) => change("roleId", event.target.value)}>
                {data.roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </label>
            <label>
              Designation
              <select required value={values.designation} onChange={(event) => change("designation", event.target.value)}>
                <option value="" disabled>Select designation</option>
                {(selectedRole?.designations ?? []).map((designation) => <option key={designation} value={designation}>{designation}</option>)}
              </select>
            </label>
            <label>
              Department
              <select required value={values.department} onChange={(event) => change("department", event.target.value)}>
                {data.departments.map((department) => <option key={department} value={department}>{department}</option>)}
              </select>
            </label>
            <label>
              Joining date
              <input required type="date" value={values.joiningDate} onChange={(event) => change("joiningDate", event.target.value)} />
            </label>
            <label>
              Email address
              <input required type="email" maxLength={120} value={values.email} onChange={(event) => change("email", event.target.value)} placeholder="name@example.invalid" />
            </label>
            <label>
              Contact number
              <input required type="tel" maxLength={32} value={values.contactNumber} onChange={(event) => change("contactNumber", event.target.value)} placeholder="+91 00000 00000" />
            </label>
            <label>
              Employment status
              <select required value={values.employmentStatus} onChange={(event) => change("employmentStatus", event.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
          {error && <p className="members-form-error" role="alert"><AlertCircle size={15} />{error}</p>}
          <p className="members-form-note"><Info size={14} /> Demo records only. No live employee accounts or permissions are changed.</p>
          <footer className="members-modal-actions">
            <button type="button" className="members-button members-button-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="members-button members-button-primary" disabled={submitting}>
              {submitting ? <RefreshCw size={15} className="members-spin" /> : <Check size={15} />}
              {submitting ? "Saving…" : member ? "Save changes" : "Add member"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function MemberProfileModal({ member, data, onClose, onEdit, onToggleStatus, onDelete }) {
  const roleName = getMemberRoleName(data.roles, member.roleId);
  const detailItems = [
    { label: "Employee ID", value: member.employeeId, icon: ClipboardList },
    { label: "Role", value: roleName, icon: ShieldCheck },
    { label: "Designation", value: member.designation, icon: Briefcase },
    { label: "Department", value: member.department, icon: Building2 },
    { label: "Email address", value: member.email, icon: Mail },
    { label: "Contact number", value: member.contactNumber, icon: Phone },
    { label: "Joining date", value: formatDate(member.joiningDate), icon: Calendar },
  ];
  return (
    <div className="members-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="members-modal members-profile-modal" role="dialog" aria-modal="true" aria-labelledby="member-profile-title">
        <header className="members-profile-hero">
          <button type="button" className="members-icon-button members-profile-close" onClick={onClose} aria-label="Close profile"><X size={19} /></button>
          <MemberAvatar member={member} large />
          <div className="members-profile-heading">
            <h2 id="member-profile-title">{member.fullName}</h2>
            <p>{member.designation}</p>
            <span className={`members-status${member.employmentStatus === "active" ? " is-active" : " is-inactive"}`}>
              <i />{member.employmentStatus === "active" ? "Active" : "Inactive"}
            </span>
          </div>
        </header>
        <div className="members-profile-details">
          {detailItems.map(({ label, value, icon: Icon }) => (
            <div className="members-profile-detail" key={label}>
              <span><Icon size={15} /></span>
              <div><small>{label}</small><strong>{value}</strong></div>
            </div>
          ))}
        </div>
        <footer className="members-modal-actions">
          <button type="button" className="members-button members-button-danger" onClick={() => onDelete(member)}>
            <Trash2 size={15} /> Remove
          </button>
          <button
            type="button"
            className="members-button members-button-secondary"
            onClick={() => onToggleStatus(member)}
          >
            {member.employmentStatus === "active" ? <UserX size={15} /> : <UserCheck size={15} />}
            {member.employmentStatus === "active" ? "Deactivate" : "Activate"}
          </button>
          <button type="button" className="members-button members-button-primary" onClick={() => onEdit(member)}>
            <Pencil size={15} /> Edit member
          </button>
        </footer>
      </section>
    </div>
  );
}

export default function MembersManagement() {
  const [loadVersion, setLoadVersion] = useState(0);
  const [request, setRequest] = useState({ version: -1, status: "loading", data: null, error: "" });
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState("name");
  const [activeTab, setActiveTab] = useState("directory");
  const [selectedRole, setSelectedRole] = useState("");
  const [profileMember, setProfileMember] = useState(null);
  const [formMember, setFormMember] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let current = true;
    getMembersData().then((data) => {
      if (current) {
        setRequest({ version: loadVersion, status: "success", data, error: "" });
        setSelectedRole((currentRole) => data.roles.some(({ id }) => id === currentRole) ? currentRole : data.roles[0]?.id ?? "");
      }
    }).catch((error) => {
      if (current) setRequest({ version: loadVersion, status: "error", data: null, error: error.message || "Could not load member data." });
    });
    return () => { current = false; };
  }, [loadVersion]);

  const loading = request.version !== loadVersion || request.status === "loading";
  const data = request.version === loadVersion && request.status === "success" ? request.data : null;
  const filteredMembers = useMemo(() => {
    if (!data) return [];
    const normalizedQuery = query.trim().toLowerCase();
    return data.members
      .filter((member) => !normalizedQuery || member.fullName.toLowerCase().includes(normalizedQuery) || member.employeeId.toLowerCase().includes(normalizedQuery))
      .filter((member) => !roleFilter || member.roleId === roleFilter)
      .filter((member) => !departmentFilter || member.department === departmentFilter)
      .filter((member) => !statusFilter || member.employmentStatus === statusFilter)
      .sort((left, right) => {
        if (sort === "joiningDate") return right.joiningDate.localeCompare(left.joiningDate);
        if (sort === "status") return left.employmentStatus.localeCompare(right.employmentStatus) || left.fullName.localeCompare(right.fullName);
        return left.fullName.localeCompare(right.fullName);
      });
  }, [data, departmentFilter, query, roleFilter, sort, statusFilter]);

  async function persist(nextData) {
    setSaving(true);
    setPageError("");
    try {
      const saved = await saveMembersData(nextData);
      setRequest({ version: loadVersion, status: "success", data: saved, error: "" });
      setPageError("");
      return true;
    } catch (error) {
      setPageError(error.message || "The demo changes could not be saved in this browser.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function submitMember(values) {
    const nextData = formMember
      ? updateMember(data, formMember.id, values)
      : createMember(data, values);
    return persist(nextData);
  }

  async function toggleMemberStatus(member) {
    const nextData = updateMemberStatus(data, member.id);
    const saved = await persist(nextData);
    if (saved) {
      setProfileMember((current) => current?.id === member.id
        ? nextData.members.find(({ id }) => id === member.id)
        : current);
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.fullName} from the local demo directory?`)) return;
    const saved = await persist(deleteMember(data, member.id));
    if (saved) setProfileMember(null);
  }

  async function changePermission(roleId, permissionId, enabled) {
    const nextData = updateRolePermission(data, roleId, permissionId, enabled);
    await persist(nextData);
  }

  async function resetData() {
    if (!window.confirm("Reset all local demo member changes to the original sample data?")) return;
    setSaving(true);
    setPageError("");
    try {
      const restored = await resetDemoMembers();
      setRequest({ version: loadVersion, status: "success", data: restored, error: "" });
      setPageError("");
    } catch (error) {
      setPageError(error.message || "The demo data could not be reset.");
    } finally {
      setSaving(false);
    }
  }

  const error = request.version === loadVersion && request.status === "error" ? request.error : "";
  const selectedRoleData = data?.roles.find(({ id }) => id === selectedRole);
  const activeCount = data?.members.filter(({ employmentStatus }) => employmentStatus === "active").length ?? 0;
  const inactiveCount = (data?.members.length ?? 0) - activeCount;

  return (
    <div className="members-page">
      <header className="members-topbar">
        <Link to="/" className="members-brand" aria-label="Return to HMS home">
          <span><HeartPulse size={19} /></span>
          <strong>HMS <small>Members</small></strong>
        </Link>
        <div className="members-topbar-actions">
          <span className="members-sample-pill"><i />SAMPLE DATA</span>
          <ThemeCustomizer />
        </div>
      </header>

      <main className="members-main">
        <div className="members-page-heading">
          <div>
            <Link className="members-back-link" to="/"><ArrowLeft size={15} /> Back to HMS</Link>
            <p className="members-eyebrow"><UsersRound size={15} /> PEOPLE & ACCESS</p>
            <h1>Members</h1>
            <p className="members-page-subtitle">Manage the sample hospital team and review role permissions.</p>
          </div>
          <div className="members-heading-actions">
            {data && <span className="members-active-summary"><i />{activeCount} active <b>·</b> {inactiveCount} inactive</span>}
            {activeTab === "directory" && (
              <button className="members-button members-button-primary" type="button" onClick={() => { setFormMember(null); setShowForm(true); }} disabled={!data}>
                <Plus size={17} /> Add member
              </button>
            )}
          </div>
        </div>

        <div className="members-demo-notice" role="note">
          <Info size={18} />
          <div>
            <strong>DEMO DATA — local only</strong>
            <p>These fictional profiles and permission settings are stored only in this browser. No employee API is called, and demo permissions do not enforce live access.</p>
          </div>
        </div>

        <nav className="members-tabs" role="tablist" aria-label="Members sections">
          <button type="button" role="tab" aria-selected={activeTab === "directory"} className={activeTab === "directory" ? "is-active" : ""} onClick={() => setActiveTab("directory")}>
            <UsersRound size={16} /> Member directory
          </button>
          <button type="button" role="tab" aria-selected={activeTab === "roles"} className={activeTab === "roles" ? "is-active" : ""} onClick={() => setActiveTab("roles")}>
            <Lock size={15} /> Roles & permissions
          </button>
        </nav>

        {pageError && <div className="members-inline-error" role="alert"><AlertCircle size={16} />{pageError}</div>}

        {loading ? (
          <div className="members-state" role="status"><span className="members-spinner" />Loading sample member directory…</div>
        ) : error ? (
          <div className="members-state members-state-error" role="alert">
            <AlertCircle size={22} />
            <strong>Member data is unavailable</strong>
            <p>{error}</p>
            <button type="button" className="members-button members-button-secondary" onClick={() => setLoadVersion((version) => version + 1)}>
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        ) : data && activeTab === "directory" ? (
          <>
            <section className="members-role-summary" aria-label="Member totals by role">
              {data.roles.map((role) => {
                const Icon = ROLE_ICONS[role.id] ?? UserRound;
                const count = countMembersByRole(data.members, role.id);
                return (
                  <button
                    type="button"
                    className={`members-role-card${roleFilter === role.id ? " is-filtered" : ""}`}
                    key={role.id}
                    onClick={() => setRoleFilter((current) => current === role.id ? "" : role.id)}
                    aria-pressed={roleFilter === role.id}
                  >
                    <span className={`members-role-icon role-${role.id}`}><Icon size={18} /></span>
                    <span className="members-role-copy"><small>{role.name}</small><strong>{count}</strong></span>
                    <span className="members-role-card-total">members</span>
                  </button>
                );
              })}
            </section>

            <section className="members-directory-card" aria-labelledby="members-directory-title">
              <header className="members-card-heading">
                <div>
                  <h2 id="members-directory-title">Hospital member directory</h2>
                  <p>Search, filter, view and update sample member profiles.</p>
                </div>
                <span className="members-result-count">{filteredMembers.length} of {data.members.length}</span>
              </header>
              <div className="members-filter-row">
                <label className="members-search">
                  <Search size={16} />
                  <input aria-label="Search by name or employee ID" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or employee ID" />
                  {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}
                </label>
                <label className="members-filter-select"><span className="sr-only">Filter by role</span><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="">All roles</option>{data.roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select><ChevronDown size={14} /></label>
                <label className="members-filter-select"><span className="sr-only">Filter by department</span><select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}><option value="">All departments</option>{data.departments.map((department) => <option key={department} value={department}>{department}</option>)}</select><ChevronDown size={14} /></label>
                <label className="members-filter-select"><span className="sr-only">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select><ChevronDown size={14} /></label>
                <label className="members-filter-select members-sort-select"><span className="sr-only">Sort members</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">Name A–Z</option><option value="joiningDate">Newest joined</option><option value="status">Status</option></select><ChevronDown size={14} /></label>
              </div>
              <div className="members-table-wrap">
                <table className="members-table">
                  <thead><tr><th>Member</th><th>Role & designation</th><th>Department</th><th>Joining date</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    {filteredMembers.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <div className="members-identity">
                            <MemberAvatar member={member} />
                            <div><button type="button" className="members-name-button" onClick={() => setProfileMember(member)}>{member.fullName}</button><small>{member.employeeId}</small></div>
                          </div>
                        </td>
                        <td><span className={`members-role-tag role-${member.roleId}`}>{getMemberRoleName(data.roles, member.roleId)}</span><small className="members-designation">{member.designation}</small></td>
                        <td><span className="members-department"><Building2 size={14} />{member.department}</span></td>
                        <td>{formatDate(member.joiningDate)}</td>
                        <td><span className={`members-status${member.employmentStatus === "active" ? " is-active" : " is-inactive"}`}><i />{member.employmentStatus === "active" ? "Active" : "Inactive"}</span></td>
                        <td>
                          <div className="members-row-actions">
                            <button type="button" className="members-icon-button" onClick={() => setProfileMember(member)} aria-label={`View ${member.fullName} profile`} title="View profile"><Eye size={16} /></button>
                            <button type="button" className="members-icon-button" onClick={() => { setFormMember(member); setShowForm(true); }} aria-label={`Edit ${member.fullName}`} title="Edit member"><Pencil size={15} /></button>
                            <button type="button" className={`members-icon-button ${member.employmentStatus === "active" ? "is-danger" : "is-positive"}`} disabled={saving} onClick={() => toggleMemberStatus(member)} aria-label={`${member.employmentStatus === "active" ? "Deactivate" : "Activate"} ${member.fullName}`} title={member.employmentStatus === "active" ? "Deactivate member" : "Activate member"}>
                              {member.employmentStatus === "active" ? <UserX size={16} /> : <UserCheck size={16} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredMembers.length === 0 && (
                      <tr><td className="members-empty" colSpan="6"><Search size={20} /><strong>No members found</strong><span>Try another name, ID or filter.</span></td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <footer className="members-directory-footer">
                <span><UsersRound size={14} /> {filteredMembers.length} member{filteredMembers.length === 1 ? "" : "s"} shown</span>
                {(query || roleFilter || departmentFilter || statusFilter) && (
                  <button type="button" onClick={() => { setQuery(""); setRoleFilter(""); setDepartmentFilter(""); setStatusFilter(""); }}>
                    Clear filters
                  </button>
                )}
                <button type="button" onClick={resetData} disabled={saving}><RotateCcw size={14} /> Reset sample data</button>
              </footer>
            </section>
          </>
        ) : data && (
          <section className="members-roles-workspace">
            <aside className="members-role-list">
              <header><h2>Hospital roles</h2><p>{data.roles.length} sample role types</p></header>
              {data.roles.map((role) => {
                const Icon = ROLE_ICONS[role.id] ?? UserRound;
                return (
                  <button type="button" key={role.id} className={`members-role-list-item${selectedRole === role.id ? " is-selected" : ""}`} onClick={() => setSelectedRole(role.id)}>
                    <span className={`members-role-icon role-${role.id}`}><Icon size={17} /></span>
                    <span><strong>{role.name}</strong><small>{countMembersByRole(data.members, role.id)} members</small></span>
                    <ChevronDown size={15} />
                  </button>
                );
              })}
            </aside>
            <section className="members-permissions-card">
              <header className="members-card-heading">
                <div>
                  <span className="members-permission-eyebrow"><Lock size={13} /> ROLE TEMPLATE</span>
                  <h2>{selectedRoleData?.name ?? "Select a role"} permissions</h2>
                  <p>Adjust the demo permission template for this role.</p>
                </div>
                <span className="members-permission-count"><UsersRound size={15} />{selectedRoleData ? countMembersByRole(data.members, selectedRoleData.id) : 0} members</span>
              </header>
              <div className="members-permission-groups">
                {[...new Set(data.permissions.map(({ group }) => group))].map((group) => (
                  <section className="members-permission-group" key={group}>
                    <h3>{group}</h3>
                    {data.permissions.filter((permission) => permission.group === group).map((permission) => {
                      const checked = selectedRoleData?.permissions.includes(permission.id) ?? false;
                      return (
                        <label className="members-permission-row" key={permission.id}>
                          <span className="members-permission-copy"><strong>{permission.label}</strong><small>{permission.id}</small></span>
                          <span className={`members-switch${checked ? " is-on" : ""}`} aria-hidden="true"><i /></span>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!selectedRoleData || saving}
                            onChange={(event) => changePermission(selectedRoleData.id, permission.id, event.target.checked)}
                            aria-label={`${permission.label} for ${selectedRoleData?.name ?? "role"}`}
                          />
                        </label>
                      );
                    })}
                  </section>
                ))}
              </div>
              <div className="members-permission-warning"><Info size={16} /><span>Demo only: these settings are saved in this browser and have no effect on live account access. Enforce real permissions on the server.</span></div>
            </section>
            <footer className="members-roles-footer">
              <span><Lock size={14} /> Changes are browser-local demo settings only.</span>
              <button type="button" onClick={resetData} disabled={saving}><RotateCcw size={14} /> Reset sample data</button>
            </footer>
          </section>
        )}
      </main>

      {profileMember && data && (
        <MemberProfileModal
          member={profileMember}
          data={data}
          onClose={() => setProfileMember(null)}
          onEdit={(member) => { setProfileMember(null); setFormMember(member); setShowForm(true); }}
          onToggleStatus={toggleMemberStatus}
          onDelete={removeMember}
        />
      )}
      {showForm && data && (
        <MemberFormModal
          member={formMember}
          data={data}
          onClose={() => { setShowForm(false); setFormMember(null); }}
          onSubmit={submitMember}
        />
      )}
    </div>
  );
}
