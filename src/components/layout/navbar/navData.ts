import { therapyCategories } from "@/data/therapies";

export type NavLink = {
  readonly type: "link";
  readonly label: string;
  readonly href: string;
  readonly group?: string;
  readonly ariaLabel?: string;
};

export type NavDropdown = {
  readonly type: "dropdown";
  readonly id: string;
  readonly label: string;
  readonly ariaLabel?: string;
  readonly items: readonly NavLink[];
};

export type NavItem = NavLink | NavDropdown;

export const homeHref = "/#top";

const treatmentItems: NavLink[] = [
  { type: "link", label: "All treatments", href: "/services/therapies", group: "Overview" },
  { type: "link", label: "Panchakarma", href: "/services/therapies#panchakarma", group: "Overview" },
  { type: "link", label: "Treatment plans & combinations", href: "/services/packages", group: "Overview" },
  ...therapyCategories.flatMap((category) =>
    category.services.flatMap((service) => {
      const href = service.href ?? (service.slug ? `/services/therapies/${service.slug}` : null);
      return href
        ? [{ type: "link" as const, label: service.name, href, group: category.title }]
        : [];
    }),
  ),
];

export const servicesDropdown: NavDropdown = {
  type: "dropdown",
  id: "services",
  label: "Our Services",
  ariaLabel: "Treatments and therapies menu",
  items: treatmentItems,
};

export const moreDropdown: NavDropdown = {
  type: "dropdown",
  id: "more",
  label: "More",
  ariaLabel: "More pages menu",
  items: [
    { type: "link", label: "Reviews", href: "/reviews", group: "Explore" },
    { type: "link", label: "Blog", href: "/blog", group: "Explore" },
    { type: "link", label: "Contact Us", href: "/contact", group: "Explore" },
  ],
};

export const primaryNav: readonly NavItem[] = [
  { type: "link", label: "Home", href: homeHref },
  servicesDropdown,
  { type: "link", label: "Membership", href: "/membership" },
  { type: "link", label: "About Us", href: "/about" },
  moreDropdown,
];
