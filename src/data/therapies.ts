import { packageRecords } from "./packages.ts";
import type { TherapyCatalogEntry, TherapyCategory, TherapyDetail } from "@/types/services";

const reviewNote =
  "Draft for review by the practitioner and clinic before publication.";

function therapy(
  item: Omit<TherapyDetail, "duration" | "imageAlt"> & Pick<Partial<TherapyDetail>, "imageAlt">,
): TherapyDetail {
  const imageAlt = item.imageAlt ?? `${item.name} illustrative treatment image`;
  return { ...item, duration: "Not specified", imageAlt };
}

export const therapies: readonly TherapyDetail[] = [
  therapy({
    slug: "ayurvedic-massage",
    name: "Ayurvedic Massage",
    category: "Massage & Body Therapies",
    price: "Rs. 1,200",
    image: "/images/therapies/ayurvedic-massage-hd.webp",
    hook: "Steady oil massage at a comfortable pace.",
    shortDescription: "Traditional oil massage uses steady strokes. Agree on the pressure and areas to focus on.",
    overview: [
      "Ayurvedic massage is a hands-on body-care practice in which a practitioner uses repeated strokes and comfortable pressure. The exact approach varies by person and tradition, so the session should begin with a conversation about comfort, preferences, and any areas to avoid.",
      `This description is general and does not specify oils, session length, or a fixed technique at this centre. ${reviewNote}`,
    ],
    whatItIs:
      "A traditional massage practice that uses hands-on strokes and comfortable pressure as part of a relaxation and body-care experience. Pressure and pace can be discussed before the session.",
    howItIsDone: [
      "The practitioner asks about your preferences, comfort, and any areas that should be avoided.",
      "You are given privacy to prepare and are positioned comfortably for the agreed session.",
      "The practitioner applies the massage using an agreed pressure and pace, checking in as needed.",
      "The session ends with time to sit up gradually and share any feedback.",
    ],
    whyItIsDone:
      "Traditionally used to support relaxation, a sense of ease, and a calming body-care routine. It is not a substitute for medical assessment or treatment.",
    suitableFor:
      "People seeking a relaxing massage experience who are comfortable with hands-on body care. Suitability should be discussed first if you have a health concern.",
    whatToExpect:
      "Expect a conversation about pressure and comfort, a private space, and an opportunity to pause or stop at any time. Oils or other products should be confirmed with the centre beforehand.",
    goodToKnow:
      "Tell the practitioner about pregnancy, allergies or sensitive skin, recent injury or surgery, circulation concerns, or any ongoing medical care before booking. Ask which products and session length are offered.",
    relatedSlugs: ["ayurvedic-massage-herbal-steam", "potli-massage-therapy"],
  }),
  therapy({
    slug: "ayurvedic-massage-herbal-steam",
    name: "Ayurvedic Massage + Herbal Steam",
    category: "Combination Treatments",
    price: "Rs. 1,500",
    image: "/images/therapies/ayurvedic-massage-herbal-steam-hd.webp",
    hook: "Traditional massage paired with herbal steam.",
    shortDescription: "Massage is paired with herbal steam. Ask which comes first and how warm the steam is.",
    overview: [
      "This offering combines Ayurvedic massage with a herbal steam experience. The exact order and format are not specified in the published information, so the practitioner should explain the available options before the visit.",
      `Heat exposure and massage preferences differ from person to person. Confirm the products, duration, and any precautions directly with the centre. ${reviewNote}`,
    ],
    whatItIs:
      "A combination offering pairing a traditional massage experience with herbal steam. The order and duration of the two parts can vary.",
    howItIsDone: [
      "Discuss comfort, skin sensitivities, heat tolerance, and areas to avoid with the practitioner.",
      "Confirm whether massage or steam comes first and what clothing or preparation is expected.",
      "The agreed massage and steam portions are carried out with check-ins about comfort.",
      "Allow time to cool down and sit up gradually after the heat portion.",
    ],
    whyItIsDone:
      "Traditionally chosen as a combined relaxation and warmth experience. No specific health outcome is promised.",
    suitableFor:
      "People interested in both massage and a steam experience who are comfortable with heat. Ask the practitioner whether the combination is appropriate for you.",
    whatToExpect:
      "A discussion about the order, heat level, products, and duration. Leave promptly if you feel unwell, dizzy, or too hot.",
    goodToKnow:
      "Check first if pregnant, sensitive to heat, dehydrated, affected by a heart or blood-pressure concern, or managing a skin condition or recent injury. Confirm ingredients if you have allergies.",
    relatedSlugs: ["ayurvedic-massage", "single-herbal-steam", "ayurvedic-massage-sauna-steam"],
  }),
  therapy({
    slug: "potli-massage-therapy",
    name: "Potli Massage Therapy",
    catalogName: "Potli Massage Therapy (Whole-body)",
    category: "Massage & Body Therapies",
    price: "Rs. 2,000",
    image: "/images/therapies/potli-massage-hd.webp",
    imageAlt: "Illustration of a therapist applying a warm cloth bundle to a client's upper back",
    hook: "A traditional massage with warm cloth bundles.",
    shortDescription: "A warm cloth bundle is used in this massage. Check its ingredients and temperature first.",
    overview: [
      "Potli massage generally refers to a practice where a cloth bundle is warmed and applied with rhythmic movements. Bundle contents, preparation, temperature, and the way it is used can vary; this page does not assume details that the centre has not confirmed.",
      `The practitioner should check warmth and skin comfort throughout. Please ask about ingredients and any sensitivities before beginning. ${reviewNote}`,
    ],
    whatItIs:
      "A traditional body-care approach using a warm cloth bundle, commonly referred to as a potli, during massage. The bundle’s contents and temperature are worth confirming before the session.",
    howItIsDone: [
      "Discuss the intended areas, comfort level, and any allergies or skin sensitivities.",
      "Ask what the bundle contains and how its warmth will be checked.",
      "The practitioner applies the bundle with gentle, agreed movements, checking the temperature frequently.",
      "The session ends with a comfort check and time to cool down.",
    ],
    whyItIsDone:
      "Traditionally used as a warming, soothing massage experience. It should not be described as curing or healing a condition.",
    suitableFor:
      "People interested in a warm bundle massage who can comfortably tolerate the agreed temperature and pressure.",
    whatToExpect:
      "Warmth and repeated contact with a cloth bundle. Tell the practitioner immediately if it feels too hot, painful, or uncomfortable.",
    goodToKnow:
      "Discuss pregnancy, reduced skin sensation, allergies, skin irritation, recent injury, or any condition affected by heat before booking. Confirm bundle ingredients.",
    relatedSlugs: ["ayurvedic-massage", "ayurvedic-massage-herbal-steam"],
  }),
  therapy({
    slug: "ayurvedic-facial",
    name: "Ayurvedic Facial",
    category: "Specialty Care",
    price: "Rs. 1,500",
    image: "/images/therapies/ayurvedic-facial-hd.webp",
    hook: "Facial care with time to discuss skin sensitivities.",
    shortDescription: "A facial-care session with topical products. Ask what will be used if your skin is sensitive.",
    overview: [
      "An Ayurvedic facial is a face-focused care experience. Products and techniques can vary, and the centre has not published a specific ingredient list or sequence; ask the practitioner what will be used before agreeing to the session.",
      `A facial should be comfortable and adjusted to your preferences. Stop if a product causes burning, itching, or unexpected irritation. ${reviewNote}`,
    ],
    whatItIs:
      "A face-focused care session using products and techniques that the practitioner should explain in advance. The products and steps should be agreed before applying anything to the skin.",
    howItIsDone: [
      "Share your skin sensitivities, allergies, and current skin-care products.",
      "Ask about the products and whether a small-area patch test is suitable.",
      "The practitioner carries out the agreed face-care steps, avoiding any areas or ingredients you have identified.",
      "Discuss after-care and any temporary sensitivity before leaving.",
    ],
    whyItIsDone:
      "Traditionally offered for a relaxing personal-care experience and a feeling of refreshment, not as treatment for a skin disorder.",
    suitableFor:
      "People seeking a facial-care experience who have discussed their skin needs and product sensitivities with the practitioner.",
    whatToExpect:
      "A short consultation about skin comfort and a sequence of face-care steps using products confirmed beforehand.",
    goodToKnow:
      "Tell the practitioner about allergies, active irritation, recent procedures, prescription skin products, or pregnancy. Do not proceed over broken or inflamed skin without professional advice.",
    relatedSlugs: ["detox-foot-spa", "ayurvedic-massage"],
  }),
  therapy({
    slug: "acupuncture",
    name: "Acupuncture",
    category: "Specialty Care",
    price: "Rs. 500",
    image: "/images/therapies/acupuncture-hd.webp",
    hook: "A traditional practice using fine needles.",
    shortDescription: "A practitioner uses fine needles at selected points. Ask about hygiene and qualifications.",
    overview: [
      "Acupuncture is a traditional practice in which a practitioner places fine needles at selected points. The approach, equipment, and practitioner qualifications should be discussed before booking; this page does not make claims about treating any condition.",
      `Only proceed if you are comfortable with the explanation, hygiene practices, and consent process. ${reviewNote}`,
    ],
    whatItIs:
      "A traditional practice involving the placement of fine needles at selected points by a practitioner. A suitably trained practitioner should explain what to expect before you consent.",
    howItIsDone: [
      "Discuss your goals, health history, medications, and any needle-related concerns.",
      "Ask the practitioner to explain their training, sterile single-use equipment, and planned points.",
      "Give explicit consent before any needles are used; ask to stop at any time.",
      "The practitioner removes the needles and checks how you are feeling.",
    ],
    whyItIsDone:
      "People may choose acupuncture as a traditional complementary wellness practice. It is not a replacement for diagnosis or care from a licensed medical professional.",
    suitableFor:
      "Only people who have had their questions answered and are comfortable with the practitioner and procedure.",
    whatToExpect:
      "A consultation followed by brief placement of fine needles. Sensations vary; report pain, dizziness, or distress immediately.",
    goodToKnow:
      "Ask about training, infection control, and single-use sterile needles. Disclose pregnancy, bleeding risks, blood-thinning medicines, fainting history, and current medical care first.",
    relatedSlugs: ["detox-foot-spa", "ayurvedic-massage"],
  }),
  therapy({
    slug: "detox-foot-spa",
    name: "Detox Foot Spa",
    category: "Specialty Care",
    price: "Rs. 300",
    image: "/images/therapies/detox-foot-spa-hd.webp",
    hook: "A foot-focused spa session.",
    shortDescription: "A spa session focused on the feet. Ask what the session includes and which products are used.",
    overview: [
      "This service is listed by name as a Detox Foot Spa. The equipment, water temperature, products, and session format have not been confirmed, so ask the practitioner what the experience includes before booking.",
      `The word “detox” is not a promise of toxin removal or a medical effect. ${reviewNote}`,
    ],
    whatItIs:
      "A foot-focused spa experience. Please confirm the exact method and any products used with the centre.",
    howItIsDone: [
      "Ask what the foot spa involves, including water temperature, equipment, and products.",
      "Tell the practitioner about skin concerns, wounds, allergies, or reduced sensation.",
      "Proceed only with the agreed method and stop if it becomes uncomfortable.",
      "Dry and check your feet after the session, and raise any concerns with the practitioner.",
    ],
    whyItIsDone:
      "Traditionally selected as a foot-care and relaxation experience. The service name does not imply a proven detoxification effect.",
    suitableFor:
      "People seeking a foot-care experience who have no concern that would make soaking or contact unsuitable.",
    whatToExpect:
      "A discussion about the method followed by a foot-focused session. Ask how equipment is cleaned between guests.",
    goodToKnow:
      "Consult first if you have diabetes, reduced foot sensation, circulation concerns, open wounds, infection, or a skin condition. Confirm products if you have allergies.",
    relatedSlugs: ["ayurvedic-facial", "acupuncture"],
  }),
  therapy({
    slug: "ayurvedic-massage-with-therapy-cupping-tens",
    name: "Ayurvedic Massage with Therapy (Cupping, Tens)",
    category: "Massage & Body Therapies",
    price: "Rs. 1,500",
    image: "/images/therapies/ayurvedic-massage-with-therapy-cupping-tens-hd.webp",
    hook: "Massage with cupping and TENS options.",
    shortDescription: "This option lists massage, cupping and TENS. Ask what each part involves before deciding.",
    overview: [
      "This listing combines Ayurvedic massage with cupping and TENS (transcutaneous electrical nerve stimulation). The centre has not published the equipment, sequence, intensity, or duration, so confirm these details and the practitioner's training before agreeing.",
      `Cupping and electrical stimulation are not suitable for everyone. This description is informational and makes no medical claim. ${reviewNote}`,
    ],
    whatItIs:
      "A listed combination involving massage, cupping, and TENS equipment, with the exact format to be confirmed by the practitioner. Confirm which components will be used and whether any can be skipped.",
    howItIsDone: [
      "Discuss health history, skin condition, implanted devices, pregnancy, and comfort preferences.",
      "Ask the practitioner to explain the cupping method, TENS device, hygiene, and alternatives.",
      "Agree on the areas and intensity; give consent before each method begins.",
      "Report discomfort immediately and ask to pause or stop at any time.",
    ],
    whyItIsDone:
      "Some people choose these practices as a traditional or complementary wellness experience. They should not replace medical assessment or treatment.",
    suitableFor:
      "People who have discussed their medical history with a suitably trained practitioner and understand the proposed methods.",
    whatToExpect:
      "A consultation, massage, and possibly temporary marks or tingling depending on the methods used. Ask about after-care and expected sensations in advance.",
    goodToKnow:
      "Seek advice first if pregnant, using a pacemaker or other implanted electrical device, taking blood thinners, or living with skin, circulation, or seizure concerns. Confirm cupping type and TENS precautions.",
    relatedSlugs: ["ayurvedic-massage", "potli-massage-therapy"],
  }),
  therapy({
    slug: "single-herbal-steam",
    name: "Single Herbal Steam",
    category: "Steam & Sauna",
    price: "Rs. 500",
    image: "/images/therapies/single-herbal-steam-hd.webp",
    hook: "One herbal-steam session with agreed warmth.",
    shortDescription: "A single herbal-steam session. Confirm the herbs, heat level and session length before your visit.",
    overview: [
      "Herbal steam is a warm, humid experience. The particular herbs, equipment, heat, and time for this centre have not been specified, so ask what will be used and agree a comfortable limit before entering.",
      `Leave the steam area if you feel dizzy, weak, short of breath, or too hot. ${reviewNote}`,
    ],
    whatItIs:
      "A single steam experience in which herbs may be included; ingredients and setup should be confirmed before the session. Ask how the practitioner checks heat and comfort during the session.",
    howItIsDone: [
      "Discuss heat tolerance, health concerns, and allergies to possible herbs.",
      "Confirm the setup, ventilation, temperature, and a way to leave or signal for help.",
      "Enter only when comfortable and remain within the agreed time.",
      "Exit if uncomfortable and cool down gradually with water available.",
    ],
    whyItIsDone:
      "Traditionally chosen as a warming, relaxing experience. No medical or detoxification benefit is promised.",
    suitableFor:
      "People comfortable with heat and steam after checking any personal precautions with the practitioner.",
    whatToExpect:
      "Warm, humid air and possible herbal aromas. Tell the practitioner immediately if you feel unwell.",
    goodToKnow:
      "Consult first if pregnant, heat-sensitive, dehydrated, experiencing heart or blood-pressure concerns, or managing asthma or a skin condition. Ask about the herbs if you have allergies.",
    relatedSlugs: ["sauna-steam-single", "sauna-steam-group", "ayurvedic-massage-herbal-steam"],
  }),
  therapy({
    slug: "sauna-steam-single",
    name: "Sauna/Steam (Single)",
    category: "Steam & Sauna",
    price: "Rs. 800",
    image: "/images/therapies/sauna-steam-single-hd.webp",
    hook: "A sauna or steam visit for one person.",
    shortDescription: "A sauna or steam session for one person. Check the available setup and heat level before booking.",
    overview: [
      "This listing offers sauna or steam for one person. Sauna and steam environments differ in heat and humidity; confirm which option the centre provides on the day and what the expected session duration is.",
      `The experience should remain comfortable and easy to stop. ${reviewNote}`,
    ],
    whatItIs:
      "A single-person sauna or steam experience, with the available format to be confirmed with the centre. The centre can confirm which heat setup is available for your visit.",
    howItIsDone: [
      "Ask which environment is available and discuss any health or heat-related concerns.",
      "Review the temperature, time limit, ventilation, and exit procedure.",
      "Use the room only for the agreed period, leaving sooner if you feel uncomfortable.",
      "Cool down gradually and let the practitioner know how you feel.",
    ],
    whyItIsDone:
      "Traditionally used to enjoy warmth and relaxation; it is not medical treatment.",
    suitableFor:
      "People who tolerate heat and have checked any relevant health concerns with a practitioner.",
    whatToExpect:
      "A warm environment with differing levels of humidity depending on the selected option.",
    goodToKnow:
      "Ask first if pregnant, heat-sensitive, dehydrated, or managing heart, blood-pressure, respiratory, or skin concerns. Avoid the session if unwell or after alcohol.",
    relatedSlugs: ["single-herbal-steam", "sauna-steam-group", "ayurvedic-massage-sauna-steam"],
  }),
  therapy({
    slug: "sauna-steam-group",
    name: "Sauna/Steam (Group)",
    category: "Steam & Sauna",
    price: "Rs. 500",
    image: "/images/therapies/sauna-steam-group-hd.webp",
    hook: "A shared sauna or steam visit.",
    shortDescription: "A group sauna or steam session. Confirm group size, privacy and heat before your visit.",
    overview: [
      "This listing describes a group sauna or steam experience. The available room, group size, schedule, and privacy arrangements have not been published; check these details before booking.",
      `Guests should be able to leave easily and respect one another's comfort and privacy. ${reviewNote}`,
    ],
    whatItIs:
      "A shared sauna or steam experience, with format and arrangements confirmed directly with the centre. Ask how many people can attend and what private changing arrangements are available.",
    howItIsDone: [
      "Confirm the option, group size, privacy, timing, heat level, and exit process.",
      "Discuss any health concerns with the practitioner before joining.",
      "Follow the agreed time and room guidance, leaving whenever you need to.",
      "Cool down gradually and inform staff if you feel unwell.",
    ],
    whyItIsDone:
      "Traditionally chosen for warmth and relaxation in a shared setting; no medical outcome is promised.",
    suitableFor:
      "People comfortable sharing the space and able to tolerate the temperature after discussing personal precautions.",
    whatToExpect:
      "A shared warm environment. Ask about capacity and privacy before the visit.",
    goodToKnow:
      "Consult first if pregnant, heat-sensitive, dehydrated, or managing cardiovascular, respiratory, or skin concerns. Do not attend while unwell.",
    relatedSlugs: ["single-herbal-steam", "sauna-steam-single"],
  }),
  therapy({
    slug: "head-massage-shiro-dhara",
    name: "Head Massage + Shiro-Dhara",
    category: "Combination Treatments",
    price: "Rs. 700",
    image: "/images/therapies/head-massage-shiro-dhara-hd.webp",
    hook: "Head massage paired with Shiro-Dhara.",
    shortDescription: "Head massage is paired with Shiro-Dhara. Ask about the order, positioning and products.",
    overview: [
      "The listing combines a head massage with Shiro-Dhara, a traditional practice involving a steady stream of liquid directed to the forehead. The centre has not specified the liquid, setup, sequence, or duration, so these should be confirmed with the practitioner.",
      `Share any scalp or skin sensitivities and ask how the experience can be adjusted. ${reviewNote}`,
    ],
    whatItIs:
      "A combination of head massage and Shiro-Dhara, with the details of the practice to be explained by the practitioner. In Shiro-Dhara, a steady stream of liquid is directed toward the forehead.",
    howItIsDone: [
      "Discuss comfort, scalp or skin concerns, and the liquid and equipment that will be used.",
      "Confirm the order of the massage and Shiro-Dhara and how your eyes and clothing are protected.",
      "Settle into a supported position and ask the practitioner to check in during the session.",
      "Sit up slowly afterward and share any discomfort or feedback.",
    ],
    whyItIsDone:
      "Traditionally selected as a calming head-focused wellness experience. No claim is made about sleep, anxiety, or any medical condition.",
    suitableFor:
      "People comfortable with a head massage and the described forehead-focused practice after discussing suitability.",
    whatToExpect:
      "A supported position, head massage, and a steady stream of liquid as explained beforehand. Confirm clean-up and after-care.",
    goodToKnow:
      "Discuss pregnancy, scalp irritation, eye conditions, allergies, recent head or neck injury, and any concern about lying back. Ask about the liquid ingredients.",
    relatedSlugs: ["shiro-dhara-seven-day", "ayurvedic-massage"],
  }),
  therapy({
    slug: "basti-tens-cupping-whole-body-steam",
    name: "Basti + Tens/Cupping + Whole-body + Steam",
    category: "Combination Treatments",
    price: "Rs. 2,000",
    image: "/images/therapies/basti-tens-cupping-whole-body-steam-hd.webp",
    hook: "A combined visit with Basti and other therapies.",
    shortDescription: "This listing combines several therapies. Ask the practitioner to explain each component.",
    overview: [
      "This combination lists several distinct practices. The exact meaning of Basti in this service, the procedure, sequence, products, and equipment are not specified; the practitioner must explain each part and obtain consent before anything begins.",
      `Because the combination includes heat and potentially electrical or suction-based methods, ask about alternatives and individual precautions. ${reviewNote}`,
    ],
    whatItIs:
      "A listed combination of Basti, TENS or cupping, whole-body care, and steam. Confirm the exact components with the practitioner.",
    howItIsDone: [
      "Request a clear explanation of each component, its purpose, products, equipment, and sequence.",
      "Discuss health history, skin sensitivities, pregnancy, implanted devices, and heat tolerance.",
      "Agree to each part separately; you may decline any part or stop at any time.",
      "Allow time to cool down and check in with the practitioner before leaving.",
    ],
    whyItIsDone:
      "The centre lists this as a combined traditional wellness offering. No disease treatment or health outcome is claimed.",
    suitableFor:
      "Only people who understand the proposed components and have had personal suitability discussed with the practitioner.",
    whatToExpect:
      "A consultation followed by the agreed combination. Ask which parts are optional, how privacy is managed, and how long the visit takes.",
    goodToKnow:
      "Consult first regarding pregnancy, recent surgery or injury, skin conditions, blood-thinning medicines, implanted electrical devices, heart or blood-pressure concerns, or heat sensitivity. Confirm what Basti means in this specific service.",
    relatedSlugs: ["ayurvedic-massage-with-therapy-cupping-tens", "single-herbal-steam"],
  }),
  therapy({
    slug: "leech-therapy",
    name: "Leech Therapy",
    category: "Specialty Care",
    price: "Rs. 500",
    image: "/images/therapies/leech-therapy-hd.webp",
    hook: "A traditional procedure requiring professional oversight.",
    shortDescription: "A practitioner applies medicinal leeches. Ask about screening, hygiene and aftercare first.",
    overview: [
      "Leech therapy is an invasive practice involving the application of leeches. It requires careful screening, professional training, and strict hygiene. The centre should explain the source and handling of leeches, consent, risks, and follow-up arrangements before any decision.",
      `This listing is not a recommendation and does not claim that leech therapy treats any condition. ${reviewNote}`,
    ],
    whatItIs:
      "A traditional procedure involving the application of medicinal leeches, which should only be considered under appropriate professional oversight. A qualified practitioner should assess suitability and explain infection precautions beforehand.",
    howItIsDone: [
      "Ask about the practitioner's qualifications, screening, sterile technique, leech sourcing, and disposal.",
      "Discuss bleeding risk, allergies, medications, infection concerns, and alternatives with a qualified medical professional.",
      "Proceed only after a clear explanation and explicit informed consent.",
      "Follow the practitioner's after-care instructions and seek medical advice for unexpected bleeding or signs of infection.",
    ],
    whyItIsDone:
      "It has a history in some traditional practices, but no claim is made here about efficacy or suitability for a condition.",
    suitableFor:
      "Suitability must be assessed individually by a qualified professional. Do not self-administer or rely on this page as medical advice.",
    whatToExpect:
      "An invasive procedure with possible bleeding and infection risk. Ask in advance about pain, duration, after-care, and who to contact with concerns.",
    goodToKnow:
      "Do not proceed without professional screening. Disclose anemia, bleeding disorders, blood-thinning medicines, immune concerns, allergies, pregnancy, or current medical treatment. Verify applicable local professional requirements.",
    relatedSlugs: ["acupuncture", "ayurvedic-massage"],
  }),
  therapy({
    slug: "kothi-musa-khil",
    name: "Kothi/Musa/Khil",
    category: "Specialty Care",
    price: "Rs. 500",
    image: "/images/therapies/kothi-musa-khil-hd.webp",
    imageAlt: "Illustrative still life of herbs and bowls in an Ayurvedic treatment room",
    hook: "Ask the practitioner what this listing involves.",
    shortDescription: "The centre lists this service by name. Ask the practitioner to explain it before booking.",
    overview: [
      `The phrase “Kothi/Musa/Khil” is listed in the centre's service catalogue, but its meaning and procedure are not clear from the available information. No description of the practice or its purpose is provided here.`,
      `${reviewNote} Please request a practitioner-approved explanation before publishing detailed copy.`,
    ],
    whatItIs:
      "A service name in the catalogue whose meaning and procedure require confirmation from the practitioner. The exact procedure has yet to be confirmed by the clinic.",
    howItIsDone: [
      "Ask the centre what the service name means and what the procedure involves.",
      "Request information about equipment, products, risks, practitioner training, and alternatives.",
      "Do not proceed until you understand the proposed steps and have given informed consent.",
    ],
    whyItIsDone:
      "The traditional purpose has not been confirmed. No assumptions or health claims are made.",
    suitableFor:
      "No suitability guidance can be provided until the service is explained by the practitioner.",
    whatToExpect:
      "Please contact the centre for an explanation before booking.",
    goodToKnow:
      "Ask a qualified practitioner to clarify the term, procedure, precautions, and whether the offering is appropriate for you.",
    relatedSlugs: ["acupuncture", "leech-therapy"],
  }),
];

