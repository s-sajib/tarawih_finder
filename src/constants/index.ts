export const DEFAULT_LAT = parseFloat(
  process.env.NEXT_PUBLIC_DEFAULT_LAT || "23.8103"
);
export const DEFAULT_LNG = parseFloat(
  process.env.NEXT_PUBLIC_DEFAULT_LNG || "90.4125"
);
export const DEFAULT_ZOOM = 12;

export const AREAS = [
  "Mirpur",
  "Dhanmondi",
  "Gulshan",
  "Banani",
  "Uttara",
  "Mohammadpur",
  "Motijheel",
  "Bashundhara",
  "Badda",
  "Rampura",
  "Khilgaon",
  "Jatrabari",
  "Demra",
  "Tejgaon",
  "Farmgate",
  "Shahbag",
  "Paltan",
  "Wari",
  "Lalbagh",
  "Old Dhaka",
  "Keraniganj",
  "Savar",
  "Tongi",
  "Gazipur",
] as const;

export const CITIES = [
  "Dhaka",
  "Chittagong",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
  "Comilla",
  "Narayanganj",
  "Gazipur",
] as const;

export const TARAWIH_TYPES = ["surah", "khatam", "both"] as const;

export const MARKER_COLORS = {
  khatam: "#16a34a", // green
  surah: "#2563eb", // blue
  both: "#9333ea", // purple
} as const;
