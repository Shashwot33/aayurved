import type { TreatmentPackage } from "@/types/services";

const practitionerReview =
  "Draft for review by the practitioner and clinic before publication.";

export const packageRecords = {
  shiroDhara: {
    slug: "shiro-dhara-seven-day",
    name: "Shiro-Dhara",
    type: "Package",
    duration: "7 days",
    price: "Rs. 8,500",
    variant: "7-Day Package",
    category: "Multi-Day Plans",
    image: "/images/packages/package1.jpg",
    imageAlt: "Illustrative image for the Shiro-Dhara package",
    hook: "A seven-day Shiro-Dhara plan.",
    shortDescription: "A seven-day Shiro-Dhara plan. Ask what is included in each visit and how they are scheduled.",
    homeDescription:
      "A seven-day Shiro-Dhara package. Please enquire for scheduling and for what each visit involves.",
    catalogDescription:
      "A seven-day Shiro-Dhara package. Please contact the centre for further details about the treatment plan.",
    summary:
      "Shiro-Dhara is offered at our centre as a seven-day package. The centre can share more details about how it is arranged on inquiry.",
    overview: [
      "This package is listed as a seven-day Shiro-Dhara plan. Shiro-Dhara is a traditional practice in which a steady stream of liquid is directed to the forehead; the centre has not published the schedule, liquid, or length of each visit.",
      `Ask the practitioner to explain what each day includes and whether rest days or preparation are expected. ${practitionerReview}`,
    ],
    whatItIs:
      "A seven-day package of Shiro-Dhara, with the schedule and session details confirmed directly with the centre. Shiro-Dhara traditionally involves directing a steady stream of liquid toward the forehead.",
    howItIsDone: [
      "Ask for the day-by-day schedule, liquid used, session duration, and preparation guidance.",
      "Discuss health history, scalp or skin sensitivity, and any difficulty lying in a supported position.",
      "At each visit, confirm the planned steps and consent before the session begins.",
      "Follow the practitioner's after-care guidance and report discomfort.",
    ],
    whyItIsDone:
      "Traditionally selected as a calming wellness practice. No benefit for a health condition is promised.",
    suitableFor:
      "People interested in a multi-day traditional wellness practice who have checked the schedule and personal precautions with a practitioner.",
    whatToExpect:
      "A series of visits over seven days; ask whether visits are consecutive and what is included in the quoted price.",
    goodToKnow:
      "Ask first if pregnant, sensitive to topical products, affected by scalp or eye concerns, or unable to lie back comfortably. Confirm the liquid ingredients and cancellation arrangements.",
    relatedSlugs: ["head-massage-shiro-dhara", "ayurvedic-massage"],
  },
  matraBasti: {
    slug: "matra-basti-one-week",
    name: "Matra Basti",
    type: "Package",
    duration: "One week",
    price: "Rs. 7,500",
    variant: "One Week",
    category: "Multi-Day Plans",
    image: "/images/packages/package2.jpg",
    imageAlt: "Illustrative image for the Matra Basti package",
    hook: "A one-week Matra Basti plan.",
    shortDescription: "A one-week Matra Basti plan. Ask a qualified practitioner about privacy and suitability.",
    homeDescription:
      "Matra Basti offered as a one-week plan. Please enquire for details on how the course is arranged.",
    catalogDescription:
      "A one-week Matra Basti plan. The centre can provide details about the treatment arrangements on inquiry.",
    summary:
      "Matra Basti is offered at our centre as a one-week package. The centre can share more details about how it is arranged on inquiry.",
    overview: [
      "This package is listed as a one-week Matra Basti plan. The term refers to a traditional practice, but the centre has not provided the exact procedure, products, schedule, or screening process for this particular offer.",
      `Because the procedure may involve intimate care, clear explanation, privacy, hygiene, and informed consent are essential. ${practitionerReview}`,
    ],
    whatItIs:
      "A one-week package listed as Matra Basti. The practitioner should explain exactly what the service involves before a booking is made.",
    howItIsDone: [
      "Request a private consultation and an explanation of the exact procedure and products.",
      "Ask about practitioner qualifications, hygiene, privacy, alternatives, and the daily schedule.",
      "Proceed only after screening and informed, voluntary consent.",
      "Follow the practitioner's after-care instructions and contact them about unexpected symptoms.",
    ],
    whyItIsDone:
      "Matra Basti is part of some Ayurvedic traditions. No specific health effect is promised by this listing.",
    suitableFor:
      "Suitability must be determined individually by a qualified practitioner after explaining the procedure and reviewing relevant history.",
    whatToExpect:
      "A one-week plan whose frequency, procedure, and duration should be confirmed directly before paying or booking.",
    goodToKnow:
      "Ask first if pregnant, experiencing gastrointestinal or pelvic concerns, recovering from surgery, or receiving medical care. Confirm privacy, hygiene, and stop/withdrawal procedures.",
    relatedSlugs: ["shiro-dhara-seven-day", "basti-tens-cupping-whole-body-steam"],
  },
  massageWithSaunaSteam: {
    slug: "ayurvedic-massage-sauna-steam",
    name: "Ayurvedic Massage + Sauna/Steam",
    type: "Combination",
    duration: "Not specified",
    price: "Rs. 1,700",
    category: "Combination Treatments",
    image: "/images/packages/package3.jpg",
    imageAlt: "Illustrative image for the massage and sauna/steam combination",
    hook: "Ayurvedic massage with sauna or steam.",
    shortDescription: "Massage is paired with sauna or steam. Confirm the sequence, heat level and length before booking.",
    homeDescription:
      "Ayurvedic massage paired with sauna or steam, offered as a single combination treatment rather than a multi-day plan.",
    catalogDescription:
      "An offering that combines Ayurvedic massage with sauna or steam. Contact the centre for details.",
    summary:
      "Ayurvedic massage combined with sauna or steam, offered as a single combination treatment. The centre can share more details on inquiry.",
    overview: [
      "This is listed as one combination of Ayurvedic massage with a sauna or steam experience. The centre has not specified the order, session length, products, or available heat option, so ask before booking.",
      `Both massage and heat preferences should be considered. You can ask for adjustments or stop if uncomfortable. ${practitionerReview}`,
    ],
    whatItIs:
      "A single-visit combination of Ayurvedic massage and sauna or steam, with the available format confirmed by the centre. Ask which heat option is available and how the two parts of the visit are arranged.",
    howItIsDone: [
      "Discuss massage pressure, heat tolerance, products, and personal precautions with the practitioner.",
      "Confirm which sauna or steam option is available and the order of the components.",
      "Take part only in the steps you have agreed to and leave the heat area if you feel unwell.",
      "Cool down gradually and share feedback before leaving.",
    ],
    whyItIsDone:
      "Traditionally chosen to combine massage and warmth as a relaxation experience. No medical outcome is claimed.",
    suitableFor:
      "People interested in massage and heat who have discussed personal suitability and comfort with the practitioner.",
    whatToExpect:
      "A single combination visit. Ask about the time, what clothing to bring, and whether products are included.",
    goodToKnow:
      "Consult first if pregnant, heat-sensitive, dehydrated, managing cardiovascular or skin concerns, or recovering from an injury. Confirm product ingredients if you have allergies.",
    relatedSlugs: ["ayurvedic-massage", "sauna-steam-single", "ayurvedic-massage-herbal-steam"],
  },
} as const satisfies Record<string, TreatmentPackage>;

export const packages: readonly TreatmentPackage[] = Object.values(packageRecords);
