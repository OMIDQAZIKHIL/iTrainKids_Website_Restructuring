const GENERAL_PHONE = '+603 2733 0337';
const GENERAL_EMAIL = 'info@itrainkids.com';

function googleMapsQuery(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export const LOCATION_NAV_GROUPS = [
  {
    title: 'Worldwide',
    items: [
      { label: 'iTrainKids Worldwide', slug: 'locations', href: '/locations' },
    ],
  },
  {
    title: 'Malaysia',
    items: [
      { label: 'iTrainKids Malaysia', slug: 'malaysia', href: '/locations/malaysia' },
      { label: 'iTrainKids @ iTrain', slug: 'itrain', href: '/locations/itrain' },
      { label: 'iTrainKids @ Bukit Jalil', slug: 'bukit-jalil', href: '/locations/bukit-jalil' },
      { label: 'iTrainKids @ Kepong', slug: 'kepong', href: '/locations/kepong' },
      { label: 'iTrainKids @ Cheras', slug: 'cheras', href: '/locations/cheras' },
      { label: 'iTrainKids @ JB', slug: 'jb', href: '/locations/jb' },
    ],
  },
  {
    title: 'Asia',
    items: [
      { label: 'iTrainKids Vietnam', slug: 'vietnam', href: '/locations/vietnam' },
      { label: 'iTrainKids Cambodia', slug: 'cambodia', href: '/locations/cambodia' },
      { label: 'iTrainKids Bhutan', slug: 'bhutan', href: '/locations/bhutan' },
      { label: 'iTrainKids Mongolia', slug: 'mongolia', href: '/locations/mongolia' },
    ],
  },
];

export const LOCATION_MENU_GROUPS = [
  {
    title: 'Worldwide',
    href: '/locations',
    label: 'iTrainKids Worldwide',
  },
  {
    title: 'Malaysia',
    href: '/locations/malaysia',
    label: 'iTrainKids Malaysia',
    branches: [
      { label: 'iTrainKids @ iTrain', href: '/locations/itrain' },
      { label: 'iTrainKids @ Bukit Jalil', href: '/locations/bukit-jalil' },
      { label: 'iTrainKids @ Kepong', href: '/locations/kepong' },
    ],
  },
  {
    title: 'Asia',
    items: [
      { label: 'iTrainKids Vietnam', href: '/locations/vietnam' },
      { label: 'iTrainKids Cambodia', href: '/locations/cambodia' },
      { label: 'iTrainKids Bhutan', href: '/locations/bhutan' },
      { label: 'iTrainKids Mongolia', href: '/locations/mongolia' },
    ],
  },
];

export const WORLDWIDE_OVERVIEW = {
  slug: 'locations',
  eyebrow: 'Worldwide',
  title: 'iTrainKids Worldwide',
  subtitle: 'A single global brand with local learning experiences across Asia.',
  description:
    'Use the worldwide page to explore every iTrainKids location, compare countries, and jump into the branch that fits your child best.',
  heroBullets: [
    'Modern coding, STEAM, and robotics programmes',
    'Consistent learning experience across every campus',
    'Responsive support for parents and schools',
  ],
  stats: [
    { value: '5+', label: 'Countries' },
    { value: '10', label: 'Locations' },
    { value: '20+', label: 'Programmes' },
    { value: '1', label: 'Shared brand system' },
  ],
  mapQuery: 'iTrainKids worldwide locations',
  contact: {
    phone: GENERAL_PHONE,
    email: GENERAL_EMAIL,
    whatsapp: 'https://wa.link/ijjlze',
  },
  ctas: [
    { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
    { label: 'Contact Us', href: '/#contact', variant: 'secondary' },
  ],
};

export const LOCATION_PAGES = [
  {
    slug: 'malaysia',
    eyebrow: 'Country Hub',
    title: 'iTrainKids Malaysia',
    subtitle: 'Five branches across Kuala Lumpur and Johor Bahru — find the one nearest to you.',
    description:
      'Malaysia is the home of iTrainKids. With branches in KL Trillion (iTrain), Bukit Jalil, Kepong, Cheras and Johor Bahru, there is always a campus close to your family.',
    addressLabel: 'Malaysia — 5 branches',
    address: 'Branches across Kuala Lumpur and Johor Bahru',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: GENERAL_PHONE,
    email: GENERAL_EMAIL,
    mapQuery: 'iTrainKids Malaysia Kuala Lumpur',
    heroBullets: [
      '5 branches — iTrain, Bukit Jalil, Kepong, Cheras, JB',
      'Consistent curriculum and instructor quality at every campus',
      'Central HQ support for all Malaysian families',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'WhatsApp', href: 'https://wa.link/ijjlze', variant: 'secondary', external: true },
    ],
    related: [
      { label: 'iTrainKids @ iTrain',      slug: 'itrain' },
      { label: 'iTrainKids @ Bukit Jalil', slug: 'bukit-jalil' },
      { label: 'iTrainKids @ Kepong',      slug: 'kepong' },
      { label: 'iTrainKids @ Cheras',      slug: 'cheras' },
      { label: 'iTrainKids @ JB',          slug: 'jb' },
    ],
  },
  {
    slug: 'itrain',
    eyebrow: 'Malaysia Branch',
    title: 'iTrainKids @ iTrain',
    subtitle: 'Our flagship KL Trillion centre for coding, STEAM, and robotics classes.',
    description:
      'Located in the heart of Kuala Lumpur at KL Trillion, this is the iTrainKids headquarters campus offering the full range of programmes for children aged 6–17.',
    addressLabel: 'KL Trillion, Kuala Lumpur',
    address: 'C-L19-8, KL Trillion, 338 Jalan Tun Razak, 50400 Kuala Lumpur',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: '+6012 798 0622',
    email: GENERAL_EMAIL,
    mapQuery: 'KL Trillion 338 Jalan Tun Razak Kuala Lumpur',
    heroBullets: [
      'Flagship campus in the heart of KL',
      'Full range of coding, STEAM & robotics programmes',
      'Experienced instructors and small class sizes',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Call Branch', href: 'tel:+60127980622', variant: 'secondary', external: true },
    ],
    related: [
      { label: 'Back to Malaysia', slug: 'malaysia' },
    ],
  },
  {
    slug: 'bukit-jalil',
    eyebrow: 'Malaysia Branch',
    title: 'iTrainKids @ Bukit Jalil',
    subtitle: 'Our Bukit Jalil campus — coding, STEAM and robotics in southern KL.',
    description:
      'Situated in the thriving Bukit Jalil township, this branch gives families in southern Kuala Lumpur easy access to the full iTrainKids curriculum.',
    addressLabel: 'Bukit Jalil, Kuala Lumpur',
    address: '11-15-1, Jalan Perkasa 15, Bukit Jalil, 57000 Kuala Lumpur',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: '+60179779186',
    email: GENERAL_EMAIL,
    mapQuery: '11-15-1 Jalan Perkasa 15 Bukit Jalil 57000 Kuala Lumpur',
    heroBullets: [
      'Convenient Kuala Lumpur access',
      'Direct branch phone number provided',
      'Best for coding and STEAM sessions',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Call Branch', href: 'tel:+60179779186', variant: 'secondary', external: true },
    ],
    related: [{ label: 'Back to Malaysia', slug: 'malaysia' }],
  },
  {
    slug: 'kepong',
    eyebrow: 'Malaysia Branch',
    title: 'iTrainKids @ Kepong',
    subtitle: 'Bringing world-class coding and STEAM education to the Kepong community.',
    description:
      'The Kepong branch serves families in the northern Kuala Lumpur area, offering the same high-quality iTrainKids programmes in a convenient local setting.',
    addressLabel: 'Kepong, Kuala Lumpur',
    address: 'Kepong, Kuala Lumpur',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: GENERAL_PHONE,
    email: GENERAL_EMAIL,
    mapQuery: 'Kepong Kuala Lumpur',
    heroBullets: [
      'Convenient location for Kepong and Sri Damansara families',
      'Full coding, STEAM and robotics curriculum',
      'Contact us for class schedules and enrolment',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Contact Us', href: '/#contact', variant: 'secondary' },
    ],
    related: [{ label: 'Back to Malaysia', slug: 'malaysia' }],
  },
  {
    slug: 'cheras',
    eyebrow: 'Malaysia Branch',
    title: 'iTrainKids @ Cheras',
    subtitle: 'Empowering young coders and innovators in the Cheras community.',
    description:
      'The Cheras branch brings iTrainKids\' award-winning STEM and coding programmes to families in the Cheras and Kajang corridor of Kuala Lumpur.',
    addressLabel: 'Cheras, Kuala Lumpur',
    address: 'Cheras, Kuala Lumpur',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: GENERAL_PHONE,
    email: GENERAL_EMAIL,
    mapQuery: 'Cheras Kuala Lumpur',
    heroBullets: [
      'Serving families in the Cheras and Kajang corridor',
      'Hands-on coding, robotics and STEAM classes',
      'Contact us for the latest schedule and availability',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Contact Us', href: '/#contact', variant: 'secondary' },
    ],
    related: [{ label: 'Back to Malaysia', slug: 'malaysia' }],
  },
  {
    slug: 'jb',
    eyebrow: 'Malaysia Branch',
    title: 'iTrainKids @ JB',
    subtitle: 'iTrainKids in Johor Bahru — coding and STEAM for southern Malaysia.',
    description:
      'Located in the vibrant Mount Austin area of Johor Bahru, this branch brings the full iTrainKids experience to families in southern Malaysia.',
    addressLabel: 'Mount Austin, Johor Bahru',
    address: '21-01, Jalan Austin Heights 3/1, Taman Mount Austin, 81100 Johor Bahru',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: '+60137678800',
    email: GENERAL_EMAIL,
    mapQuery: 'Mount Austin Johor Bahru',
    heroBullets: [
      'Conveniently located in Taman Mount Austin, JB',
      'Full range of coding, STEAM and robotics classes',
      'Direct branch line available for quick enquiries',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Call Branch', href: 'tel:+60137678800', variant: 'secondary', external: true },
    ],
    related: [{ label: 'Back to Malaysia', slug: 'malaysia' }],
  },
  {
    slug: 'vietnam',
    eyebrow: 'International Branch',
    title: 'iTrainKids Vietnam',
    subtitle: 'Our Ho Chi Minh City centre for coding and STEAM learning.',
    description:
      'This international page uses the same structure as the Malaysian pages so the experience feels consistent across regions.',
    addressLabel: 'Branch address',
    address: '9, Cong Hua, Ward 4, Tan Binh District, HCMC, Viet Nam',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: '+84902 617 013',
    email: 'Oanh@itrainkids.com',
    mapQuery: 'Tan Binh District Ho Chi Minh City',
    heroBullets: [
      'Localized page for Vietnam families',
      'Direct branch email included',
      'Map opens to the Ho Chi Minh City area',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Call Branch', href: 'tel:+84902617013', variant: 'secondary', external: true },
    ],
    related: [{ label: 'View Worldwide', slug: 'locations' }],
  },
  {
    slug: 'cambodia',
    eyebrow: 'International Branch',
    title: 'iTrainKids Cambodia',
    subtitle: 'A modern placeholder page ready for Cambodia branch details.',
    description:
      'If the exact Cambodia branch address changes later, the page structure can stay the same and only the content needs updating.',
    addressLabel: 'Branch details',
    address: 'Cambodia',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: GENERAL_PHONE,
    email: GENERAL_EMAIL,
    mapQuery: 'Cambodia',
    heroBullets: [
      'Modern placeholder until final branch details are confirmed',
      'Google Maps search still works for the country',
      'Branding matches every other location page',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Contact Us', href: '/#contact', variant: 'secondary' },
    ],
    related: [{ label: 'View Worldwide', slug: 'locations' }],
  },
  {
    slug: 'bhutan',
    eyebrow: 'International Branch',
    title: 'iTrainKids Bhutan',
    subtitle: 'Our Thimphu location for young creators and future innovators.',
    description:
      'This page keeps the Bhutan contact details front and center while using the same hero, map, and CTA pattern.',
    addressLabel: 'Branch address',
    address: 'KTM Building, Changangkha, Thimphu, Bhutan',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: '+975 02 335378',
    email: 'bhutan@itrainkids.com',
    mapQuery: 'Thimphu Bhutan',
    heroBullets: [
      'Existing Bhutan details preserved',
      'Map opens to Thimphu',
      'Email and phone are visible for quick contact',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Call Branch', href: 'tel:+97502335378', variant: 'secondary', external: true },
    ],
    related: [{ label: 'View Worldwide', slug: 'locations' }],
  },
  {
    slug: 'mongolia',
    eyebrow: 'International Branch',
    title: 'iTrainKids Mongolia',
    subtitle: 'A dedicated location page template for Mongolia.',
    description:
      'The Mongolia page uses the same design system and leaves room for exact branch details to be added later.',
    addressLabel: 'Branch details',
    address: 'Mongolia',
    hours: '9:00AM – 6:00PM (Mon – Sat)',
    phone: GENERAL_PHONE,
    email: GENERAL_EMAIL,
    mapQuery: 'Mongolia',
    heroBullets: [
      'Country-specific landing page',
      'Google Maps search placeholder for now',
      'Consistent brand styling across the network',
    ],
    ctas: [
      { label: 'Enroll Now', href: '/#contact', variant: 'primary' },
      { label: 'Contact Us', href: '/#contact', variant: 'secondary' },
    ],
    related: [{ label: 'View Worldwide', slug: 'locations' }],
  },
];

export function getLocationPage(slug) {
  if (slug === 'locations') {
    return WORLDWIDE_OVERVIEW;
  }
  return LOCATION_PAGES.find(page => page.slug === slug) || null;
}

export function getLocationMapUrl(query) {
  return googleMapsQuery(query);
}
