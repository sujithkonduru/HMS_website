import { CalendarDays, UserRound } from "lucide-react";

export default function DoctorCard({ doctor, onAction }) {
  return (
    <article className="hms-assistant-doctor-card">
      <span
        className="hms-assistant-doctor-avatar"
        style={{ "--doctor-avatar": doctor.avatarColor }}
        aria-hidden="true"
      >
        <UserRound size={18} />
      </span>
      <div className="hms-assistant-doctor-details">
        <strong>{doctor.name}</strong>
        <span>{doctor.specialization}</span>
        <small>{doctor.qualification} · {doctor.experienceYears} years' experience</small>
        <p>{doctor.profileSummary}</p>
        <button
          type="button"
          onClick={() => onAction(`Check availability for ${doctor.name}`)}
        >
          <CalendarDays size={14} />
          Check availability
        </button>
      </div>
      <span className="hms-assistant-demo-tag">Sample profile</span>
    </article>
  );
}
