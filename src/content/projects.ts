/**
 * Projects shown in each room. Branding (Fidelina, ouissadane, print²rek) and the websites (Fidelina, ORFINE, VYNE STORE) are real work. The rest still show EXAMPLES (concept: true)
 * until the real projects arrive: replace them and set concept: false. Every concept stays labelled "Concept" on the site.
 *
 * - mark: what is drawn on the sheet (a letter or short monogram) until there is an image
 * - palette: the brand colours, shown as swatches on the sheet
 * - image: optional, a picture of the work in /public/work/... (replaces the drawn mark)
 * - pixo: what PIXO says when you point at this sheet (short, under ~30 characters per line)
 */
export type Project = {
  id: string;
  room: "brand" | "social" | "print" | "web";
  title: string;
  client: string;
  year: number;
  summary: string;
  deliverables: string[];
  mark: string;
  palette: string[];
  image?: string;
  pixo: [string, string?];
  concept: boolean;
  /** (old Social media posts, not used any more: CH 02 is the YouTube thumbnails, see thumbnails.ts) */
  handle?: string;
  headline?: string;
  likes?: number;
  /** Posters & Print: the printed format, and the poster's proportion (width / height) on the wall */
  format?: string;
  aspect?: number;
  /** Web & UI: the address shown in the browser window, and the real link to the live site (when there is one) */
  url?: string;
  live?: string;
  /** Web & UI: the site's logo (svg/png), shown in the browser tab and the dock instead of the mark */
  logo?: string;
  /** Web & UI: the short line under the big headline of the site */
  sub?: string;
  /** one case study shown on several sheets: what this sheet shows (on the sheet, instead of the title) */
  part?: string;
  /** "contain": the whole image is shown on the sheet, on paper (for a logo); default: it fills the sheet */
  imageFit?: "contain";
  /** the case study, opened: images and videos (.mp4) in /public/work/..., shown in order */
  gallery?: { src: string; alt: string }[];
};

// ---------- Branding: Fidelina, one real case study, one sheet on the drafting table
const FIDELINA = {
  room: "brand" as const,
  title: "Fidelina",
  client: "Fidelina, digital loyalty card",
  year: 2026,
  summary:
    "Fidelina is a digital loyalty card for shops in Morocco. The mark is an F that loops like a ring and comes back to where it started, like a customer who comes back to the shop. From the first sketch to the final curves, the Night Green colours, the NFC card, the app and the social media kit: every detail was made so the brand is clear, easy to remember, and lives on the customer's phone before it lives on a wall.",
  deliverables: ["Logo & symbol", "Construction grid", "Colours & typography", "Logo versions & app icon", "NFC card", "App & web mockups", "Social media kit"],
  mark: "F",
  palette: ["#06120C", "#1B6142", "#59C083", "#A8EFC6", "#E9A23B"],
  concept: false,
  gallery: [
    { src: "/work/fidelina/01-cover.png", alt: "Fidelina: the NFC loyalty card and the app on a phone" },
    { src: "/work/fidelina/02-symbol.mp4", alt: "The Fidelina symbol, animated" },
    { src: "/work/fidelina/03-construction.mp4", alt: "How the symbol is built, on its grid" },
    { src: "/work/fidelina/04-mockups.mp4", alt: "The brand on the NFC card, the app, a cup and the website" },
    { src: "/work/fidelina/05-social-kit.png", alt: "The social media kit: Instagram grid and posts" },
    { src: "/work/fidelina/06-colors-type.png", alt: "Night Green colours and the Readex Pro and Poppins typefaces" },
    { src: "/work/fidelina/07-logo-versions.png", alt: "Logo versions: primary, reversed, mono, app icon, symbol and accent" },
    { src: "/work/fidelina/08-reveal.mp4", alt: "The logo reveal" },
  ],
};

