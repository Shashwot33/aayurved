export const clinicNumbers = [
  { label: "9869421864", number: "+9779869421864", confirmed: true },
  { label: "9841704165", number: "+9779841704165", confirmed: true },
] as const;

const mapCoordinates = "27.6725008,85.3877894";

export const contact = {
  centreName: "Kanchan Ayurvedic Upachar Kendra",
  tagline: "The way to have a good health",
  email: "kaukendra@gmail.com",
  addressLines: ["Madhyapur Thimi–4", "Bhaktapur, Nepal"],
  mapShareUrl: "https://maps.app.goo.gl/jhvauL9BNgJWSfVG6",
  mapCoordinates,
  mapEmbedUrl: `https://www.google.com/maps?q=${mapCoordinates}&output=embed`,
  directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapCoordinates)}`,
  facebookUrl: "https://www.facebook.com/profile.php?id=100064152904733",
  instagramUrl: "https://www.instagram.com/aayu.rved2026/",
  tiktokUrl: "https://www.tiktok.com/@naturaltherapy70",
};
