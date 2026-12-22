import { HOSPITAL_CLIENT_ID } from "./hospitalClient";
import {
  findDoctorByMention,
  getAppointmentGuidance,
  getDepartmentLocation,
  getDepartments,
  getDoctorById,
  getDoctors,
  getDoctorsBySpecialization,
  getFacilities,
  getFAQs,
  getHospitalDetails,
  formatHospitalAddress,
  getHospitalLocation,
  getMapLinks,
} from "./hospitalDataService";
import {
  checkDoctorAvailability,
  formatConsultationTime,
  formatScheduleDate,
  getDoctorScheduleSummary,
  getDoctorsAvailableOnDate,
  getNextAvailableSlot,
  resolveRequestedDate,
} from "./doctorAvailabilityService";
import {
  getRecommendedSpecialization,
  isEmergencyConcern,
  isSymptomNavigationQuestion,
} from "./doctorRecommendationService";

function normalize(text) {
  return String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function matchesKeyword(text, keyword) {
  const normalizedText = normalize(text);
  const normalizedKeyword = normalize(keyword);
  return normalizedKeyword.length < 3
    ? new RegExp(`\\b${normalizedKeyword}\\b`, "i").test(normalizedText)
    : normalizedText.includes(normalizedKeyword);
}

function findDepartment(query, clientId) {
  const text = normalize(query);
  const aliases = {
    "general-medicine": ["general medicine", "general physician", "general doctor"],
    cardiology: ["cardiology", "cardiologist", "heart department"],
    dermatology: ["dermatology", "dermatologist", "skin department"],
    orthopedics: ["orthopedics", "orthopedic", "ortho"],
    pediatrics: ["pediatrics", "pediatrician", "paediatrician", "child department"],
    "obstetrics-gynecology": ["obstetrics", "gynecology", "gynaecology", "gynecologist"],
    ophthalmology: ["ophthalmology", "ophthalmologist", "eye department"],
    ent: ["ear nose throat", "ent department", "ent"],
    neurology: ["neurology", "neurologist"],
    dentistry: ["dentistry", "dentist", "dental department"],
  };
  return getDepartments(clientId).find((department) => {
    const candidates = [department.name, department.id, ...(aliases[department.id] ?? [])];
    return candidates.some((candidate) => {
      const normalizedCandidate = normalize(candidate);
      return normalizedCandidate.length < 3
        ? new RegExp(`\\b${normalizedCandidate}\\b`, "i").test(text)
        : text.includes(normalizedCandidate);
    });
  }) ?? null;
}

function findFacility(query, clientId) {
  const aliases = {
    emergency: ["emergency", "emergency department", "casualty"],
    pharmacy: ["pharmacy", "medicine counter", "chemist"],
    laboratory: ["laboratory", "lab", "diagnostic test"],
    radiology: ["radiology", "imaging", "x-ray", "scan"],
    billing: ["billing desk", "billing counter"],
    insurance: ["insurance", "cashless", "claim desk"],
    admissions: ["admission", "admissions desk", "inpatient admission"],
    "inpatient-wards": ["ward", "inpatient ward", "hospital room"],
  };
  return getFacilities(clientId).find((facility) =>
    [facility.name, facility.id, ...(aliases[facility.id] ?? [])]
      .some((keyword) => matchesKeyword(query, keyword))
  ) ?? null;
}

function formatDoctors(doctors) {
  if (!doctors.length) return "No doctor profiles are configured for this selection.";
  return `I found ${doctors.length} fictional sample doctor${doctors.length === 1 ? "" : "s"}. See the profile cards below.`;
}

function doctorCard(doctor) {
  return { type: "doctor", doctor };
}

function doctorListCard(doctors, title) {
  return { type: "doctor-list", doctors, title };
}

function departmentCard(departments) {
  return { type: "department-list", departments };
}

function locationCard(location) {
  return location ? { type: "location", location } : null;
}

function formatAvailability(result) {
  if (!result.doctor) return result.reason;
  if (result.status === "unknown") {
    return `Availability for ${result.doctor.name} on ${formatScheduleDate(result.date)} is not configured, so I can't confirm whether a session is available.`;
  }
  if (result.status !== "available") {
    return `${result.doctor.name} is not shown as available on ${formatScheduleDate(result.date)} in the sample schedule. ${result.reason}`;
  }
  const hours = result.startTime
    ? `Scheduled hours are ${formatConsultationTime(result.startTime)}–${formatConsultationTime(result.endTime)}`
    : "The sample schedule has no session hours listed";
  const available = result.availableSlots.length
    ? `Sample open slots: ${result.availableSlots.map(formatConsultationTime).join(", ")}.`
    : "No sample open slots remain for that time period.";
  return `${result.doctor.name} has a sample session on ${formatScheduleDate(result.date)}. ${hours}. ${available}`;
}

function getSpecializationFromContext(query, context) {
  return getRecommendedSpecialization(query) ?? context?.specialization ?? null;
}

function getFollowUpContext(messages) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === "assistant" && messages[index]?.context) {
      return messages[index].context;
    }
  }
  return null;
}