// ---------- Branding: ouissadane, my own name and logo (the brand of this portfolio), one sheet after Fidelina
const OUISSADANE = {
  room: "brand" as const,
  title: "ouissadane",
  client: "My own brand, personal logo",
  year: 2026,
  summary:
    "My own name as a logo. Every letter of ouissadane is drawn from the same two shapes, a circle and a line, at the same height and the same stroke. The only light is one blue dot on the i, like a screen turning on. The symbol is ou., the first two letters with that dot after them: easy to remember, and clear as an app icon, a profile picture or on a card. This portfolio wears it, and PIXO shows you around.",
  deliverables: ["Logotype (monoline, drawn by hand)", "Symbol ou.", "Construction grid", "Colours & typography", "Logo versions & app icon", "Business card, favicon & pin mockups", "This portfolio, branded and built"],
  mark: "ou",
  palette: ["#060D1C", "#0D1D3A", "#4DA3FF", "#8CC6FF", "#E6EFFF"],
  concept: false,
  gallery: [
    { src: "/work/ouissadane/01-cover.png", alt: "ouissadane: the logo on a business card, next to the portfolio on a laptop" },
    { src: "/work/ouissadane/02-symbol.mp4", alt: "The ou. symbol, drawn line by line" },
    { src: "/work/ouissadane/03-construction.mp4", alt: "How the letters are built from circles and lines, on their grid" },
    { src: "/work/ouissadane/04-mockups.mp4", alt: "The brand on a business card, Instagram, a browser tab, a pin and the website" },
    { src: "/work/ouissadane/05-portfolio.mp4", alt: "The portfolio on a laptop and a phone, chapter by chapter" },
    { src: "/work/ouissadane/06-colors-type.png", alt: "Phosphor colours and the typefaces" },
    { src: "/work/ouissadane/07-logo-versions.png", alt: "Logo versions: primary, light, mono, app icon, symbol and accent" },
    { src: "/work/ouissadane/08-reveal.mp4", alt: "The logo reveal" },
  ],
};

const PRINT2REK = {
  room: "brand" as const,
  title: "print²rek",
  client: "print²rek, clothing print brand",
  year: 2025,
  summary:
    "A logo for a Moroccan brand that prints on clothes. A short name in a bold italic, leaning forward, and one signature: a purple ² raised above the line like a fresh print on cotton. A full stop closes the word. The brand lives on T-shirts, hang tags, totes and Instagram, and the size label is printed inside the neck, so every shirt carries the logo.",
  deliverables: ["Logotype", "The ² mark", "Construction", "Colours & typography (Graphik)", "Logo versions & p² icon", "Size label printed in the neck", "T-shirt, hang tag, tote & Instagram mockups"],
  mark: "p²",
  palette: ["#0B090A", "#6C44CC", "#F4F2EE", "#B9A3F2", "#1E1B21"],
  concept: false,
  gallery: [
    { src: "/work/print2rek/01-cover.png", alt: "print²rek: the logo on a white and a black T-shirt, with a hang tag" },
    { src: "/work/print2rek/02-mark.mp4", alt: "The logo types itself in, then the camera moves onto the purple ²" },
    { src: "/work/print2rek/03-construction.mp4", alt: "How the logo is built: guide lines, a 5.5° slant, the ² and the full stop" },
    { src: "/work/print2rek/04-mockups.mp4", alt: "The brand on a back print, Instagram, hang tags, a tote bag and three T-shirt colours" },
    { src: "/work/print2rek/05-size-label.mp4", alt: "The size label, printed inside the neck of a T-shirt" },
    { src: "/work/print2rek/06-colors-type.png", alt: "Ink, print purple, cotton, lilac and charcoal, with the Graphik typeface" },
    { src: "/work/print2rek/07-logo-versions.png", alt: "Logo versions: primary, light, purple, mono, p² icon and the ² mark" },
    { src: "/work/print2rek/08-reveal.mp4", alt: "The logo reveal: not just fashion, it's your identity" },
  ],
};

export const PROJECTS: Project[] = [
  // one sheet per brand: its logo on the sheet, the whole case study when opened
  { ...FIDELINA, id: "fidelina-logo", image: "/work/fidelina/symbol.svg", imageFit: "contain", pixo: ["An F that loops back,", "like a loyal customer."] },
  { ...OUISSADANE, id: "ouissadane-logo", image: "/work/ouissadane/wordmark-ink.svg", imageFit: "contain", pixo: ["My human's own name,", "drawn with circles."] },
  { ...PRINT2REK, id: "print2rek-logo", image: "/work/print2rek/logo-ink.svg", imageFit: "contain", pixo: ["A little purple two.", "Printed on cotton."] },
];

