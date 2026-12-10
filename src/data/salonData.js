export const BOOKING_DEPOSIT_ZMW = 200;

export function formatZMW(amount) {
  return `ZMW ${Number(amount).toLocaleString('en-US')}`;
}

export const CATEGORIES = [
  'All Styles',
  'Knotless',
  'Boho & Goddess',
  'Cornrows & Fulani',
  'Twists & Locs',
  'Nail Bar & Polish',
  'Scalp & Care',
];

export const SERVICES = [
  {
    id: 'small-knotless',
    name: 'Signature Small Knotless',
    category: 'Knotless',
    tagline: 'Weightless, seamless & scalp-friendly',
    description:
      'Ultra-neat, tension-free small knotless box braids crafted with featherlight feed-in technique for natural movement from day one.',
    basePrice: 450,
    duration: '5.5 – 6.5 hrs',
    hairIncluded: true,
    badge: 'Most Requested',
    supportsLength: true,
    image: '/images/uploads/service-1796840558702-728615.jpg',
  },
  {
    id: 'medium-knotless',
    name: 'Classic Medium Knotless',
    category: 'Knotless',
    tagline: 'Effortless everyday elegance',
    description:
      'Balanced medium parting designed for effortless styling, high ponytails, and 6–8 weeks of clean protective wear.',
    basePrice: 850,
    duration: '4 – 4.5 hrs',
    hairIncluded: true,
    badge: 'Signature',
    supportsLength: true,
    image: '/images/uploads/service-1796840558702-522de7.jpg',
  },
  {
    id: 'boho-goddess-knotless',
    name: 'Boho Goddess Knotless',
    category: 'Boho & Goddess',
    tagline: 'Soft, wispy & romantic curls',
    description:
      'Our crown jewel. Seamless knotless braids blended with lush, tangle-resistant deep-wave curls tucked throughout for a sunlit, airy finish.',
    basePrice: 1450,
    duration: '5 – 6 hrs',
    hairIncluded: true,
    badge: 'Chama Favorite',
    supportsLength: true,
    image: '/images/uploads/service-1796840558703-84081e.jpg',
  },
  {
    id: 'boho-bob',
    name: 'French Curl & Boho Bob',
    category: 'Boho & Goddess',
    tagline: 'Chic collarbone-grazing volume',
    description:
      'Playful, sculpted shoulder-length knotless braids finished with bouncy silk-touch French curls and soft face-framing tendrils.',
    basePrice: 950,
    duration: '3.5 – 4 hrs',
    hairIncluded: true,
    badge: 'New Season',
    supportsLength: false,
    image: '/images/uploads/service-1796840558703-7a3ccd.jpg',
  },
  {
    id: 'fulani-tribal',
    name: 'Royal Fulani Tribal Braids',
    category: 'Cornrows & Fulani',
    tagline: 'Artisanal symmetry & heritage detail',
    description:
      'Intricate precision cornrow patterns across the crown flowing into lightweight knotless braids in the back, accented with subtle cuffs.',
    basePrice: 900,
    duration: '4 – 5 hrs',
    hairIncluded: true,
    badge: 'Artisan Craft',
    supportsLength: true,
    image: '/images/uploads/service-1796840558703-b9a72c.jpg',
  },
  {
    id: 'stitch-cornrows',
    name: 'Sculpted Stitch Cornrows',
    category: 'Cornrows & Fulani',
    tagline: 'Crisp lines, zero tension',
    description:
      'Eight to twelve immaculate feed-in stitch braids sculpted cleanly along the scalp—ideal for travel, gym routines, or timeless minimalism.',
    basePrice: 550,
    duration: '2 – 2.5 hrs',
    hairIncluded: true,
    badge: null,
    supportsLength: true,
    image: '/images/uploads/service-1796840558704-ace6b7.jpg',
  },
  {
    id: 'passion-twists',
    name: 'Velvet Passion Twists',
    category: 'Twists & Locs',
    tagline: 'Bouncy, soft & naturally lustrous',
    description:
      'Water-wave textured two-strand twists installed with gentle rubber-band-free roots for rich body and featherlight comfort.',
    basePrice: 850,
    duration: '3.5 – 4.5 hrs',
    hairIncluded: true,
    badge: 'Lightweight',
    supportsLength: true,
    image: '/images/uploads/service-1796840558704-25cb14.jpg',
  },
  {
    id: 'senegalese-twists',
    name: 'Silk Senegalese Rope Twists',
    category: 'Twists & Locs',
    tagline: 'Sleek, glossy & refined',
    description:
      'Smooth, uniform rope twists with a luminous natural sheen that drape effortlessly and protect fragile ends.',
    basePrice: 950,
    duration: '4.5 – 5 hrs',
    hairIncluded: true,
    badge: null,
    supportsLength: true,
    image: '/images/style-twists.jpg',
  },
  {
    id: 'gel-polish-manicure',
    name: 'Signature Gel Polish Manicure',
    category: 'Nail Bar & Polish',
    tagline: 'Mirror-gloss finish & cuticle care',
    description:
      'Precision Russian-inspired cuticle care, gentle shaping, nourishing hand massage, and chip-resistant UV gel polish in our curated luxury shade palette.',
    basePrice: 250,
    duration: '1 hr',
    hairIncluded: false,
    isNailService: true,
    badge: 'Salon Favorite',
    supportsLength: false,
    image: '/images/style-nails.jpg',
  },
  {
    id: 'biab-builder-gel',
    name: 'BIAB Builder Gel & Polish Overlay',
    category: 'Nail Bar & Polish',
    tagline: 'Strengthening natural nail structure',
    description:
      'Self-leveling builder gel overlay that protects and strengthens natural nails underneath your choice of sheer neutral, terracotta, or classic French polish.',
    basePrice: 400,
    duration: '1.25 hrs',
    hairIncluded: false,
    isNailService: true,
    badge: 'Long-Wear',
    supportsLength: false,
    image: '/images/style-nails.jpg',
  },
  {
    id: 'gel-x-nail-art',
    name: 'Soft Gel-X Extensions & Nail Art',
    category: 'Nail Bar & Polish',
    tagline: 'Lightweight sculpted length & minimalist art',
    description:
      'Full-cover soft gel extensions tailored to almond, coffin, or square shapes, finished with glossy gel polish, chrome glaze, or delicate gold-foil accents.',
    basePrice: 550,
    duration: '1.75 hrs',
    hairIncluded: false,
    isNailService: true,
    badge: 'Custom Art',
    supportsLength: false,
    image: '/images/uploads/service-1796840558705-e75d40.jpg',
  },
  {
    id: 'luxury-pedicure-polish',
    name: 'Botanical Spa Pedicure & Gel Polish',
    category: 'Nail Bar & Polish',
    tagline: 'Soothing soak & glossy finish',
    description:
      'Warm mineral foot soak, sugar-oil exfoliation, gentle heel smoothing, hydrating mask, and long-lasting gel nail polish finish.',
    basePrice: 350,
    duration: '1.15 hrs',
    hairIncluded: false,
    isNailService: true,
    badge: null,
    supportsLength: false,
    image: '/images/style-nails.jpg',
  },
  {
    id: 'scalp-ritual',
    name: 'Botanical Wash, Steam & Silk Blow-Dry',
    category: 'Scalp & Care',
    tagline: 'Pre-braid nourishment ritual',
    description:
      'Clarifying rosemary scalp cleanse, warm honey-avocado steam hydration mask, gentle detangling, and tension-free stretch blow-dry.',
    basePrice: 250,
    duration: '1.25 hrs',
    hairIncluded: false,
    badge: 'Holistic Care',
    supportsLength: false,
    image: '/images/uploads/service-1796840558705-9bee17.jpg',
  },
  {
    id: 'takedown-revive',
    name: 'Gentle Braid Takedown & Detox',
    category: 'Scalp & Care',
    tagline: 'Zero-breakage transition care',
    description:
      'Patient, careful unbraiding paired with shed-hair removal, clarifying wash, deep moisture treatment, and trim refresh.',
    basePrice: 350,
    duration: '2 hrs',
    hairIncluded: false,
    badge: null,
    supportsLength: false,
    image: '/images/uploads/service-1796840558705-dc84c5.jpg',
  },
];

