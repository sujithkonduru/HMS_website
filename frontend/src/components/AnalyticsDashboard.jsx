import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  FlaskConical,
  HeartPulse,
  Hospital,
  PackageCheck,
  Pill,
  Stethoscope,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import ThemeCustomizer from "./ThemeCustomizer";
import { getAnalyticsDashboard } from "../services/analyticsService";
import {
  BarChart,
  ChartCard,
  ChartEmptyState,
  DonutChart,
  LineChart,
  PieChart,
} from "./analytics/AnalyticsCharts";
import { formatNumber } from "../services/analyticsDateUtils";
import "./AnalyticsDashboard.css";

const DATE_FILTERS = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["3m", "Last 3 months"],
  ["6m", "Last 6 months"],
  ["year", "This year"],
  ["custom", "Custom range"],
];

const GRANULARITIES = [
  ["auto", "Automatic"],
  ["day", "Daily"],
  ["week", "Weekly"],
  ["month", "Monthly"],
  ["year", "Yearly"],
];

const METRIC_ICONS = {
  "Total Doctors": Stethoscope,
  "Total Patients": Users,
  "Total Patient Visits": Activity,
  "Today's Patient Visits": CalendarDays,
  "Total Departments": Hospital,
  "Total Appointments": CalendarDays,
  "Completed Appointments": CheckCircle2,
  "Pending Appointments": Clock3,
  "Cancelled Appointments": XCircle,
  "Total Nurses": HeartPulse,
  "Total Staff": UserCheck,
  "Available Doctors": Stethoscope,
};

const CURRENCY = (value) => `₹${formatNumber(value)}`;

function StatCard({ label, value, changePercent, previousValue, icon: Icon, unit = "number" }) {
  const hasChange = Number.isFinite(changePercent);
  const isPositive = changePercent >= 0;
  const TrendIcon = isPositive ? ArrowUpRight : ArrowDownRight;
  const displayValue = unit === "currency" ? CURRENCY(value) : formatNumber(value);
  return (
    <article className="analytics-stat-card">
      <span className="analytics-stat-icon"><Icon size={18} aria-hidden="true" /></span>
      <span className="analytics-stat-label">{label}</span>
      <strong className="analytics-stat-value">{displayValue}</strong>
      <span className={`analytics-stat-trend${hasChange ? isPositive ? " is-up" : " is-down" : " is-neutral"}`}>
        {hasChange ? (
          <>
            <TrendIcon size={14} aria-hidden="true" />
            {`${Math.abs(changePercent).toFixed(1)}%`}
            <small>vs {formatNumber(previousValue)} prior</small>
          </>
        ) : (
          <small>No prior comparison</small>
        )}
      </span>
    </article>
  );
}

function DetailStat({ label, value, icon: Icon, formatter = formatNumber }) {
  return (
    <div className="analytics-detail-stat">
      <span><Icon size={16} aria-hidden="true" />{label}</span>
      <strong>{formatter(value)}</strong>
    </div>
  );
}

function DataTable({ title, description, rows, columns, rowKey, onRowClick, emptyMessage }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: columns[0]?.key, direction: "asc" });
  const visibleRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = rows.filter((row) => !normalizedQuery || columns.some((column) => (
      String(column.searchValue ? column.searchValue(row) : row[column.key] ?? "").toLowerCase().includes(normalizedQuery)
    )));
    return filtered.sort((a, b) => {
      const first = a[sort.key];
      const second = b[sort.key];
      const result = typeof first === "number" && typeof second === "number"
        ? first - second
        : String(first ?? "").localeCompare(String(second ?? ""));
      return sort.direction === "asc" ? result : -result;
    });
  }, [rows, columns, query, sort]);

  function toggleSort(key) {
    setSort((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  }

  return (
    <ChartCard
      title={title}
      description={description}
      action={
        <label className="analytics-table-search">
          <span className="sr-only">Search {title}</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search table" />
        </label>
      }
    >
      <div className="analytics-table-wrap">
        <table className="analytics-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col">
                  <button type="button" onClick={() => toggleSort(column.key)} aria-label={`Sort by ${column.label}`}>
                    {column.label}
                    <span aria-hidden="true">{sort.key === column.key ? sort.direction === "asc" ? " ↑" : " ↓" : ""}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr
                key={row[rowKey]}
                className={onRowClick ? "is-clickable" : ""}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={onRowClick ? (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onRowClick(row);
                  }
                } : undefined}
                tabIndex={onRowClick ? 0 : undefined}
              >
                {columns.map((column) => (
                  <td key={column.key}>{column.render ? column.render(row) : formatCell(row[column.key])}</td>
                ))}
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr><td className="analytics-table-empty" colSpan={columns.length}>{emptyMessage}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="analytics-table-count">{formatNumber(visibleRows.length)} rows</p>
    </ChartCard>
  );
}