// ---------- Posters & Print: real social media posters (public/work/posters, web copies of public/work/posts)
// Five are pasted on the painted wall (POSTER_WALL, in that order); "See all" on the wall opens every one.
type Poster = Pick<Project, "id" | "title" | "client" | "year" | "summary" | "deliverables" | "mark" | "palette" | "pixo"> & { aspect: number };
const poster = (p: Poster): Project => ({
  ...p,
  room: "print",
  concept: false,
  format: "Social media post",
  image: `/work/posters/${p.id}.jpg`,
  gallery: [{ src: `/work/posters/${p.id}.jpg`, alt: `${p.title}: ${p.summary}` }],
});
const CHICKEN = { client: "Chicken Man, burgers & sandwiches", mark: "CM" };
const ELHOUT = { client: "Al Hout, phone shop", mark: "AH" };
const OSV = { client: "OSV Mediouna, scout & youth association", mark: "OSV" };
PROJECTS.push(
  poster({ ...CHICKEN, id: "chickenman-eid", title: "Eid al-Adha greeting", year: 2025, aspect: 0.8,
    summary: "An Eid al-Adha post for a burger restaurant: golden lanterns, a crescent moon and hand-lettered Arabic calligraphy on a deep red night.",
    deliverables: ["Social media post", "Arabic lettering", "Art direction"], palette: ["#5a0f0f", "#d9a441", "#f4d58d", "#2a0707"],
    pixo: ["Eid mubarak!", "Save me a burger."] }),
  poster({ ...OSV, id: "osv-nostalgia", title: "Nostalgia of the old days", year: 2025, aspect: 0.75,
    summary: "An event poster for an evening of childhood memories: the cartoon heroes of a generation around an old TV set.",
    deliverables: ["Event poster", "Illustration layout", "Social media post"], palette: ["#0b2a4a", "#ffd200", "#e8f1ff", "#c0392b"],
    pixo: ["I grew up on Spacetoon.", "Well, my human did."] }),
  poster({ ...ELHOUT, id: "elhout-samsung-a35", title: "Samsung A35 offer", year: 2025, aspect: 0.8,
    summary: "\"Don't let the chance sink\": a whale carries the new Samsung A35 up from the deep, with both prices in clear blue tags.",
    deliverables: ["Product ad", "Photo compositing", "Social media post"], palette: ["#0a4f6b", "#1e9bd7", "#eaf6fb", "#06263a"],
    pixo: ["A whale delivered it.", "Fast shipping."] }),
  poster({ ...OSV, id: "osv-french-class", title: "Back to school: French class", year: 2025, aspect: 0.8,
    summary: "A bright announcement for a free French class for children after the school holidays, with the teacher, the time and the place.",
    deliverables: ["Announcement poster", "Social media post"], palette: ["#e9f7ff", "#e8432d", "#f5c33b", "#1d3557"],
    pixo: ["Bonjour!", "That's all I know."] }),
  poster({ ...OSV, id: "osv-teachers-day", title: "World Teachers' Day", year: 2025, aspect: 0.8,
    summary: "A warm thank-you on October 5th to the people who plant knowledge and hope in the hearts of the young.",
    deliverables: ["Social media post", "Photo retouching"], palette: ["#3a2a1e", "#e0a95c", "#f6efe6", "#1f3a5f"],
    pixo: ["Thank you, teachers.", "Mine was a manual."] }),
  poster({ ...CHICKEN, id: "chickenman-ramadan", title: "Ramadan Kareem", year: 2025, aspect: 0.8,
    summary: "A Ramadan greeting where the crescent moon holds the restaurant's burger, framed with lanterns and gold.",
    deliverables: ["Social media post", "Art direction"], palette: ["#6b1414", "#d9a441", "#f4d58d", "#3b0a0a"],
    pixo: ["Ftour is ready.", "I'll just watch."] }),
  poster({ ...ELHOUT, id: "elhout-iphone-15", title: "iPhone 15 Pro Max, used", year: 2025, aspect: 0.8,
    summary: "\"Used, with the soul of new\": the phone stands in the sand like a treasure while whales swim behind it.",
    deliverables: ["Product ad", "Photo compositing", "Social media post"], palette: ["#e7c79a", "#1e9bd7", "#ffffff", "#5a4630"],
    pixo: ["Pre-loved.", "Like my motherboard."] }),
  poster({ ...ELHOUT, id: "elhout-honor-pad", title: "HONOR Pad X8a", year: 2025, aspect: 0.8,
    summary: "The tablet floats over the sea between two jumping whales, with the specs and the price in one clean line.",
    deliverables: ["Product ad", "Photo compositing", "Social media post"], palette: ["#bfe3f5", "#1e9bd7", "#ffffff", "#123a52"],
    pixo: ["Big screen.", "My kind of friend."] }),
  poster({ ...ELHOUT, id: "elhout-iphone-16", title: "iPhone 16 Pro Max", year: 2025, aspect: 0.8,
    summary: "\"We brought it back to life\": the iPhone rises out of a crashing wave on a clean white background.",
    deliverables: ["Product ad", "Photo compositing", "Social media post"], palette: ["#f4f4f2", "#1e7fc4", "#d8c2a8", "#0d3b5c"],
    pixo: ["It survived the sea.", "I wouldn't."] }),
  poster({ ...OSV, id: "osv-champions", title: "Congratulations, champions", year: 2025, aspect: 0.75,
    summary: "A congratulations poster for the young football team that won the Morocco Cup, framed in navy and gold.",
    deliverables: ["Social media post", "Layout"], palette: ["#0f1b33", "#d4af37", "#f2f2f2", "#c0392b"],
    pixo: ["Champions!", "I cheered in binary."] }),
  poster({ id: "coffre-fort", title: "Your safety deserves the best", client: "Coffre Fort Mustapha, safes", mark: "CF", year: 2024, aspect: 1,
    summary: "A sober product post for a safe maker: the 200 kg safe under a spotlight, with its real size on the sides.",
    deliverables: ["Product ad", "Social media post"], palette: ["#0d0d0d", "#9a9a9a", "#f0f0f0", "#3a3a3a"],
    pixo: ["200 kg.", "I'm not lifting that."] })
);
/** the posters pasted on the wall, in this order (the rest are in "See all") */
export const POSTER_WALL = ["chickenman-eid", "osv-nostalgia", "elhout-samsung-a35", "osv-french-class", "osv-teachers-day"];

