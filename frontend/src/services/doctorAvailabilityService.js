import schedules from "../data/doctorSchedules.json";
import { HOSPITAL_CLIENT_ID } from "./hospitalClient";
import { getHospitalDetails, getDoctorById } from "./hospitalDataService";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const WEEKDAY_ALIASES = {
  monday: "Monday",
  mon: "Monday",
  somavaram: "Monday",
  సోమవారం: "Monday",
  tuesday: "Tuesday",
  tue: "Tuesday",
  tues: "Tuesday",
  mangalavaram: "Tuesday",
  మంగళవారం: "Tuesday",
  wednesday: "Wednesday",
  wed: "Wednesday",
  budhavaram: "Wednesday",
  బుధవారం: "Wednesday",
  thursday: "Thursday",
  thu: "Thursday",
  thur: "Thursday",
  thurs: "Thursday",
  guruvaaram: "Thursday",
  గురువారం: "Thursday",
  friday: "Friday",
  fri: "Friday",
  shukravaram: "Friday",
  శుక్రవారం: "Friday",
  saturday: "Saturday",
  sat: "Saturday",
  sanivaram: "Saturday",
  శనివారం: "Saturday",
  sunday: "Sunday",
  sun: "Sunday",
  aadivaram: "Sunday",
  ఆదివారం: "Sunday",
};

const MONTHS = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function dateParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function hospitalToday(now, clientId) {
  const hospital = getHospitalDetails(clientId);
  if (!hospital) return null;
  const parts = dateParts(now, hospital.timeZone);
  return new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
}

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function validDate(year, month, day) {
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
    ? date
    : null;
}

