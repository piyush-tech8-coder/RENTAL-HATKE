import type { Place } from "@/types/database";

export const KOLHAPUR_PLACES: Place[] = [
  {
    "id": "kop-place-1",
    "city_id": "city-kolhapur",
    "name": "Mahalaxmi (Ambabai) Temple",
    "slug": "mahalaxmi-temple-kolhapur",
    "place_type": "attraction",
    "area": "Old City",
    "description": "The city's best-known temple, surrounded by old market lanes. Expect queues on Fridays and during Navratri.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=Mahalaxmi+%28Ambabai%29+Temple+Kolhapur",
    "price_range": "Free",
    "is_featured": true,
    "created_at": "2026-12-29T00:00:00Z"
  },
  {
    "id": "kop-place-2",
    "city_id": "city-kolhapur",
    "name": "Rankala Lake",
    "slug": "rankala-lake",
    "place_type": "attraction",
    "area": "Rankala",
    "description": "Lakeside promenade with street snacks. A relaxed spot for an evening ride.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=Rankala+Lake+Kolhapur",
    "price_range": "Free",
    "is_featured": true,
    "created_at": "2026-12-29T00:00:00Z"
  },
  {
    "id": "kop-place-3",
    "city_id": "city-kolhapur",
    "name": "New Palace Museum",
    "slug": "new-palace-kolhapur",
    "place_type": "attraction",
    "area": "Kasaba Bawada Road",
    "description": "Royal residence with a museum on Kolhapur's Maratha history.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=New+Palace+Museum+Kolhapur",
    "price_range": "₹",
    "is_featured": false,
    "created_at": "2026-12-29T00:00:00Z"
  },
  {
    "id": "kop-place-4",
    "city_id": "city-kolhapur",
    "name": "Panhala Fort",
    "slug": "panhala-fort",
    "place_type": "viewpoint",
    "area": "Panhala",
    "description": "Historic hill fort with wide valley views, a popular half-day ride.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=Panhala+Fort+Kolhapur",
    "price_range": "₹",
    "is_featured": true,
    "created_at": "2026-12-29T00:00:00Z"
  },
  {
    "id": "kop-place-5",
    "city_id": "city-kolhapur",
    "name": "Jyotiba Temple",
    "slug": "jyotiba-temple",
    "place_type": "attraction",
    "area": "Wadi Ratnagiri",
    "description": "Hilltop temple that pairs well with a Panhala trip.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=Jyotiba+Temple+Kolhapur",
    "price_range": "Free",
    "is_featured": false,
    "created_at": "2026-12-29T00:00:00Z"
  },
  {
    "id": "kop-place-6",
    "city_id": "city-kolhapur",
    "name": "Siddhagiri Gramjivan Museum",
    "slug": "kaneri-math",
    "place_type": "attraction",
    "area": "Kaneri",
    "description": "Open-air museum of village life with life-size sculptures, at Kaneri Math.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=Siddhagiri+Gramjivan+Museum+Kolhapur",
    "price_range": "₹",
    "is_featured": false,
    "created_at": "2026-12-29T00:00:00Z"
  },
  {
    "id": "kop-place-7",
    "city_id": "city-kolhapur",
    "name": "Radhanagari",
    "slug": "radhanagari",
    "place_type": "viewpoint",
    "area": "Radhanagari",
    "description": "Dam backwaters and forest near the wildlife sanctuary. Start early and check entry rules.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=Radhanagari+Kolhapur",
    "price_range": "₹",
    "is_featured": false,
    "created_at": "2026-12-29T00:00:00Z"
  },
  {
    "id": "kop-place-8",
    "city_id": "city-kolhapur",
    "name": "Misal breakfast",
    "slug": "kolhapuri-misal",
    "place_type": "food",
    "area": "Across the city",
    "description": "The spicy Kolhapuri misal is the classic first meal. Ask for less tikhat if you are new to it.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=misal+Kolhapur",
    "price_range": "₹",
    "is_featured": true,
    "created_at": "2026-12-29T00:00:00Z"
  },
  {
    "id": "kop-place-9",
    "city_id": "city-kolhapur",
    "name": "Tambda–Pandhra Rassa thali",
    "slug": "tambda-pandhra-rassa",
    "place_type": "food",
    "area": "Across the city",
    "description": "The red and white curries Kolhapur is known for, served in many local dining halls.",
    "photo_path": "",
    "map_url": "https://maps.google.com/?q=tambda+pandhra+rassa+Kolhapur",
    "price_range": "₹₹",
    "is_featured": false,
    "created_at": "2026-12-29T00:00:00Z"
  }
];

/** Approximate one-way road distance (km) from the city centre, used by the ride planner. */
export const RIDE_DISTANCES: Record<string, number> = {
  "mahalaxmi-temple-kolhapur": 1,
  "rankala-lake": 3,
  "new-palace-kolhapur": 3,
  "panhala-fort": 20,
  "jyotiba-temple": 18,
  "kaneri-math": 13,
  "radhanagari": 55
};