function formatCell(value) {
  if (typeof value === "number") return formatNumber(value);
  return String(value ?? "—");
}

function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-IN", options).format(new Date(`${value}T00:00:00`));
}

function SectionHeading({ icon: Icon, title, description, aside, headingId }) {
  return (
    <div className="analytics-section-heading">
      <span className="analytics-section-icon"><Icon size={19} aria-hidden="true" /></span>
      <div><h2 id={headingId}>{title}</h2><p>{description}</p></div>
      {aside && <div className="analytics-section-aside">{aside}</div>}
    </div>
  );
}

function AnalyticsLoading() {
  return (
    <div className="analytics-state analytics-loading" role="status" aria-live="polite">
      <span className="analytics-spinner" />
      <strong>Loading hospital analytics</strong>
      <p>Preparing analytics for the selected date range.</p>
    </div>
  );
}

export default function AnalyticsDashboard() {
  const [range, setRange] = useState("30d");
  const [departmentId, setDepartmentId] = useState("");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [granularity, setGranularity] = useState("auto");
  const [requestState, setRequestState] = useState({ key: "", status: "loading", data: null, error: "" });
  const [retry, setRetry] = useState(0);

  const canLoad = range !== "custom" || Boolean(customStart && customEnd);
  const requestKey = JSON.stringify([range, departmentId, customStart, customEnd, retry]);
  useEffect(() => {
    let active = true;
    if (!canLoad) return () => { active = false; };
    getAnalyticsDashboard({
      range,
      start: range === "custom" ? customStart : undefined,
      end: range === "custom" ? customEnd : undefined,
      departmentId: departmentId || undefined,
    }).then((result) => {
      if (active) setRequestState({ key: requestKey, status: "success", data: result, error: "" });
    }).catch((loadError) => {
      if (active) setRequestState({
        key: requestKey,
        status: "error",
        data: null,
        error: loadError instanceof Error ? loadError.message : "Analytics could not be loaded.",
      });
    });
    return () => { active = false; };
  }, [range, departmentId, customStart, customEnd, retry, canLoad, requestKey]);

  const loading = canLoad && (requestState.key !== requestKey || requestState.status === "loading");
  const data = canLoad && requestState.key === requestKey && requestState.status === "success" ? requestState.data : null;
  const error = canLoad && requestState.key === requestKey && requestState.status === "error" ? requestState.error : "";
  const sourceLabel = data?.dataSource ?? (error ? "UNAVAILABLE" : loading ? "LOADING" : "SELECT RANGE");
  const selectedDepartment = data?.allDepartments.find((department) => department.id === departmentId);
  const filteredAppointments = useMemo(() => {
    if (!data) return [];
    const appointments = data.appointments.rangeStatusCounts;
    return [
      { name: "Completed", value: appointments.completed ?? 0 },
      { name: "Pending", value: appointments.pending ?? 0 },
      { name: "Cancelled", value: appointments.cancelled ?? 0 },
      { name: "Missed", value: appointments.missed ?? 0 },
    ].filter((item) => item.value > 0);
  }, [data]);
  const patientTrend = data?.patients.trends[granularity === "auto" ? data.patients.granularity : granularity] ?? [];

  function handleDepartmentSelect(id) {
    setDepartmentId((current) => current === id ? "" : id);
  }

  return (
    <div className="analytics-page">
      <header className="analytics-topbar">
        <Link to="/" className="analytics-brand" aria-label="Return to HMS home">
          <span><Activity size={19} aria-hidden="true" /></span>
          <strong>Stackenzo <small>HMS</small></strong>
        </Link>
        <div className="analytics-topbar-actions">
          <span className="analytics-data-badge"><i />{sourceLabel}</span>
          <ThemeCustomizer />
        </div>
      </header>

      <main className="analytics-main">
        <div className="analytics-page-heading">
          <div>
            <Link className="analytics-back-link" to="/"><ArrowLeft size={15} /> Back to HMS</Link>
            <p className="analytics-eyebrow"><BarChart3 size={15} /> HOSPITAL INSIGHTS</p>
            <h1>Charts &amp; Numbers</h1>
            <p className="analytics-page-subtitle">A clear overview of hospital activity, performance and operations.</p>
          </div>
          {data && <span className="analytics-snapshot">Data snapshot · {formatDate(data.asOfDate)}</span>}
        </div>

        <section className="analytics-filter-bar" aria-label="Analytics filters">
          <label>
            <span>Date range</span>
            <select value={range} onChange={(event) => setRange(event.target.value)}>
              {DATE_FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            <span>Department</span>
            <select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}>
              <option value="">All departments</option>
              {(data?.allDepartments ?? []).map((department) => <option value={department.id} key={department.id}>{department.name}</option>)}
            </select>
          </label>
          {range === "custom" && (
            <>
              <label><span>From</span><input type="date" value={customStart} onChange={(event) => setCustomStart(event.target.value)} max={customEnd || undefined} /></label>
              <label><span>To</span><input type="date" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} min={customStart || undefined} /></label>
            </>
          )}
          {selectedDepartment && (
            <button className="analytics-clear-filter" type="button" onClick={() => setDepartmentId("")}>Clear department</button>
          )}
        </section>

        {range === "custom" && !canLoad && (
          <p className="analytics-filter-hint" role="status">Choose both start and end dates to load this custom range.</p>
        )}
        {loading && <AnalyticsLoading />}
        {!loading && error && (
          <section className="analytics-state analytics-error" role="alert">
            <span className="analytics-error-icon"><XCircle size={21} /></span>
            <h2>Analytics unavailable</h2>
            <p>{error}</p>
            <button type="button" onClick={() => setRetry((count) => count + 1)}><TrendingUp size={15} /> Retry</button>
          </section>
        )}
        {!loading && !error && data && (
          <>
            <div className={`analytics-source-notice${data.dataSource === "SAMPLE DATA" ? " is-sample" : " is-live"}`}>
              <span><Activity size={16} aria-hidden="true" /></span>
              <div>
                <strong>{data.dataSource === "SAMPLE DATA" ? "SAMPLE DATA — demonstration only" : "Live hospital analytics"}</strong>
                <p>{data.dataSource === "SAMPLE DATA"
                  ? "These fictional aggregate figures are not actual hospital statistics and contain no patient identities."
                  : "Data is returned by the authenticated analytics API; access control must be enforced by the backend."}</p>
              </div>
            </div>

            <section className="analytics-section" aria-labelledby="overview-heading">
              <SectionHeading headingId="overview-heading" icon={Activity} title="Hospital overview" description={selectedDepartment ? `Summary for ${selectedDepartment.name}` : "Key indicators and period-over-period movement"} />
              <div className="analytics-stat-grid">
                {data.metrics.map((item) => (
                  <StatCard key={item.label} {...item} icon={METRIC_ICONS[item.label]} />
                ))}
              </div>
            </section>

            {selectedDepartment && (
              <section className="analytics-department-detail" aria-live="polite">
                <div className="analytics-department-detail-heading">
                  <div><p>SELECTED DEPARTMENT</p><h2>{selectedDepartment.name}</h2></div>
                  <button type="button" onClick={() => setDepartmentId("")}>Show all departments</button>
                </div>
                <div className="analytics-detail-grid">
                  <DetailStat label="Doctors" value={selectedDepartment.doctors} icon={Stethoscope} />
                  <DetailStat label="Patient visits" value={selectedDepartment.visits} icon={Activity} />
                  <DetailStat label="Today's visits" value={selectedDepartment.todayVisits} icon={CalendarDays} />
                  <DetailStat label="Appointments" value={selectedDepartment.appointments} icon={CalendarDays} />
                  <DetailStat label="Completed" value={selectedDepartment.completed} icon={CheckCircle2} />
                  <DetailStat label="Pending" value={selectedDepartment.pending} icon={Clock3} />
                </div>
              </section>
            )}

            <section className="analytics-section">
              <SectionHeading icon={Hospital} title="Department analytics" description="Select a department from a chart or table to focus the dashboard." />
              <div className="analytics-chart-grid">
                <ChartCard title="Patient visits by department" description="Annual visits in the sample snapshot">
                  <BarChart data={data.allDepartments} labelKey="name" valueKey="visits" unit="visits" onSelect={handleDepartmentSelect} selectedId={departmentId} />
                </ChartCard>
                <ChartCard title="Doctors by department" description={`${formatNumber(data.doctors.totalDoctors)} total doctors in this sample`}>
                  <BarChart data={data.allDepartments} labelKey="name" valueKey="doctors" unit="doctors" onSelect={handleDepartmentSelect} selectedId={departmentId} />
                </ChartCard>
                <ChartCard title="Appointments by department" description="Department appointment distribution">
                  <DonutChart data={data.allDepartments.map(({ id, name, appointments }) => ({ id, name, value: appointments }))} />
                </ChartCard>
                <ChartCard title="Patient distribution" description="Share of annual visits by department">
                  <PieChart data={data.allDepartments.map(({ id, name, visits }) => ({ id, name, value: visits }))} />
                </ChartCard>
              </div>
              <DataTable
                title="Department statistics"
                description="Doctors, patient visits and appointment counts"
                rows={data.allDepartments}
                rowKey="id"
                onRowClick={(department) => handleDepartmentSelect(department.id)}
                emptyMessage="No department records are available."
                columns={[
                  { key: "name", label: "Department" },
                  { key: "doctors", label: "Doctors" },
                  { key: "visits", label: "Patient visits" },
                  { key: "todayVisits", label: "Today's visits" },
                  { key: "appointments", label: "Appointments" },
                  { key: "completed", label: "Completed" },
                  { key: "pending", label: "Pending" },
                ]}
              />
            </section>

            <section className="analytics-section">
              <SectionHeading
                icon={Activity}
                title="Patient visit analytics"
                description={`${formatDate(data.patients.dateRange.start)} – ${formatDate(data.patients.dateRange.end)}${selectedDepartment ? ` · ${selectedDepartment.name}` : ""}`}
                aside={
                  <label className="analytics-inline-select">
                    <span>Trend</span>
                    <select value={granularity} onChange={(event) => setGranularity(event.target.value)}>
                      {GRANULARITIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                }
              />
              <div className="analytics-summary-strip">
                <DetailStat label="Visits in range" value={data.patients.summary.visits} icon={Activity} />
                <DetailStat label="New patients" value={data.patients.summary.newPatients} icon={Users} />
                <DetailStat label="Returning patients" value={data.patients.summary.returningPatients} icon={UserCheck} />
                <DetailStat label="OP visits" value={data.patients.summary.opVisits} icon={Hospital} />
                <DetailStat label="IP admissions" value={data.patients.summary.ipAdmissions} icon={BedDouble} />
              </div>
              <div className="analytics-chart-grid analytics-chart-grid-two">
                <ChartCard title="Patient visit trend" description="Daily, weekly, monthly or yearly aggregates">
                  <LineChart data={patientTrend} series={[{ key: "visits", label: "Total visits" }]} xAxisLabel="Reporting period" yAxisLabel="Visits" />
                </ChartCard>
                <ChartCard title="New vs returning patients" description="Visit split for the selected period">
                  <LineChart data={patientTrend} series={[
                    { key: "newPatients", label: "New patients", color: "var(--hms-chart-2)" },
                    { key: "returningPatients", label: "Returning patients", color: "var(--hms-chart-4)" },
                  ]} xAxisLabel="Reporting period" yAxisLabel="Patients" />
                </ChartCard>
                <ChartCard title="OP visits vs IP admissions" description="Outpatient and inpatient activity">
                  <LineChart data={patientTrend} series={[
                    { key: "opVisits", label: "OP visits", color: "var(--hms-chart-3)" },
                    { key: "ipAdmissions", label: "IP admissions", color: "var(--hms-chart-5)" },
                  ]} xAxisLabel="Reporting period" yAxisLabel="Visits" />
                </ChartCard>
                <ChartCard title="Visit mix" description="OP and IP activity in the selected date range">
                  <DonutChart data={[
                    { name: "OP visits", value: data.patients.summary.opVisits },
                    { name: "IP admissions", value: data.patients.summary.ipAdmissions },
                  ].filter((item) => item.value > 0)} />
                </ChartCard>
              </div>
              <DataTable
                title="Daily patient visits"
                description="Aggregate sample counts; no individual patient information"
                rows={data.patients.records.map((record) => ({ ...record, dateLabel: formatDate(record.date) }))}
                rowKey="date"
                emptyMessage="No patient visit data exists in this date range."
                columns={[
                  { key: "date", label: "Date", render: (row) => row.dateLabel, searchValue: (row) => row.date },
                  { key: "visits", label: "Total visits" },
                  { key: "newPatients", label: "New patients" },
                  { key: "returningPatients", label: "Returning patients" },
                ]}
              />
            </section>

            <section className="analytics-section">
              <SectionHeading icon={Stethoscope} title="Doctor analytics" description="Availability, specializations and sample workload totals" />
              <div className="analytics-kpi-row">
                <DetailStat label="Available doctors" value={data.doctors.availability.available ?? 0} icon={CheckCircle2} />
                <DetailStat label="Unavailable doctors" value={data.doctors.availability.unavailable ?? 0} icon={XCircle} />
                <DetailStat label="Doctors on leave" value={data.doctors.availability.onLeave ?? 0} icon={CalendarDays} />
                <DetailStat label="Sample doctor profiles" value={data.doctors.doctorRecordsCount} icon={Users} />
              </div>
              <div className="analytics-chart-grid">
                <ChartCard title="Doctors by specialization" description="Staffing count from the sample overview">
                  <BarChart data={data.doctors.specializations.map((item) => ({
                    ...item,
                    id: data.allDepartments.find((department) => department.name.toLowerCase() === item.name.toLowerCase())?.id,
                  }))} labelKey="name" valueKey="count" unit="doctors" onSelect={handleDepartmentSelect} selectedId={departmentId} />
                </ChartCard>
                <ChartCard title="Doctor availability" description="Availability totals">
                  <DonutChart data={[
                    { name: "Available", value: data.doctors.availability.available ?? 0 },
                    { name: "Unavailable", value: data.doctors.availability.unavailable ?? 0 },
                    { name: "On leave", value: data.doctors.availability.onLeave ?? 0 },
                  ]} />
                </ChartCard>
                <ChartCard title="Doctor consultations" description="Consultation totals for listed sample profiles">
                  <BarChart data={data.doctors.mostVisited} labelKey="name" valueKey="consultations" unit="consultations" />
                </ChartCard>
                <ChartCard title="Doctor appointments" description="Appointments by listed sample profile">
                  <BarChart data={data.doctors.mostAppointments} labelKey="name" valueKey="appointments" unit="appointments" />
                </ChartCard>
                <ChartCard title="Consultation activity trend" description="Hospital visit aggregates; a doctor-level timeline is not configured">
                  <LineChart data={patientTrend} series={[{ key: "visits", label: "Consultations" }]} xAxisLabel="Reporting period" yAxisLabel="Consultations" />
                </ChartCard>
              </div>
              <DataTable
                title="Doctor workload"
                description="Sample consultation and appointment totals"
                rows={data.doctors.doctors}
                rowKey="id"
                emptyMessage="No doctor workload records are available."
                columns={[
                  { key: "name", label: "Doctor" },
                  { key: "department", label: "Department" },
                  { key: "specialization", label: "Specialization" },
                  { key: "consultations", label: "Consultations" },
                  { key: "appointments", label: "Appointments" },
                  { key: "availability", label: "Availability" },
                ]}
              />
            </section>

            <section className="analytics-section">
              <SectionHeading icon={CalendarDays} title="Appointment analytics" description="Appointment status and date-based scheduling trends" />
              <div className="analytics-kpi-row">
                <DetailStat label="Total appointments" value={data.appointments.total} icon={CalendarDays} />
                <DetailStat label="Completed" value={data.appointments.completed} icon={CheckCircle2} />
                <DetailStat label="Upcoming" value={data.appointments.upcoming} icon={Clock3} />
                <DetailStat label="Cancelled" value={data.appointments.cancelled} icon={XCircle} />
                <DetailStat label="Missed" value={data.appointments.missed} icon={CalendarDays} />
              </div>
              <div className="analytics-chart-grid analytics-chart-grid-two">
                <ChartCard title="Appointment status distribution" description="Counts across the selected department filter">
                  <DonutChart data={filteredAppointments} />
                </ChartCard>
                <ChartCard title="Daily appointments" description="Appointments in the selected date range">
                  <LineChart data={data.appointments.trend} series={[{ key: "appointments", label: "Appointments" }]} xAxisLabel="Date" yAxisLabel="Appointments" />
                </ChartCard>
                <ChartCard title="Appointments by department" description="All configured departments">
                  <BarChart data={data.appointments.departmentAppointments} labelKey="name" valueKey="appointments" unit="appointments" onSelect={handleDepartmentSelect} selectedId={departmentId} />
                </ChartCard>
              </div>
            </section>

            <section className="analytics-section">
              <SectionHeading icon={Wallet} title="Revenue & billing" description="Revenue and payment metrics calculated only from the configured sample billing records." />
              <div className="analytics-stat-grid analytics-finance-grid">
                <StatCard label="Total revenue" value={data.revenue.totalRevenue} unit="currency" icon={CircleDollarSign} />
                <StatCard label="Today's revenue" value={data.revenue.todayRevenue} unit="currency" icon={Wallet} />
                <StatCard label="Monthly revenue" value={data.revenue.monthlyRevenue} unit="currency" icon={TrendingUp} />
                <StatCard label="Pending payments" value={data.revenue.pendingPayments} unit="currency" icon={Clock3} />
                <StatCard label="Paid invoices" value={data.revenue.paidInvoices} icon={CheckCircle2} />
                <StatCard label="Unpaid invoices" value={data.revenue.unpaidInvoices} icon={XCircle} />
                <StatCard label="Revenue in selected range" value={data.revenue.rangeRevenue} unit="currency" icon={CircleDollarSign} />
              </div>
              <div className="analytics-chart-grid">
                <ChartCard title="Revenue trend" description="Paid amounts over the selected date range">
                  <LineChart data={data.revenue.monthlyTrend} series={[{ key: "amount", label: "Paid revenue" }]} xAxisLabel="Month" yAxisLabel="Revenue (INR)" formatValue={CURRENCY} />
                </ChartCard>
                <ChartCard title="Department-wise revenue" description="Paid billing records grouped by department">
                  <BarChart data={data.revenue.departmentRevenue} labelKey="name" valueKey="value" unit="INR" formatValue={CURRENCY} />
                </ChartCard>
                <ChartCard title="Payment methods" description="Distribution of recorded paid amounts">
                  <DonutChart data={data.revenue.paymentMethods} valueKey="value" />
                </ChartCard>
              </div>
            </section>

            <section className="analytics-section">
              <SectionHeading icon={BedDouble} title="Hospital operations" description="Additional metrics supported by the configured sample fixtures." />
              <div className="analytics-chart-grid analytics-operations-grid">
                <ChartCard title="Bed occupancy" description={`${formatNumber(data.beds.totalBeds)} sample beds`}>
                  <div className="analytics-occupancy">
                    <div className="analytics-occupancy-ring" style={{ "--occupancy": `${Math.round(data.beds.occupiedBeds / data.beds.totalBeds * 100)}%` }}>
                      <strong>{Math.round(data.beds.occupiedBeds / data.beds.totalBeds * 100)}%</strong>
                      <small>occupied</small>
                    </div>
                    <div className="analytics-occupancy-details">
                      <DetailStat label="Occupied beds" value={data.beds.occupiedBeds} icon={BedDouble} />
                      <DetailStat label="Available beds" value={data.beds.availableBeds} icon={CheckCircle2} />
                    </div>
                  </div>
                </ChartCard>
                <ChartCard title="Laboratory tests" description={`${formatNumber(data.laboratory.totalTests)} tests in the sample summary`}>
                  <div className="analytics-operations-summary">
                    <DetailStat label="Today's tests" value={data.laboratory.todayTests} icon={FlaskConical} />
                    <DetailStat label="Completed" value={data.laboratory.completedTests} icon={CheckCircle2} />
                    <DetailStat label="Pending" value={data.laboratory.pendingTests} icon={Clock3} />
                  </div>
                  <DonutChart data={data.laboratory.testCategories} valueKey="count" />
                </ChartCard>
                <ChartCard title="Pharmacy & inventory" description="Sales and stock overview from sample records">
                  <div className="analytics-operations-summary">
                    <DetailStat label="Pharmacy sales" value={data.pharmacy.salesTotal} icon={Pill} formatter={CURRENCY} />
                    <DetailStat label="Stock keeping units" value={data.pharmacy.inventory.stockKeepingUnits} icon={PackageCheck} />
                    <DetailStat label="Low stock items" value={data.pharmacy.inventory.lowStockItems} icon={Clock3} />
                    <DetailStat label="Adequate stock" value={data.pharmacy.inventory.adequateStockItems} icon={CheckCircle2} />
                  </div>
                </ChartCard>
                <ChartCard title="Staff distribution" description="Role counts in the hospital sample overview">
                  <PieChart data={data.staffDistribution} />
                </ChartCard>
              </div>
            </section>

            {data.empty && (
              <div className="analytics-empty-state" role="status">
                <ChartEmptyState>No activity is recorded for this range and department. Select a wider range or another department.</ChartEmptyState>
              </div>
            )}
          </>
        )}
      </main>
      <footer className="analytics-footer">
        <span><Activity size={14} /> Stackenzo HMS Analytics</span>
        <span>Source: {sourceLabel}</span>
      </footer>
    </div>
  );
}