export function resolveRequestedDate(query, now = new Date(), clientId) {
  const text = String(query).toLowerCase();
  const today = hospitalToday(now, clientId);
  if (!today) return null;

  if (/\b(today|tonight|ivala|eeroju|ee roju)\b/i.test(text) || /ఈ\s*రోజు/u.test(text)) return toISODate(today);
  if (/\b(tomorrow|repu|next day)\b/i.test(text) || /రేపు/u.test(text)) {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toISODate(tomorrow);
  }

  const isoMatch = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const date = validDate(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return date ? toISODate(date) : null;
  }

  const numericMatch = text.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](20\d{2}))?\b/);
  if (numericMatch) {
    let year = numericMatch[3] ? Number(numericMatch[3]) : today.getFullYear();
    const first = Number(numericMatch[1]);
    const second = Number(numericMatch[2]);
    const month = second > 12 ? first : second;
    const day = second > 12 ? second : first;
    let date = validDate(year, month - 1, day);
    if (!date) return null;
    if (!numericMatch[3] && date < today) {
      year += 1;
      date = validDate(year, month - 1, day);
    }
    return date ? toISODate(date) : null;
  }

  const monthNames = Object.keys(MONTHS).join("|");
  const dayMonth = text.match(new RegExp(`\\b(\\d{1,2})\\s+(${monthNames})(?:\\s+(20\\d{2}))?\\b`, "i"));
  const monthDay = text.match(new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:,?\\s+(20\\d{2}))?\\b`, "i"));
  const monthMatch = dayMonth ?? monthDay;
  if (monthMatch) {
    const day = Number(dayMonth ? monthMatch[1] : monthMatch[2]);
    const month = MONTHS[(dayMonth ? monthMatch[2] : monthMatch[1]).toLowerCase()];
    let year = Number(monthMatch[3] || today.getFullYear());
    let date = validDate(year, month, day);
    if (!date) return null;
    if (!monthMatch[3] && date < today) {
      year += 1;
      date = validDate(year, month, day);
    }
    return date ? toISODate(date) : null;
  }

  const weekdayMatch = text.match(/\b(?:next\s+)?(monday|mon|somavaram|tuesday|tue|tues|mangalavaram|wednesday|wed|budhavaram|thursday|thu|thur|thurs|guruvaaram|friday|fri|shukravaram|saturday|sat|sanivaram|sunday|sun|aadivaram)\b/i) ??
    text.match(/(సోమవారం|మంగళవారం|బుధవారం|గురువారం|శుక్రవారం|శనివారం|ఆదివారం)/u);
  if (weekdayMatch) {
    const wantedDay = WEEKDAY_ALIASES[weekdayMatch[1].toLowerCase()];
    const diff = (WEEKDAYS.indexOf(wantedDay) - today.getDay() + 7) % 7;
    const nextDay = new Date(today);
    nextDay.setDate(nextDay.getDate() + (/\bnext\s+/i.test(text) && diff === 0 ? 7 : diff));
    return toISODate(nextDay);
  }

  return null;
}

export function formatScheduleDate(dateString) {
  if (!dateString) return "date not specified";
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatConsultationTime(time) {
  if (!time) return "";
  const [hour, minute] = time.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  const twelveHour = hour % 12 || 12;
  return `${twelveHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function matchesPeriod(time, period) {
  if (!period) return true;
  const hour = Number(time.split(":")[0]);
  if (period === "morning") return hour < 12;
  if (period === "afternoon") return hour >= 12 && hour < 17;
  return hour >= 17;
}

function findWeeklyShift(schedule, dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  return schedule.weeklySchedule.find((shift) => shift.days.includes(weekday)) ?? null;
}

export function getDoctorScheduleSummary(doctorId, clientId = HOSPITAL_CLIENT_ID) {
  const schedule = schedules.find(
    (item) => item.clientId === clientId && item.doctorId === doctorId
  );
  if (!schedule) return [];
  return schedule.weeklySchedule.map((shift) => ({
    days: shift.days,
    startTime: shift.startTime,
    endTime: shift.endTime,
    break: shift.break ?? null,
  }));
}

export function checkDoctorAvailability(doctorId, dateString, { period, clientId = HOSPITAL_CLIENT_ID, now = new Date() } = {}) {
  const doctor = getDoctorById(doctorId, clientId);
  const schedule = schedules.find(
    (item) => item.clientId === clientId && item.doctorId === doctorId
  );
  const hospital = getHospitalDetails(clientId);
  if (!doctor || !schedule || !hospital || !/^\d{4}-\d{2}-\d{2}$/.test(dateString ?? "")) {
    return { doctor, date: dateString ?? null, status: "unknown", reason: "Availability information is currently unavailable for this date." };
  }

  if (dateString < schedule.effectiveFrom || dateString > schedule.effectiveUntil) {
    return { doctor, date: dateString, status: "unknown", reason: "Availability information is currently unavailable for this date." };
  }

  const today = hospitalToday(now, clientId);
  if (today && dateString < toISODate(today)) {
    return { doctor, date: dateString, status: "unavailable", reason: "This date has passed; no current availability can be shown.", availableSlots: [], bookedSlots: [] };
  }

  const holiday = hospital.holidayDates.find((item) => item.date === dateString);
  if (holiday) {
    return { doctor, date: dateString, status: "unavailable", reason: holiday.name, availableSlots: [], bookedSlots: [] };
  }

  if (schedule.leaveDates.includes(dateString)) {
    return { doctor, date: dateString, status: "unavailable", reason: "Doctor is marked on leave in the sample schedule.", availableSlots: [], bookedSlots: [] };
  }

  const override = schedule.dateOverrides.find((item) => item.date === dateString);
  if (override && override.status !== "available") {
    return { doctor, date: dateString, status: "unavailable", reason: override.reason || "No consultation is scheduled for this date.", availableSlots: [], bookedSlots: [] };
  }

  const shift = findWeeklyShift(schedule, dateString);
  if (!shift && !override) {
    return { doctor, date: dateString, status: "unavailable", reason: "No consultation is scheduled for this weekday.", availableSlots: [], bookedSlots: [] };
  }

  const customSession = override && (
    Object.hasOwn(override, "slots") ||
    Object.hasOwn(override, "startTime") ||
    Object.hasOwn(override, "endTime")
  );
  const source = customSession ? override : shift;
  const bookedSlots = override?.bookedSlots ?? [];
  const unavailableSlots = override?.unavailableSlots ?? [];
  const isToday = today && dateString === toISODate(today);
  const currentParts = isToday ? dateParts(now, hospital.timeZone) : null;
  const currentMinutes = currentParts
    ? Number(currentParts.hour) * 60 + Number(currentParts.minute)
    : null;
  const slots = (source?.slots ?? []).filter(
    (slot) => !bookedSlots.includes(slot) &&
      !unavailableSlots.includes(slot) &&
      matchesPeriod(slot, period) &&
      (!isToday || Number(slot.slice(0, 2)) * 60 + Number(slot.slice(3, 5)) > currentMinutes)
  );
  const startTime = override?.startTime ?? shift?.startTime ?? null;
  const endTime = override?.endTime ?? shift?.endTime ?? null;

  return {
    doctor,
    date: dateString,
    status: "available",
    reason: "",
    startTime,
    endTime,
    break: shift?.break ?? null,
    bookedSlots,
    unavailableSlots,
    availableSlots: slots,
    period: period ?? null,
    isDemo: true,
  };
}

export function getAvailableSlots(doctorId, dateString, options) {
  const result = checkDoctorAvailability(doctorId, dateString, options);
  return result.status === "available" ? result.availableSlots : [];
}

export function getDoctorsAvailableOnDate(doctors, dateString, options = {}) {
  return doctors
    .map((doctor) => checkDoctorAvailability(doctor.id, dateString, options))
    .filter((result) => result.status === "available");
}

export function getNextAvailableSlot(doctorId, { now = new Date(), period, clientId = HOSPITAL_CLIENT_ID, daysAhead = 45, fromDate } = {}) {
  const startDate = fromDate && /^\d{4}-\d{2}-\d{2}$/.test(fromDate)
    ? validDate(Number(fromDate.slice(0, 4)), Number(fromDate.slice(5, 7)) - 1, Number(fromDate.slice(8, 10)))
    : hospitalToday(now, clientId);
  if (!startDate) return null;
  const today = hospitalToday(now, clientId);

  for (let offset = 0; offset <= daysAhead; offset += 1) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + offset);
    const dateString = toISODate(date);
    const result = checkDoctorAvailability(doctorId, dateString, { period, clientId });
    if (result.status !== "available") continue;

    const isToday = toISODate(date) === toISODate(today);
    const nowParts = isToday ? dateParts(now, getHospitalDetails(clientId).timeZone) : null;
    const currentMinutes = nowParts
      ? Number(nowParts.hour) * 60 + Number(nowParts.minute)
      : null;
    const slots = result.availableSlots.filter((slot) => {
      if (!isToday) return true;
      const [hour, minute] = slot.split(":").map(Number);
      return hour * 60 + minute > currentMinutes;
    });
    if (slots.length) return { ...result, availableSlots: slots };
  }
  return null;
}
