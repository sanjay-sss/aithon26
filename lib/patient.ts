// The one demo patient and caregiver. SYNTHETIC: fictional person, no real data.

export const PATIENT = {
  name: "Palanisamy K",
  age: 68,
  sex: "Male",
  blood_group: "B+",
  known_conditions: ["Ischemic stroke (Aug 2026)", "Hypertension", "Type 2 diabetes"],
  emergency_contact: { name: "Priya P (daughter)", phone: "+91 90000 00000" },
  synthetic: true,
} as const;

export const CAREGIVER = {
  name: "Lakshmi R",
  relation: "Daughter",
} as const;
