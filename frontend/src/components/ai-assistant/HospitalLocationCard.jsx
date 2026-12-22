import { ExternalLink, MapPin, Navigation } from "lucide-react";

export default function HospitalLocationCard({ location }) {
  return (
    <article className="hms-assistant-location-card">
      <div className="hms-assistant-location-icon"><MapPin size={18} /></div>
      <div className="hms-assistant-location-content">
        <strong>{location.title}</strong>
        {location.subtitle && <span>{location.subtitle}</span>}
        <p>{location.address}</p>
        <small>{location.note}</small>
        <div className="hms-assistant-map-actions">
          <a href={location.mapUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={13} /> View map
          </a>
          <a href={location.directionsUrl} target="_blank" rel="noreferrer">
            <Navigation size={13} /> Directions
          </a>
        </div>
      </div>
    </article>
  );
}