function hasAvailabilityIntent(query) {
  return /\b(available|availability|free slots?|open slots?|schedule|session|appointment slots?|when can i see|doctor timings?)\b/i.test(query);
}

function isAppointmentRecordsRequest(query) {
  const normalized = normalize(query);
  const asksForResults = /\b(show|list|find|any|how many|count|status|today|tomorrow|upcoming|my)\b/i.test(normalized);
  const asksForGuidance = /\b(how do i|how can i|where can i|steps to|help me|book|schedule|make an appointment)\b/i.test(normalized);
  return /\bappointment(s)?\b/i.test(normalized) && asksForResults && !asksForGuidance && !hasAvailabilityIntent(query);
}

function isProtectedRecordRequest(query) {
  const normalized = normalize(query);
  const asksForValues = /\b(how many|count|show|list|find|status|balance|pending|registered|records?|patient data|patient list)\b/i.test(normalized);
  const asksForGuidance = /\b(how do i|how can i|where can i|steps to|help me|generate|create|prepare|run a report)\b/i.test(normalized) &&
    !/\b(how many|count|registered)\b/i.test(normalized);
  const protectedDomain = /\b(patient|patients|billing report|payments?|invoices?|inventory stock|admissions records?)\b/i.test(normalized);
  return protectedDomain && asksForValues && !asksForGuidance;
}

function dataUnavailableAnswer(query) {
  if (/\b(patient|patients)\b/i.test(query)) {
    return "I can't access patient records or registration counts. No patient records are included in this demo, and no authorized patient-record API is connected.";
  }
  if (/\b(payment|payments|billing|invoice)\b/i.test(query)) {
    return "I can't access live bills, balances, payment status or billing reports. No financial records or authorized billing API are connected.";
  }
  if (/\binventory\b/i.test(query)) {
    return "Inventory records are not configured for this assistant. I can't provide stock counts or claim access to live inventory.";
  }
  return "I can't access appointment records. No patient appointments are included in this demo, and no authorized appointment API is connected.";
}

function doctorAvailabilityAnswer(doctor, date, period, clientId) {
  if (!date) {
    const schedule = getDoctorScheduleSummary(doctor.id, clientId);
    if (!schedule.length) {
      return {
        answer: `No sample schedule is configured for ${doctor.name}.`,
        cards: [doctorCard(doctor)],
        context: { doctorId: doctor.id },
      };
    }
    const summary = schedule.map((item) =>
      `${item.days.join(", ")} ${formatConsultationTime(item.startTime)}–${formatConsultationTime(item.endTime)}`
    ).join("; ");
    return {
      answer: `${doctor.name}'s fictional sample weekly sessions: ${summary}. Ask about a specific date (for example, “Is ${doctor.name} available tomorrow?”) to check date-specific sample slots.`,
      cards: [doctorCard(doctor)],
      context: { doctorId: doctor.id, specialization: doctor.specialization },
    };
  }

  const availability = checkDoctorAvailability(doctor.id, date, { period, clientId });
  const alternatives = availability.status !== "available" || !availability.availableSlots.length
    ? getDoctorsBySpecialization(doctor.specialization, clientId)
      .filter((candidate) => candidate.id !== doctor.id)
      .map((candidate) => {
        const sameDate = checkDoctorAvailability(candidate.id, date, { period, clientId });
        if (sameDate.status === "available" && sameDate.availableSlots.length) return sameDate;
        return getNextAvailableSlot(candidate.id, { period, clientId, fromDate: date });
      })
      .filter(Boolean)
      .slice(0, 3)
    : [];
  return {
    answer: formatAvailability(availability),
    cards: [
      {
        type: "availability-list",
        entries: [availability],
        alternatives,
      },
    ],
    context: { doctorId: doctor.id, specialization: doctor.specialization, date },
  };
}

