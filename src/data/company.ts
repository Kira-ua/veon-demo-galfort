// Facts from veon/client.json. Texts come from design/concept.md.
export const phone = { text: "097 675 04 34", href: "tel:+380976750434" };
export const phone2 = { text: "097 675 04 36", href: "tel:+380976750436" };
export const email = "fortesya@gmail.com";
export const futureNote = "Розділ у розробці";
export const socials = [
  { name: "Instagram", href: "https://www.instagram.com/galfort.ua/" },
  { name: "Facebook", href: "https://www.facebook.com/galfort.ua" },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/galfort" },
];
export const menu = [
  { text: "Оренда", href: "#orenda" },
  { text: "Розрахунок", href: "#rozrakhunok" },
  { text: "Як орендувати", href: "#yak-orenduvaty" },
  { text: "Доставка й монтаж", href: "#dostavka-montazh" },
  { text: "Купити", href: "#prodazh" },
  { text: "Контакти", href: "#kontakty" },
];
export const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "Галицька Фортеця",
  alternateName: "Galfort",
  legalName: "ТОВ «Галицька Фортеця»",
  description: "Оренда риштувань, вишок-тур, люльок і опалубки у Львові та Івано-Франківську.",
  telephone: ["+380976750434", "+380976750436"],
  email,
  address: [
    { "@type": "PostalAddress", streetAddress: "вул. Петлюри, 37А, офіс 37", addressLocality: "Львів", addressCountry: "UA" },
    { "@type": "PostalAddress", streetAddress: "вул. Левинського, 2а", addressLocality: "Івано-Франківськ", addressCountry: "UA" },
  ],
  openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:00", closes: "18:00" },
  sameAs: socials.map((s) => s.href),
};
