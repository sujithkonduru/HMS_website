import { Sparkles } from "lucide-react";
import DoctorCard from "./DoctorCard";
import DoctorAvailabilityCard from "./DoctorAvailabilityCard";
import DepartmentListCard from "./DepartmentListCard";
import HospitalLocationCard from "./HospitalLocationCard";

function renderCard(card, index, onAction) {
  if (card.type === "doctor") {
    return <DoctorCard key={`${card.doctor.id}-${index}`} doctor={card.doctor} onAction={onAction} />;
  }
  if (card.type === "doctor-list") {
    return (
      <div className="hms-assistant-card-group" key={`doctors-${index}`}>
        {card.title && <strong className="hms-assistant-card-title">{card.title}</strong>}
        {card.doctors.map((doctor) => (
          <DoctorCard key={doctor.id} doctor={doctor} onAction={onAction} />
        ))}
      </div>
    );
  }
  if (card.type === "availability-list") {
    return <DoctorAvailabilityCard key={`availability-${index}`} entries={card.entries} alternatives={card.alternatives} />;
  }
  if (card.type === "department-list") {
    return <DepartmentListCard key={`departments-${index}`} departments={card.departments} />;
  }
  if (card.type === "location") {
    return <HospitalLocationCard key={`location-${index}`} location={card.location} />;
  }
  return null;
}

export default function ChatMessage({ message, loading, onAction }) {
  return (
    <>
      <div className={`hms-chat-message-row ${message.role}${message.error ? " has-error" : ""}`}>
        {message.role === "assistant" && <span className="hms-message-avatar" aria-hidden="true"><Sparkles size={13} /></span>}
        <div className="hms-chat-bubble">
          <p>{message.content}</p>
          {message.mode && (
            <small>
              {message.mode === "live"
                ? "AI-assisted · no live records"
                : "Demo response · no live hospital records"}
            </small>
          )}
          {message.error && (
            <button className="hms-chat-retry" type="button" onClick={() => onAction("retry", message.retryText)} disabled={loading}>
              Try again
            </button>
          )}
        </div>
      </div>
      {message.role === "assistant" && message.cards?.length > 0 && (
        <div className="hms-assistant-result-cards">
          {message.cards.map((card, index) => renderCard(card, index, onAction))}
        </div>
      )}
    </>
  );
}
