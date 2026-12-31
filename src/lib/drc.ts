export interface DrcCity {
  name: string;
  province: string;
  lat: number;
  lng: number;
}

/** Major cities and provincial capitals, for the DRC location picker/map. */
export const DRC_CITIES: DrcCity[] = [
  { name: 'Kinshasa', province: 'Kinshasa', lat: -4.4419, lng: 15.2663 },
  { name: 'Lubumbashi', province: 'Haut-Katanga', lat: -11.6647, lng: 27.4794 },
  { name: 'Kolwezi', province: 'Lualaba', lat: -10.7148, lng: 25.4667 },
  { name: 'Mbuji-Mayi', province: 'Kasaï-Oriental', lat: -6.136, lng: 23.5898 },
  { name: 'Kananga', province: 'Kasaï-Central', lat: -5.8962, lng: 22.4166 },
  { name: 'Kisangani', province: 'Tshopo', lat: 0.5153, lng: 25.191 },
  { name: 'Kindu', province: 'Maniema', lat: -2.9431, lng: 25.9531 },
  { name: 'Goma', province: 'Nord-Kivu', lat: -1.6771, lng: 29.2285 },
  { name: 'Bukavu', province: 'Sud-Kivu', lat: -2.5083, lng: 28.8608 },
  { name: 'Beni', province: 'Nord-Kivu', lat: 0.4911, lng: 29.4731 },
  { name: 'Butembo', province: 'Nord-Kivu', lat: 0.1416, lng: 29.2912 },
  { name: 'Bunia', province: 'Ituri', lat: 1.5651, lng: 30.2526 },
  { name: 'Kikwit', province: 'Kwilu', lat: -5.04, lng: 18.8162 },
  { name: 'Matadi', province: 'Kongo-Central', lat: -5.8386, lng: 13.463 },
  { name: 'Uvira', province: 'Sud-Kivu', lat: -3.3953, lng: 29.1378 },
  { name: 'Kalemie', province: 'Tanganyika', lat: -5.9475, lng: 29.1947 },
  { name: 'Isiro', province: 'Haut-Uélé', lat: 2.7739, lng: 27.616 },
  { name: 'Gemena', province: 'Sud-Ubangi', lat: 3.256, lng: 19.772 },
];

export const DRC_CENTER: [number, number] = [-4.2, 23];
/** Rough bounding box of the DRC, used to keep the map focused on the country. */
export const DRC_BOUNDS: [[number, number], [number, number]] = [
  [-13.8, 11.5],
  [5.8, 32.2],
];
