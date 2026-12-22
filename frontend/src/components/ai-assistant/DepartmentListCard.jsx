import { MapPin } from "lucide-react";
import { HOSPITAL_CLIENT_ID } from "../../services/hospitalClient";
import { getDepartmentLocation } from "../../services/hospitalDataService";

export default function DepartmentListCard({ departments }) {
  return (
    <div className="hms-assistant-department-list">
      {departments.map((department) => {
        const location = getDepartmentLocation(department, HOSPITAL_CLIENT_ID);
        return (
          <article className="hms-assistant-department-card" key={department.id}>
            <strong>{department.name}</strong>
            <p>{department.description}</p>
            <span><MapPin size={13} /> {department.location}</span>
            {location && (
              <div className="hms-assistant-department-links">
                <a href={location.mapUrl} target="_blank" rel="noreferrer">View sample map</a>
                <a href={location.directionsUrl} target="_blank" rel="noreferrer">Directions</a>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