export const LENGTH_OPTIONS = [
  { id: 'mid-back', label: 'Mid-Back', priceDelta: 0, note: 'Standard included' },
  { id: 'waist', label: 'Waist Length', priceDelta: 200, note: '+ZMW 200 · +45 mins' },
  { id: 'thigh', label: 'Butt / Thigh Length', priceDelta: 350, note: '+ZMW 350 · +1.5 hrs' },
];

export const ADD_ONS = [
  {
    id: 'human-boho-curls',
    label: '100% Human Hair Boho Curls',
    price: 350,
    note: 'Soft, reusable deep-wave tendrils',
  },
  {
    id: 'prep-wash',
    label: 'Pre-Braid Wash & Hydration Blow-Dry',
    price: 150,
    note: 'Arrive as you are — we handle prep',
  },
  {
    id: 'hot-oil-scalp',
    label: 'Warm Rosemary & Jojoba Scalp Ritual',
    price: 120,
    note: 'Soothes & seals moisture before parting',
  },
  {
    id: 'chairside-gel-polish',
    label: 'Chairside Gel Polish Manicure (While You Braid)',
    price: 220,
    note: 'Save time with fresh glossy nails during your session',
  },
  {
    id: 'chrome-french-art',
    label: 'Minimalist French Tip or Chrome Nail Glaze',
    price: 100,
    note: 'Pearl glaze, micro-French, or delicate gold accents',
  },
  {
    id: 'beads-cuffs',
    label: 'Brushed Gold Cuffs & Accent Beads',
    price: 80,
    note: 'Curated metallic & natural wood accents',
  },
];

