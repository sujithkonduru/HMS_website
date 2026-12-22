import {
  getDoctorsBySpecialization,
} from "./hospitalDataService";

const EMERGENCY_PATTERNS = [
  /\b(chest pain|chest tightness|severe chest pressure|heart attack|gundelo noppi|gunde noppi|chati noppi)\b|ఛాతీ నొప్పి|గుండె.*నొప్పి/i,
  /\b(breathing difficulty|difficulty breathing|trouble breathing|shortness of breath|cannot breathe|can't breathe|severe breathlessness|oopiri aadatam ledu|oopiri ibbandi)\b|శ్వాస తీసుకోవడం కష్టం|ఊపిరి.*ఆడకపోవడం/i,
  /\b(stroke|face droop|one[- ]sided weakness|sudden weakness|speech difficulty|sudden loss of vision|mukham vakr.*|matladaleka)\b|ముఖం.*వంకర|అకస్మాత్తుగా బలహీనత|మాట్లాడలేకపోవడం/i,
  /\b(fainted|fainting|unconscious|not waking|seizure|convulsion)\b|స్పృహ తప్పి|మూర్ఛ|ఫిట్స్/i,
  /\b(heavy bleeding during pregnancy|severe pregnancy bleeding|pregnancy.*severe pain)\b|గర్భం.*రక్తస్రావం|గర్భిణి.*తీవ్ర నొప్పి/i,
  /\b(severe abdominal pain|severe stomach pain|uncontrolled bleeding|severe allergic reaction|anaphylaxis|poisoning|major burn)\b|తీవ్రమైన కడుపు నొప్పి|ఆగని రక్తస్రావం/i,
];

const RECOMMENDATIONS = [
  {
    specialization: "Pediatrician",
    patterns: [/\b(child|children|kid|kids|baby|infant|pediatric|paediatric|pillala|papa|babu)\b|పిల్లలు|శిశువు/i],
  },
  {
    specialization: "Gynecologist",
    patterns: [/\b(pregnan|pregnancy|gynec|gynaec|period problem|menstrual|women'?s health|garbham)\b|గర్భం|స్త్రీల ఆరోగ్యం/i],
  },
  {
    specialization: "Cardiologist",
    patterns: [/\b(heart|cardiac|cardiology|palpitation|gunde|gundepotu)\b|గుండె/i],
  },
  {
    specialization: "Dermatologist",
    patterns: [/\b(skin|rash|itch|itching|acne|hair loss|dermatolog)\b|చర్మం/i],
  },
  {
    specialization: "Orthopedic",
    patterns: [/\b(bone|joint|knee|back pain|fracture|sprain|orthop|ortho|mokkalu|joint pain)\b|ఎముక|మోకాలు|కీళ్ల నొప్పి/i],
  },
  {
    specialization: "Ophthalmologist",
    patterns: [/\b(eye|eyes|vision|blurry vision|ophthalm|kannu|kallu)\b|కంటి|కళ్ళు/i],
  },
  {
    specialization: "ENT Specialist",
    patterns: [/\b(ear|nose|throat|sinus|ent specialist|ent doctor)\b|చెవి|ముక్కు|గొంతు/i],
  },
  {
    specialization: "Dentist",
    patterns: [/\b(tooth|teeth|dental|dentist|gum pain|pallu|panti)\b|పంటి|పళ్ళు/i],
  },
  {
    specialization: "Neurologist",
    patterns: [/\b(neurolog|migraine|numbness|tingling|nerve problem|neurological)\b/i],
  },
  {
    specialization: "General Physician",
    patterns: [/\b(fever|jvaram|cold|cough|flu|general physician|general doctor|body ache|body pain|headache|stomach ache|stomach pain|abdominal pain|nausea|vomiting|weakness|pain|ache|sick|unwell|dizzy|diarrhea|constipation)\b|జ్వరం|జలుబు|దగ్గు|తలనొప్పి|కడుపు నొప్పి|నొప్పి|బాగాలేదు/i],
  },
];

const SYMPTOM_PATTERNS = [
  /\b(fever|jvaram|cold|cough|flu|body ache|body pain|headache|stomach ache|stomach pain|abdominal pain|nausea|vomiting|weakness|pain|ache|sick|unwell|dizzy|diarrhea|constipation)\b|జ్వరం|జలుబు|దగ్గు|తలనొప్పి|కడుపు నొప్పి|నొప్పి|బాగాలేదు/i,
  /\b(skin|rash|itch|itching|acne|hair loss|bone|joint|knee|back pain|fracture|sprain)\b|చర్మం|ఎముక|మోకాలు/i,
  /\b(eye|eyes|vision|blurry vision|ear|nose|throat|sinus|tooth|teeth|gum pain|period problem|pregnan)\b|కంటి|కళ్ళు|చెవి|ముక్కు|గొంతు|పంటి|పళ్ళు|గర్భం/i,
  /\b(child|children|baby|infant|heart|cardiac|palpitation|neurolog|migraine|numbness|tingling)\b|పిల్లలు|శిశువు|గుండె/i,
];

export function isEmergencyConcern(query) {
  return EMERGENCY_PATTERNS.some((pattern) => pattern.test(query));
}

export function isSymptomNavigationQuestion(query) {
  return SYMPTOM_PATTERNS.some((pattern) => pattern.test(query));
}

export function getRecommendedSpecialization(query) {
  return RECOMMENDATIONS.find(({ patterns }) =>
    patterns.some((pattern) => pattern.test(query))
  )?.specialization ?? null;
}

export function recommendDoctor(query, clientId) {
  if (isEmergencyConcern(query)) {
    return {
      emergency: true,
      answer: "This may need urgent medical attention. I cannot assess symptoms or diagnose. Call your local emergency services or go to the nearest emergency department now; do not wait for a routine appointment or a chatbot response.",
    };
  }

  const specialization = getRecommendedSpecialization(query);
  if (!specialization) return null;

  const doctors = getDoctorsBySpecialization(specialization, clientId);
  return {
    emergency: false,
    specialization,
    doctors,
    answer: doctors.length
      ? `Based only on the concern you described, a ${specialization} is an appropriate department to contact. This is navigation guidance, not a diagnosis or treatment recommendation. The following profiles and schedules are fictional demo data.`
      : `Based only on the concern you described, a ${specialization} is an appropriate department to contact. This is navigation guidance, not a diagnosis or treatment recommendation. No ${specialization} profiles are configured for this demo hospital.`,
  };
}
