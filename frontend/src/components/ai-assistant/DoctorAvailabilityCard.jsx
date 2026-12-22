import { CalendarDays, Clock3 } from "lucide-react";
import { formatConsultationTime, formatScheduleDate } from "../../services/doctorAvailabilityService";

function AvailabilityEntry({ entry }) {
  const available = entry.status === "available";
  return (
    <article className={`hms-assistant-availability-entry${available ? " is-available" : " is-unavailable"}`}>
      <div className="hms-assistant-availability-heading">
        <strong>{entry.doctor?.name || "Doctor schedule"}</strong>
        <span>{formatScheduleDate(entry.date)}</span>
      </div>
      {entry.reason && <p>{entry.reason}</p>}
      {entry.startTime && (
        <p className="hms-assistant-hours">
          <Clock3 size={13} />
          {formatConsultationTime(entry.startTime)}–{formatConsultationTime(entry.endTime)}
        </p>
      )}
      {available && (
        <div className="hms-assistant-slot-list">
          {entry.availableSlots?.length
            ? entry.availableSlots.map((slot) => <span key={slot}>{formatConsultationTime(slot)}</span>)
            : <small>No open sample slots listed.</small>}
        </div>
      )}
      <small className="hms-assistant-demo-tag">Sample schedule · not a booking</small>
    </article>
  );
}

export default function DoctorAvailabilityCard({ entries = [], alternatives = [] }) {
  return (
    <div className="hms-assistant-availability-list">
      {entries.map((entry, index) => (
        <AvailabilityEntry key={`${entry.doctor?.id || "schedule"}-${entry.date}-${index}`} entry={entry} />
      ))}
      {alternatives.length > 0 && (
        <div className="hms-assistant-alternatives">
          <strong><CalendarDays size={14} /> Other sample options</strong>
          {alternatives.map((entry) => (
            <AvailabilityEntry key={`${entry.doctor.id}-${entry.date}`} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