export const LOOKBOOK_ITEMS = [
  {
    id: 'lb-1796806457331',
    title: 'classic wings',
    category: 'Knotless',
    image: '/images/uploads/lookbook-1796840558706-163313.jpg',
    shade: 'Natural Espresso (#1B)',
    duration: 'By Appointment',
    caption: 'Real finish crafted at Chama’s Braids Beauty Salon.',
    featured: false,
  },
  {
    id: 'lb-1796806423095',
    title: 'classic wing',
    category: 'Knotless',
    image: '/images/uploads/lookbook-1796840558706-e3e617.jpg',
    shade: 'Natural Espresso (#1B)',
    duration: 'By Appointment',
    caption: 'Real finish crafted at Chama’s Braids Beauty Salon.',
    featured: false,
  },
  {
    id: 'lb-2',
    title: 'Sunlit Boho Goddess Braids',
    category: 'Boho & Goddess',
    image: '/images/uploads/lookbook-1796840558706-efb222.jpg',
    shade: 'Warm Cocoa Blend (#2 / #4)',
    duration: '5.5 hrs',
    caption: 'Soft wispy human-hair curls woven seamlessly through medium-small knotless braids.',
    featured: false,
  },
  {
    id: 'lb-3',
    title: 'Royal Fulani & Stitch Crown',
    category: 'Cornrows & Fulani',
    image: '/images/uploads/lookbook-1796840558706-c949c8.jpg',
    shade: 'Jet Natural (#1B) + Gold Cuffs',
    duration: '4.5 hrs',
    caption: 'Crisp geometric cornrow symmetry transitioning into supple mid-back braids.',
    featured: false,
  },
  {
    id: 'lb-4',
    title: 'Velvet Mid-Back Passion Twists',
    category: 'Twists & Locs',
    image: '/images/uploads/lookbook-1796840558707-846a17.jpg',
    shade: 'Deep Espresso (#1B / #2)',
    duration: '4 hrs',
    caption: 'Plush, luminous water-wave twists with a soft natural scalp finish.',
    featured: false,
  },
  {
    id: 'lb-6',
    title: 'Glossy Gel Polish & Nail Bar',
    category: 'Nail Bar & Polish',
    image: '/images/uploads/lookbook-1796840558707-d0e1da.jpg',
    shade: 'Terracotta Clay & Champagne French',
    duration: '1 – 1.5 hrs',
    caption: 'Sculpted cuticles, strengthening BIAB builder gel, and high-gloss chip-resistant polish.',
    featured: false,
  },
];

