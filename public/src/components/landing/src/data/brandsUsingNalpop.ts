// Brands shown in the scrolling strip on the homepage.
// To add a brand: put its logo in public/brands/ (PNG, SVG or WebP, ideally a
// transparent background) and add a line below. No logo? Leave out `logo` and
// the name is shown as text instead.
export type BrandLogo = { name: string; logo?: string; url?: string };

export const BRANDS_USING_NALPOP: BrandLogo[] = [
  // { name: "Brand name", logo: "/brands/brand-name.png", url: "https://instagram.com/brandname" },
];