export const featuredTherapies = therapies.filter((item) =>
  [
    "ayurvedic-massage",
    "ayurvedic-massage-herbal-steam",
    "potli-massage-therapy",
    "ayurvedic-massage-with-therapy-cupping-tens",
    "ayurvedic-facial",
    "acupuncture",
    "detox-foot-spa",
  ].includes(item.slug),
);

function catalogEntry(therapy: TherapyDetail, id = therapy.slug): TherapyCatalogEntry {
  return {
    id,
    name: therapy.catalogName ?? therapy.name,
    price: therapy.price,
    slug: therapy.slug,
    hook: therapy.hook,
  };
}

const massageWithSauna = packageRecords.massageWithSaunaSteam;

export const therapyCategories: readonly TherapyCategory[] = [
  {
    id: "massage-body",
    title: "Massage & Body Therapies",
    services: [
      catalogEntry(therapies[0]),
      catalogEntry(therapies[6], "massageWithTherapy"),
      catalogEntry(therapies[2]),
    ],
  },
  {
    id: "steam-sauna",
    title: "Steam & Sauna",
    services: [
      catalogEntry(therapies[7], "singleHerbalSteam"),
      catalogEntry(therapies[8], "singleSaunaSteam"),
      catalogEntry(therapies[9], "groupSaunaSteam"),
    ],
  },
  {
    id: "combinations",
    title: "Combination Treatments",
    services: [
      catalogEntry(therapies[1]),
      {
        id: massageWithSauna.slug,
        name: massageWithSauna.name,
        price: massageWithSauna.price,
        href: `/services/packages/${massageWithSauna.slug}`,
      },
      catalogEntry(therapies[10], "headMassageShiroDhara"),
      catalogEntry(therapies[11], "bastiCombination"),
    ],
  },
  {
    id: "multi-day",
    title: "Multi-Day Plans",
    services: Object.values(packageRecords)
      .filter((entry) => entry.type === "Package")
      .map((entry) => ({
        id: entry.slug,
        name: entry.name,
        price: entry.price,
        href: `/services/packages/${entry.slug}`,
      })),
  },
  {
    id: "specialty",
    title: "Specialty Care",
    services: [
      catalogEntry(therapies[3]),
      catalogEntry(therapies[4]),
      catalogEntry(therapies[12], "leechTherapy"),
      catalogEntry(therapies[13], "kothiMusaKhil"),
      catalogEntry(therapies[5]),
    ],
  },
];