export const PILLARS = [
  {
    number: '01',
    title: 'Tension-Free Artistry',
    description:
      'Your hairline and edges come first. Every braid begins with our gentle knotless feed-in technique—never tight, never pulling, comfortable to sleep in from night one.',
  },
  {
    number: '02',
    title: 'Premium Hair Included',
    description:
      'Skip the beauty supply run. Pre-stretched, itch-free, apple-cider-rinsed braiding hair in shades 1, 1B, 2, 4, and custom blends is included with every braided service.',
  },
  {
    number: '03',
    title: 'Holistic Scalp Rituals',
    description:
      'Protective styling should actually protect. We prep your crown with lightweight botanical oils, moisturizing mousse, and warm towel finishes to keep your hair thriving.',
  },
  {
    number: '04',
    title: 'Unhurried Sanctuary',
    description:
      'No crowded waiting rooms or rushed double-bookings. Enjoy ergonomic chairs, complimentary herbal tea, fast Wi-Fi, and calm conversation tailored to your pace.',
  },
];

export const POLICIES = [
  {
    question: 'Do I need to bring my own braiding hair?',
    answer:
      'No—premium pre-stretched, alkaline-rinsed braiding hair in natural shades (1, 1B, 2, 4, 27, 30) is included with every braiding and twist appointment. For custom ombre colors or 100% human-hair boho curls, simply select the add-on or note your shade when booking.',
  },
  {
    question: 'How should I prep my hair before arriving?',
    answer:
      'Please arrive with freshly washed, fully detangled, product-free, and stretched/blown-dry hair so your parts stay crisp and long-lasting. Prefer us to handle everything? Add our "Pre-Braid Wash & Hydration Blow-Dry" ritual during booking.',
  },
  {
    question: 'What is your booking deposit and rescheduling policy?',
    answer:
      'A ZMW 200 booking retainer secures your chair (via Mobile Money or bank transfer) and goes directly toward your final service total. You may reschedule once at no charge with at least 48 hours notice before your appointment time.',
  },
  {
    question: 'What is the late arrival grace period?',
    answer:
      'We respect your time and every client’s schedule. There is a 15-minute grace period. Arrivals between 15–25 minutes late incur a ZMW 100 late fee; beyond 25 minutes we may need to reschedule so we never rush your braids.',
  },
  {
    question: 'How long will my braids last & how do I maintain them?',
    answer:
      'With proper care—wrapping your hair nightly in a silk or satin scarf/bonnet and misting your scalp lightly with oil—our knotless braids and twists stay neat for 6 to 8 weeks, and stitch cornrows last 3 to 4 weeks.',
  },
];

export const TESTIMONIALS = [
  {
    id: 't-1',
    quote:
      'For the first time ever I left a braiding appointment with zero headache and could put my hair in a bun the very same evening. Chama’s parts are literal art.',
    author: 'Thandiwe M.',
    service: 'Boho Goddess Knotless',
    rating: 5,
  },
  {
    id: 't-2',
    quote:
      'The studio feels like a spa rather than a loud salon. Herbal tea, warm energy, hair already prepped and waiting—my Fulani braids still looked fresh at week five.',
    author: 'Natasha K.',
    service: 'Royal Fulani Tribal Braids',
    rating: 5,
  },
  {
    id: 't-3',
    quote:
      'I have sensitive edges and usually avoid braids, but Chama took such gentle care with my hairline. My hair grew so much while wearing her passion twists.',
    author: 'Chipo L.',
    service: 'Velvet Passion Twists',
    rating: 5,
  },
];

export const STUDIO_INFO = {
  name: 'Tulumbe',
  tagline: 'Luxury Braiding & Nail Studio',
  address: 'Suite 204, 18 Acacia Courtyard, Lusaka & By Appointment',
  phone: '+260 972 718 659',
  whatsappDisplay: '0972718659',
  whatsappNumber: '260972718659',
  email: 'hello@chamasbraids.com',
  instagram: '@chamasbraids',
  hours: [
    { days: 'Tuesday – Friday', time: '08:30 – 18:30' },
    { days: 'Saturday', time: '08:00 – 17:30' },
    { days: 'Sunday & Monday', time: 'Closed (Rest & Private Bridal)' },
  ],
};