function getPeriod(query) {
  if (/\b(morning|a\.m\.|before noon)\b/i.test(query)) return "morning";
  if (/\b(afternoon|after lunch)\b/i.test(query)) return "afternoon";
  if (/\b(evening|night|p\.m\.)\b/i.test(query)) return "evening";
  return null;
}

function answerAvailability(query, context, clientId, date) {
  const specialization = getSpecializationFromContext(query, context);
  const period = getPeriod(query);
  const doctor = findDoctorByMention(query, clientId) ??
    (date && context?.doctorId ? getDoctorById(context.doctorId, clientId) : null);

  if (!date) {
    const doctors = doctor
      ? [doctor]
      : specialization
        ? getDoctorsBySpecialization(specialization, clientId)
        : [];
    return {
      answer: doctors.length
        ? `Which date should I check for ${doctors.length === 1 ? doctors[0].name : `the ${specialization} doctors`}? I can show sample schedule availability, but cannot book appointments.`
        : "Which date would you like me to check, and do you have a department or doctor in mind? I can show configured sample schedules only; this does not book an appointment.",
      cards: doctors.length ? [doctorListCard(doctors, "Sample doctor profiles")] : [],
      context: doctor
        ? { doctorId: doctor.id, specialization: doctor.specialization }
        : specialization ? { specialization } : context,
    };
  }

  let doctors = doctor
    ? [doctor]
    : specialization
      ? getDoctorsBySpecialization(specialization, clientId)
      : getDoctors(clientId);
  if (!doctors.length) {
    return {
      answer: specialization
        ? `No sample doctors are configured for ${specialization}. I can't confirm real appointments or availability.`
        : "No sample doctor schedules are configured for that request.",
      cards: [],
      context: { specialization, date },
    };
  }

  const allResults = doctors.map((item) =>
    checkDoctorAvailability(item.id, date, { period, clientId })
  );
  const entries = getDoctorsAvailableOnDate(doctors, date, { period, clientId })
    .filter((result) => result.availableSlots.length);
  const unavailable = allResults.filter((result) => result.status !== "available");
  const noOpenSlots = allResults.filter(
    (result) => result.status === "available" && !result.availableSlots.length
  );
  const visibleEntries = doctor
    ? [allResults[0]]
    : entries.length
      ? entries
      : noOpenSlots.length
        ? noOpenSlots
        : allResults.slice(0, 6);
  let answer;
  if (doctor) {
    answer = formatAvailability(visibleEntries[0]);
  } else if (entries.length) {
    const shown = entries.slice(0, 6);
    answer = `${shown.length} sample doctor${shown.length === 1 ? "" : "s"} have sessions on ${formatScheduleDate(date)}${period ? ` in the ${period}` : ""}: ${shown.map((entry) => entry.doctor.name).join(", ")}. No appointments are booked by this assistant.`;
  } else if (unavailable.some((entry) => entry.status === "unknown")) {
    answer = "Availability for that date is outside the configured sample schedule range. I can't confirm actual doctor availability.";
  } else if (noOpenSlots.length) {
    answer = `Sample sessions exist on ${formatScheduleDate(date)}, but no matching open slots remain${period ? ` in the ${period}` : ""}. This does not indicate real-world availability.`;
  } else {
    answer = `No sample doctor sessions are listed for ${formatScheduleDate(date)}${period ? ` in the ${period}` : ""}. This does not indicate real-world availability.`;
  }

  return {
    answer,
    cards: [{
      type: "availability-list",
      entries: visibleEntries.slice(0, 6),
      alternatives: [],
    }],
    context: { doctorId: doctor?.id ?? null, specialization, date },
  };
}

