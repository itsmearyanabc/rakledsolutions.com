export const SITE = 'https://rakledsolutions.com';
export const company = {
  name: 'RAK LED Solutions',
  phone: '+91 7683059089', tel: '+917683059089', whatsapp: '917683059089',
  email: 'mkt02.rakled@gmail.com',
  address: 'Ground Floor, FA-332A, Block E, Mansarover Garden, New Delhi, Delhi, 110015',
  about: 'RAK LED Solutions is a rapidly growing company in the LED Advertising and Display markets. Apart from Exclusive Consultancy, Customizing, Sales, it is the only one which provides After Sales Service for Multiple Brands through a team of Engineers specially trained for the entailed products for existing users also.',
  social: {
    Facebook: 'https://www.facebook.com/rakled/',
    LinkedIn: 'https://www.linkedin.com/company/rak-led-displays',
    Instagram: 'https://www.instagram.com/rak_led_displays/',
    YouTube: 'https://www.youtube.com/@rakledsolutions4859',
  },
};
export const stats = [
  { n: 8, label: 'Years of experience' },
  { n: 1000, label: 'Completed projects' },
  { n: 4, label: 'Countries' },
];
// Public Web3Forms keys and Google Sheet endpoint, carried over from the WordPress forms.
export const forms = {
  keys: ['75c3a7f5-c8df-47ed-ab90-c9aadaf657aa', '006bccf6-0006-497e-bb4c-fe9d2310813b'],
  sheet: 'https://script.google.com/macros/s/AKfycbynFLVy4a63cbpynXj7vpg7pKBQsODSYvXiKOMwFS49e9oWFwfD_FvdBNSeGlKFUT-N/exec',
  products: ['Indoor LED Screen', 'Outdoor LED Screen', 'Transparent LED Screen', 'Digital Standee', 'Creative / Customized LED Screen', 'Kinetic LED Screen', 'Interactive LED Floor', 'Rental LED Screen', 'Facade Lighting', 'LED Repair / Service', 'Other Requirement'],
  contactProducts: ['LED Display Screen', 'Advertising LED Display', 'Indoor LED Display Screen', 'Outdoor LED Display Screen', 'LED Video Wall', 'Outdoor Facade Light', 'Customized LED Display Screen'],
};
export type Product = { name: string; slug: string };
export type Group = { id: string; name: string; hub?: string; image: string; products: Product[] };
export const groups: Group[] = [
  { id: 'indoor', name: 'Indoor LED Screen', hub: 'indoor-led-screen', image: '2024/10/IndoorLEDScreen-Meeting-5.webp', products: [
    { name: 'MS Frame', slug: 'indoor-led-display-screen-supplier' },
    { name: 'Aluminium Diecast', slug: 'active-led-screen-manufacturer-in-delhi' },
    { name: 'Fine Pitch COB / GOB Video Wall', slug: 'video-wall-supplier-in-delhi' } ] },
  { id: 'outdoor', name: 'Outdoor LED Screen', hub: 'outdoor-led-screen', image: '2025/12/20230105_171135-2048x1153-1.jpg', products: [
    { name: 'MS Cabinet (Front & Back Access)', slug: 'digital-billboard-manufacturer-in-delhi' } ] },
  { id: 'creative', name: 'Creative LED Screen', image: '2025/03/f5e2fcc8-5bdd-477b-8e2e-ab7d1cb7efdf.webp', products: [
    { name: 'Circular Screen', slug: 'curved-led-screen-manufacturer-in-delhi' },
    { name: 'Cube Display Screen', slug: 'cube-display-screen' },
    { name: 'Customized Shape LED Screen', slug: 'customized-shape-led-screen' },
    { name: 'Flexible LED Screen', slug: 'flexible-led-display-screen' },
    { name: 'Kinetic Systems', slug: 'kinetic-systems' },
    { name: 'Sphere LED Screen', slug: 'sphere-led-screen' },
    { name: 'Immersive Room Concept', slug: 'large-format-display-manufacturer-in-delhi' },
    { name: 'Electric Pole Kiosk', slug: 'electric-pole-kiosk' },
    { name: 'Shelf Display LED Screen', slug: 'shelf-display' },
    { name: 'Taxi Top Display', slug: 'taxi-top-display' } ] },
  { id: 'transparent', name: 'Transparent LED Screen', hub: 'transparent-led-screen', image: '2025/02/Trans-1.webp', products: [
    { name: 'Adhesive Type', slug: 'pixel-led-screen-manufacturer-in-delhi' },
    { name: 'Cabinet Type', slug: 'cabinet-type' },
    { name: 'Mesh Types', slug: 'mesh-types' } ] },
  { id: 'standee', name: 'Digital Standee', hub: 'digital-standee', image: '2024/10/IMG-20230202-WA0006.jpg', products: [
    { name: 'Flat Panel: Indoor Floor Mount', slug: 'indoor-floor-mount' },
    { name: 'Flat Panel: Indoor A Type', slug: 'indoor-a-type-standee' },
    { name: 'Active Pixel: Indoor Floor Mount', slug: 'indoor-floor-mount-standee' },
    { name: 'Active Pixel: Outdoor Floor Mount', slug: 'outdoor-floor-mount' } ] },
  { id: 'floor', name: 'Floor LED', image: '2024/11/18195150_1512267478814898_9043859375165586253_n.webp', products: [
    { name: 'Interactive LED Floor', slug: 'interactive-led-floor-manufacturer-in-delhi' },
    { name: 'Dance Floor', slug: 'dance-floor' },
    { name: 'Video Dance Floor', slug: 'video-dance-floor' } ] },
  { id: 'rental', name: 'Rental Series LED Screen', hub: 'rental-series-led-screen', image: '2024/10/Indoor-Rental-Cabinets.jpg', products: [] },
  { id: 'facade', name: 'Facade Lighting', hub: 'facade-lighting', image: '2025/03/WhatsApp-Image-2025-03-17-at-1.55.32-AM-1.webp', products: [
    { name: 'Normal Pixel Strip', slug: 'normal-pixel-strip' } ] },
];
export const hubHref = (g: Group) => g.hub ? `/${g.hub}/` : `/products/#${g.id}`;
export const nav = [ { name: 'Home', href: '/' }, { name: 'About us', href: '/about-us/' }, { name: 'Services', href: '/services/' }, { name: 'Products', href: '/products/' }, { name: 'Blog', href: '/blog/' }, { name: 'Contact us', href: '/contact-rak-led-solutions/' } ];
export const PHONE = String.raw`[+]?[0-9 \(\)\-]{10,18}`;