export function buildWhatsAppOrderUrl(record) {
  const lines = [
    `Hello Chama’s Braids! I would like to confirm my salon booking:`,
    ``,
    `*Booking Ref:* ${record.reference}`,
    `*Client Name:* ${record.clientName}`,
    `*Phone:* ${record.clientPhone}`,
    record.clientEmail ? `*Email:* ${record.clientEmail}` : null,
    `*Service:* ${record.serviceName}${record.length && record.length !== 'Standard' ? ` (${record.length})` : ''}`,
    record.addOns && record.addOns.length > 0 ? `*Add-ons:* ${record.addOns.join(', ')}` : null,
    record.hairShade && record.hairShade !== 'N/A' ? `*Braiding Hair Shade:* ${record.hairShade}` : null,
    record.nailShade && record.nailShade !== 'N/A' ? `*Nail Polish Shade:* ${record.nailShade}` : null,
    `*Preferred Date:* ${record.dateLabel}`,
    `*Arrival Time:* ${record.timeSlot}`,
    `*Estimated Total:* ${formatZMW(record.totalPrice)}`,
    `*Booking Retainer:* ${formatZMW(record.depositDue || BOOKING_DEPOSIT_ZMW)}`,
    record.notes ? `*Notes:* ${record.notes}` : null,
  ].filter((line) => line !== null);

  return `https://wa.me/${STUDIO_INFO.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export const DEFAULT_HERO_SLIDES = [
  {
    id: 'slide-knotless-long',
    number: '01',
    shortLabel: 'Long Knotless',
    category: 'Signature Knotless',
    title: 'Waist-Length Small Knotless',
    subtitle: 'Featherlight, tension-free parting · Hair included',
    priceAmount: 450,
    serviceId: 'small-knotless',
    image: '/images/client-knotless-long.jpg',
    alt: 'Client at Chama’s Braids wearing long sleek jet-black small knotless braids',
  },
  {
    id: 'slide-copper-twists',
    number: '02',
    shortLabel: 'Copper Twists',
    category: 'Rope Twists',
    title: 'Copper Senegalese Twists',
    subtitle: 'Luminous waist-length chestnut rope twists',
    priceAmount: 950,
    serviceId: 'senegalese-twists',
    image: '/images/client-copper-twists.jpg',
    alt: 'Client at Chama’s Braids wearing long copper-brown Senegalese rope twists',
  },
  {
    id: 'slide-ombre-curls',
    number: '03',
    shortLabel: 'Ombre Curls',
    category: 'Custom Color & Boho',
    title: 'Sunlit Ombre Goddess Curls',
    subtitle: 'Custom honey-blonde & rose-copper curly blends',
    priceAmount: 1450,
    serviceId: 'boho-goddess-knotless',
    image: '/images/client-ombre-curls.jpg',
    alt: 'Clients smiling at Chama’s Braids with custom ombre blonde and copper curly braids',
  },
  {
    id: 'slide-french-curls',
    number: '04',
    shortLabel: 'French Curls',
    category: 'Boho & French Curl',
    title: 'Auburn French Curl Knotless',
    subtitle: 'Crisp square parting with soft cinnamon spiral ends',
    priceAmount: 950,
    serviceId: 'boho-bob',
    image: '/images/client-french-curls.jpg',
    alt: 'Client at Chama’s Braids wearing crisp square-parted auburn French curl braids',
  },
  {
    id: 'slide-medium-knotless',
    number: '05',
    shortLabel: 'Medium Knotless',
    category: 'Everyday Classic',
    title: 'Classic Medium Knotless',
    subtitle: 'Bold, clean geometric parts with zero edge tension',
    priceAmount: 850,
    serviceId: 'medium-knotless',
    image: '/images/client-medium-knotless.jpg',
    alt: 'Client smiling at Chama’s Braids with immaculate medium knotless box braids',
  },
];

export const NAIL_SHADES = [
  'Sheer Champagne Nude',
  'Warm Terracotta Clay',
  'Classic Micro-French Tip',
  'Deep Espresso Gloss',
  'Pearl Glazed Donut',
  'Burgundy Velvet',
  'Choose Shade at the Nail Bar',
];

export const TIME_SLOTS = ['08:30 AM', '10:00 AM', '12:30 PM', '02:00 PM'];