function findFaq(query, clientId) {
  return getFAQs(clientId).find((faq) =>
    faq.keywords.some((keyword) => matchesKeyword(query, keyword))
  ) ?? null;
}

function getDataUnavailable(clientId, query) {
  if (getHospitalDetails(clientId)) return null;
  const domainQuestion = /\b(hospital|doctors?|departments?|clinic|pharmacy|laboratory|lab|facilities|schedule|availability|address|map|appointments?|patients?|billing|payments?|invoices?|inventory)\b/i.test(query);
  if (!domainQuestion) return null;
  return {
    answer: `No hospital demo data is configured for client “${clientId}”. I won't use another client's sample data or guess hospital information.`,
    cards: [],
    mode: "demo",
  };
}

export function answerHospitalQuestion(query, messages = [], clientId = HOSPITAL_CLIENT_ID, now = new Date()) {
  const cleanQuery = query.trim();
  const normalized = normalize(cleanQuery);
  if (!normalized) return null;

  if (isEmergencyConcern(cleanQuery)) {
    return {
      answer: "This may need urgent medical attention. I cannot assess symptoms or diagnose. Call your local emergency services or go to the nearest emergency department now; do not wait for a routine appointment or a chatbot response.",
      cards: [],
      mode: "demo",
      context: null,
    };
  }

  const configuredClient = getDataUnavailable(clientId, cleanQuery);
  if (configuredClient) return configuredClient;

  if (isProtectedRecordRequest(cleanQuery) || isAppointmentRecordsRequest(cleanQuery)) {
    return { answer: dataUnavailableAnswer(cleanQuery), cards: [], mode: "demo" };
  }

  const context = getFollowUpContext(messages);
  const requestedDate = resolveRequestedDate(cleanQuery, now, clientId);
  const explicitDoctor = findDoctorByMention(cleanQuery, clientId);
  const contextDoctor = context?.doctorId ? getDoctorById(context.doctorId, clientId) : null;
  const doctor = explicitDoctor ?? (requestedDate ? contextDoctor : null);

  if (requestedDate && /\b(holiday|closed|open|working hours)\b/i.test(cleanQuery)) {
    const hospital = getHospitalDetails(clientId);
    const holiday = hospital.holidayDates.find((item) => item.date === requestedDate);
    return {
      answer: holiday
        ? `${formatScheduleDate(requestedDate)} is listed as “${holiday.name}” in the fictional demo calendar.`
        : `No demo holiday is listed for ${formatScheduleDate(requestedDate)}. Regular sample hospital hours still need to be verified; this is not a real-time status.`,
      cards: [],
      mode: "demo",
    };
  }

  if (hasAvailabilityIntent(cleanQuery) || (requestedDate && (doctor || context?.specialization))) {
    return answerAvailability(cleanQuery, context, clientId, requestedDate);
  }

  if (doctor) {
    return doctorAvailabilityAnswer(doctor, null, null, clientId);
  }

  const recommendation = getRecommendedSpecialization(cleanQuery);
  const departmentLocationRequest =
    /\b(where|location|map|directions|floor|block)\b/i.test(cleanQuery) &&
    /\bdepartment\b/i.test(cleanQuery);
  if (recommendation && (
    isSymptomNavigationQuestion(cleanQuery) ||
    /\b(doctor|specialist|which department|who should|recommend|see a|visit a|consult)\b/i.test(cleanQuery)
  ) && !departmentLocationRequest) {
    const doctors = getDoctorsBySpecialization(recommendation, clientId);
    return {
      answer: doctors.length
        ? `For general navigation, you could contact the ${recommendation} department. This is not a diagnosis or treatment advice. The available profiles below are fictional demo data.`
        : `For general navigation, you could contact the ${recommendation} department. This is not a diagnosis or treatment advice. No matching sample profiles are configured.`,
      cards: doctors.length ? [doctorListCard(doctors, `${recommendation} · sample profiles`)] : [],
      context: { specialization: recommendation },
      mode: "demo",
    };
  }

  const department = findDepartment(cleanQuery, clientId);
  if (department && /\b(where|location|find|map|direction|department|departments|floor|block)\b/i.test(cleanQuery)) {
    const location = getDepartmentLocation(department, clientId);
    return {
      answer: `${department.name}: ${department.description} Sample location: ${department.location}.`,
      cards: [
        departmentCard([department]),
        ...(locationCard(location) ? [locationCard(location)] : []),
      ],
      mode: "demo",
    };
  }

  if (/\b(list|what|which|all|show|available)\b/i.test(cleanQuery) && /\bdepartments?\b/i.test(cleanQuery)) {
    const departments = getDepartments(clientId);
    return {
      answer: `The demo hospital has ${departments.length} configured departments. Select one for its sample location.`,
      cards: [departmentCard(departments)],
      mode: "demo",
    };
  }

  if (/\b(how many|count|number of)\b/i.test(cleanQuery) && /\bdepartments?\b/i.test(cleanQuery)) {
    return {
      answer: `There are ${getDepartments(clientId).length} departments in the fictional demo dataset.`,
      cards: [],
      mode: "demo",
    };
  }

  if (/\b(how many|count|number of)\b/i.test(cleanQuery) && /\bdoctors?\b/i.test(cleanQuery)) {
    const doctors = getDoctors(clientId);
    return {
      answer: `There are ${doctors.length} fictional doctor profiles in the demo dataset. This is not a real staff count.`,
      cards: [doctorListCard(doctors, "Sample doctor profiles")],
      context: { type: "doctor-list" },
      mode: "demo",
    };
  }

  if (/\b(how many|count|number of)\b/i.test(cleanQuery) && /\bfacilities\b/i.test(cleanQuery)) {
    return {
      answer: `There are ${getFacilities(clientId).length} facilities in the fictional demo dataset.`,
      cards: [],
      mode: "demo",
    };
  }

  if (/\b(list|what|which|all|show|available)\b/i.test(cleanQuery) && /\bfacilities\b/i.test(cleanQuery)) {
    const hospital = getHospitalDetails(clientId);
    const cards = getFacilities(clientId).map((facility) => {
      const links = getMapLinks(`${facility.name}, ${facility.location}, ${hospital.name}, ${hospital.mapQuery}`, clientId);
      return {
        type: "location",
        location: {
          title: facility.name,
          subtitle: `${facility.location} · ${facility.hours}`,
          address: formatHospitalAddress(hospital),
          mapUrl: links.mapUrl,
          directionsUrl: links.directionsUrl,
          note: "Fictional sample facility. Map links point to the sample hospital address; indoor directions are not configured.",
          isDemo: true,
        },
      };
    });
    return {
      answer: `The demo dataset lists ${cards.length} sample facilities. All locations and hours are fictional.`,
      cards,
      mode: "demo",
    };
  }

  const facility = findFacility(cleanQuery, clientId);
  const howToQuery = /\b(how do i|how can i|steps to|generate|create|prepare|run a report)\b/i.test(cleanQuery);
  if (facility && !howToQuery && /\b(where|location|find|map|direction|hours|open|facility|pharmacy|lab|laboratory|billing|insurance|admission|ward|emergency|radiology|imaging)\b/i.test(cleanQuery)) {
    const hospital = getHospitalDetails(clientId);
    const location = getMapLinks(`${facility.name}, ${facility.location}, ${hospital.name}, ${hospital.mapQuery}`, clientId);
    const card = location && {
      title: facility.name,
      subtitle: facility.location,
      address: formatHospitalAddress(hospital),
      mapUrl: location.mapUrl,
      directionsUrl: location.directionsUrl,
      note: "Map links point to the fictional sample hospital address. Indoor directions are not configured.",
      isDemo: true,
    };
    return {
      answer: `${facility.name} is listed at ${facility.location}; sample hours: ${facility.hours}. ${facility.id === "emergency" ? "For a real emergency, contact local emergency services." : ""}`,
      cards: card ? [{ type: "location", location: card }] : [],
      mode: "demo",
    };
  }

  if (/\b(doctors?|physicians?|specialists?)\b/i.test(cleanQuery) && /\b(list|who|show|available|profiles?|information|find|meet)\b/i.test(cleanQuery)) {
    const doctors = recommendation
      ? getDoctorsBySpecialization(recommendation, clientId)
      : getDoctors(clientId);
    return {
      answer: formatDoctors(doctors),
      cards: doctors.length ? [doctorListCard(doctors, "Sample doctor profiles")] : [],
      context: recommendation ? { specialization: recommendation } : { type: "doctor-list" },
      mode: "demo",
    };
  }

  if (/\b(hospital|address|location|map|directions|phone number|contact|email|website|working hours|opening hours|open today)\b/i.test(cleanQuery)) {
    const hospital = getHospitalDetails(clientId);
    const location = getHospitalLocation(clientId);
    if (/\b(map|directions|where|address|location)\b/i.test(cleanQuery)) {
      return {
        answer: `${hospital.name} · ${hospital.tagline}. Sample address: ${location.address}.`,
        cards: location ? [{ type: "location", location }] : [],
        mode: "demo",
      };
    }
    if (/\b(phone|contact|email|website)\b/i.test(cleanQuery)) {
      return {
        answer: `Fictional sample contact details: phone ${hospital.contact.phone}; email ${hospital.contact.email}; website ${hospital.contact.website}. Do not use these demo details to contact a real hospital.`,
        cards: [],
        mode: "demo",
      };
    }
    if (/\b(hours|open today|opening)\b/i.test(cleanQuery)) {
      const hours = hospital.workingHours.map((item) =>
        `${item.days.join(", ")} ${formatConsultationTime(item.startTime)}–${formatConsultationTime(item.endTime)}`
      ).join("; ");
      return { answer: `Sample hospital hours: ${hours}. Please verify real-world hours with the hospital.`, cards: [], mode: "demo" };
    }
    return { answer: `${hospital.name}: ${hospital.tagline}. ${hospital.dataNotice}`, cards: [], mode: "demo" };
  }

  if (/\bbilling report\b/i.test(cleanQuery) && /\b(how do i|how can i|generate|create|prepare|run)\b/i.test(cleanQuery)) {
    return {
      answer: "In an operational HMS, use Billing → Reports, choose an authorized date range and report type, then review the results before exporting. This landing-page demo has no billing module or financial records, so I can't generate or display a real report.",
      cards: [],
      mode: "demo",
    };
  }

  const faq = findFaq(cleanQuery, clientId);
  if (faq) return { answer: faq.answer, cards: [], mode: "demo" };

  const appointmentGuidance = getAppointmentGuidance(clientId);
  if (
    /\b(book|booking|schedule|make).{0,35}\bappointment\b|\bappointment\b.{0,35}\b(book|booking|schedule|make)\b/i.test(cleanQuery) ||
    /\b(help(?: me)? with appointments?|appointment process|appointment booking)\b/i.test(cleanQuery)
  ) {
    if (!appointmentGuidance) {
      return {
        answer: `Appointment guidance is not configured for client “${clientId}”. I can't use another client's sample instructions or claim that a booking was made.`,
        cards: [],
        mode: "demo",
      };
    }
    return {
      answer: `${appointmentGuidance.bookingGuidance.join(" ")} ${appointmentGuidance.note}`,
      cards: [],
      mode: "demo",
    };
  }

  const hospitalDataQuestion = /\b(hospital|doctors?|departments?|clinic|pharmacy|laboratory|lab|facilities|schedule|availability|address|map|billing desk|admissions desk)\b/i.test(cleanQuery);
  const workflowQuestion = /\b(how do i|how can i|where can i|help me|steps to|guide me|explain|show me how)\b/i.test(cleanQuery);
  if (hospitalDataQuestion && !workflowQuestion) {
    return {
      answer: "That detail is not included in the configured demo dataset. I can't verify real hospital operations or invent records; please check with the hospital or an authorized HMS module.",
      cards: [],
      mode: "demo",
    };
  }

  if (context?.type === "doctor-list" && /\b(more|other|again)\b/i.test(cleanQuery)) {
    const doctors = getDoctors(clientId);
    return {
      answer: formatDoctors(doctors),
      cards: [doctorListCard(doctors, "Sample doctor profiles")],
      context,
      mode: "demo",
    };
  }

  return null;
}
