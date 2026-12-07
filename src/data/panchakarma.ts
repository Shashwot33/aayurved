export const panchakarmaSource = "https://ccras.nic.in/wp-content/uploads/2024/07/AYURVEDA_The_Science_of_LifeDossier.pdf#page=80";

export const panchakarmaPractices = [
  { slug: "vamana", name: "Vamana", alternate: "Baman", summary: "A practitioner-supervised procedure that induces vomiting.", question: "Ask why it is being considered, what screening is needed, and what alternatives are available." },
  { slug: "virechana", name: "Virechana", alternate: "Birechan", summary: "A traditional procedure involving induced purgation.", question: "Ask how the practitioner assesses suitability, monitors hydration, and decides on follow-up care." },
  { slug: "basti", name: "Basti", alternate: "Vasti", summary: "A Panchakarma procedure involving a medicated enema.", question: "Ask which kind of Basti is meant. The name is also used for some external oil treatments." },
  { slug: "nasya", name: "Nasya", alternate: null, summary: "A traditional procedure involving administration through the nostrils.", question: "Ask the practitioner what preparation is proposed and which health conditions or medicines to mention." },
  { slug: "raktamokshana", name: "Raktamokshana", alternate: "Raktamokshan", summary: "A traditional bloodletting procedure described in some Panchakarma classifications.", question: "Ask about bleeding and infection risks, screening, and alternatives before considering it." },
] as const;