// ---------- Web & UI (shown as browser windows on PIXO's desktop)
PROJECTS.push(
  {
    id: "fidelina-web",
    room: "web",
    title: "Fidelina website",
    client: "Fidelina",
    year: 2026,
    summary:
      "Fidelina is a digital loyalty card for small shops in Morocco: customers scan a QR code at the counter and get their card on their phone, with no app to install. The landing page speaks to café, snack, barber and pastry-shop owners in Moroccan Darija with a touch of French, and turns them into WhatsApp and Instagram conversations. I designed and built the whole page, from the Night Green identity to the code. The part I'm proudest of is the interactive demo: in six steps a visitor designs a card, signs up a customer by QR, adds points at the counter, gives the gift and sees the dashboard, with animations and synthesized sound. Fully responsive from 320 px phones to wide desktops, with no cookies, trackers or third-party scripts.",
    deliverables: ["UX", "UI design", "Development", "Responsive", "Animations", "Interactive demo", "SEO"],
    mark: "F",
    palette: ["#06120C", "#59C083", "#1E2922", "#F7F5F0", "#E9A23B"],
    image: "/work/fidelina-web/site-full.jpg",
    logo: "/work/fidelina/symbol.svg",
    pixo: ["I got a free coffee. Twice.", "No app. I checked my pockets."],
    concept: false,
    format: "Landing page",
    url: "fidelina.ma",
    live: "https://fidelina.ma/",
    headline: "خلّي الكليان ديالك يرجع.",
    sub: "كارطة الوفاء فالتيليفون ديال الكليان: بلا أبليكاسيون، بلا كلمة سر.",
    gallery: [
      { src: "/work/fidelina-web/01-cover.jpg", alt: "Fidelina homepage hero in dark green: the headline in Darija next to a phone showing a café loyalty card" },
      { src: "/work/fidelina-web/02-scroll.mp4", alt: "The Fidelina homepage scrolling from the hero through the demo, features, activities, FAQ and plans to the footer" },
      { src: "/work/fidelina-web/03-mobile.jpg", alt: "Three mobile screens of the Fidelina site: the hero, the ready-made cards per activity, and the plans" },
      { src: "/work/fidelina-web/04-demo-card-design.mp4", alt: "Interactive demo: switching activity, colour and progress style updates the loyalty card live on the phone" },
      { src: "/work/fidelina-web/05-demo-signup.mp4", alt: "Interactive demo: the customer scans the counter QR, fills the form and gets the card on their phone" },
      { src: "/work/fidelina-web/06-demo-points-reward.mp4", alt: "Interactive demo: the cashier scans the card, visits add up to the reward, and the gift is confirmed with confetti" },
      { src: "/work/fidelina-web/07-plans.jpg", alt: "The three Fidelina plans (Essentiel, Pro, Business) with a WhatsApp button on each" },
    ],
  },
  {
    id: "orfine-web",
    room: "web",
    title: "ORFINE website",
    client: "ORFINE, dermocosmetics since 1997",
    year: 2026,
    summary:
      "ORFINE is a Moroccan dermocosmetics brand trusted by families for more than 25 years. Its new website presents the whole range (sun protection, face care, hair care, make-up and serums) as a clean, bright catalogue: ranges, product pages with usage instructions and pharmacy prices, routines, the lab's story and a skin-imperfections guide. Visitors find a product in a few keystrokes with the live search, and every page leads to a WhatsApp conversation with the brand. The design keeps the brand's rose and soft pink, with generous white space so the product visuals stay the star, and it works from small phones to wide desktops.",
    deliverables: ["UX", "UI design", "Development", "Responsive", "Live search", "Product catalogue"],
    mark: "O",
    palette: ["#FCFAF9", "#C10A4E", "#121212", "#F6CFDD"],
    image: "/work/orfine-web/site-full.jpg",
    logo: "/work/orfine-web/logo-icon.png",
    pixo: ["SPF 50+. For my screen.", "I searched 'solaire'. Found sun."],
    concept: false,
    format: "Website",
    url: "orfine.ma",
    live: "https://orfine.ma/",
    headline: "La beauté révélée\npar le soin.",
    sub: "Des soins experts pour une peau plus belle, plus saine et plus lumineuse.",
    gallery: [
      { src: "/work/orfine-web/01-cover.jpg", alt: "ORFINE homepage hero: La beauté révélée par le soin, the full range of products next to a smiling woman" },
      { src: "/work/orfine-web/02-scroll.mp4", alt: "The ORFINE homepage scrolling from the hero through the ranges, products, ORFINE Club and routines to the footer" },
      { src: "/work/orfine-web/03-mobile.jpg", alt: "Three mobile screens of the ORFINE site: the homepage, all products, and the Orfine Opaque product page" },
      { src: "/work/orfine-web/04-search-carousel.mp4", alt: "Live search: typing solaire shows the Sun Protection collection and its products, then the product carousel slides" },
      { src: "/work/orfine-web/05-shop-product.mp4", alt: "From the Tous les produits catalogue to the Orfine Opaque product page, with its description and related products" },
      { src: "/work/orfine-web/06-mobile-menu.mp4", alt: "On a phone: the full-screen menu opens and closes, then the homepage scrolls to the footer" },
      { src: "/work/orfine-web/07-collection.jpg", alt: "The Tous les produits catalogue page: 11 products with their range and a link to each" },
      { src: "/work/orfine-web/08-product.jpg", alt: "The Orfine Opaque product page: big visual, range label, title and description" },
    ],
  },
  {
    id: "vyne-web",
    room: "web",
    title: "VYNE STORE website",
    client: "VYNE STORE, conscious apparel",
    year: 2026,
    summary:
      "VYNE STORE is an online clothing store for calm, natural essentials: knitwear, loungewear, jackets, shoes and accessories. I built the whole shop, from the storefront to the back office: a React storefront with a cinematic hero and a sticky storytelling section, a catalogue with categories, filters and live search, product details with photos, colours and sizes, a sliding cart drawer and a cash-on-delivery checkout, plus customer accounts. Behind it, a Laravel API and database run the products, stock, orders and customers, and an admin dashboard lets the owner and the staff run the shop: sales overview and charts, products with their variants and pictures, stock, orders from placement to delivery, customers, coupons, shipping, the home page content, staff roles and an audit log. The design keeps a quiet black-and-cream palette with an editorial serif, so the clothes stay the star, and it works from small phones to wide desktops.",
    deliverables: ["UX", "UI design", "Front-end", "Back-end API", "Database", "Admin dashboard", "Responsive"],
    mark: "V",
    palette: ["#F3EFE8", "#111111", "#1A1A1A", "#C8B79E"],
    image: "/work/vyne-web/site-full.jpg",
    logo: "/work/vyne-web/logo-icon.png",
    pixo: ["Size L. For my antenna.", "Added to cart. Kept the box."],
    concept: false,
    format: "E-commerce",
    url: "vynestore.ma",
    headline: "Wear Your\nEnergy.",
    sub: "Sustainable, organic garments crafted to support your daily flow.",
    gallery: [
      { src: "/work/vyne-web/01-cover.jpg", alt: "VYNE STORE homepage hero: the glowing VYNE STORE sign above the shop entrance with the headline Wear Your Energy" },
      { src: "/work/vyne-web/02-scroll.mp4", alt: "The VYNE STORE homepage scrolling from the hero through the storytelling section, categories and new arrivals to the footer" },
      { src: "/work/vyne-web/03-mobile.jpg", alt: "Three mobile screens of the VYNE STORE site: the hero, the shop with category filters, and a product page" },
      { src: "/work/vyne-web/04-product-cart.mp4", alt: "From the shop to the Faux Suede Bomber Jacket: browsing its photos, picking size L, adding it to the cart and opening the cart drawer" },
      { src: "/work/vyne-web/05-search.mp4", alt: "Live search on the shop: typing jacket shows the matching products" },
      { src: "/work/vyne-web/06-mobile.mp4", alt: "On a phone: the menu opens and closes, then the homepage scrolls" },
      { src: "/work/vyne-web/07-shop.jpg", alt: "The Shop page: category filters and the product grid with prices in dirhams" },
      { src: "/work/vyne-web/08-product.jpg", alt: "A product page: big photo, thumbnails, colours, sizes and the Add to Cart button" },
      { src: "/work/vyne-web/09-cart.jpg", alt: "The cart drawer with the Faux Suede Bomber Jacket, size L, the subtotal and Proceed to checkout" },
      { src: "/work/vyne-web/10-dashboard.mp4", alt: "The admin dashboard: the overview with revenue and orders charts, the products list, a product's form with its variants and pictures, the orders, an order and the inventory" },
      { src: "/work/vyne-web/11-dash-overview.jpg", alt: "Dashboard overview over 12 months: revenue, orders, average order, new customers, charts, recent orders and best sellers" },
      { src: "/work/vyne-web/12-dash-orders.jpg", alt: "The orders list with search, status, payment and date filters, each order's customer, total, payment and status" },
      { src: "/work/vyne-web/13-dash-order.jpg", alt: "An order's page: items and totals, cash-on-delivery payment to confirm, customer, delivery address and status history" },
      { src: "/work/vyne-web/14-dash-products.jpg", alt: "The products list with search and filters by status, stock and category" },
      { src: "/work/vyne-web/15-dash-product.jpg", alt: "Editing a product: sizes and colours as variants with their SKUs, and the product pictures" },
    ],
  }
);

export const projectsFor = (room: Project["room"]) => PROJECTS.filter((p) => p.room === room);
