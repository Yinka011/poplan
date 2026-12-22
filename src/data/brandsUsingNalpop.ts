// Brands shown in the scrolling strip on the homepage.
// To add a brand: put its logo in public/brands-logos/ (PNG with a transparent
// background works best) and add `logo: "/brands-logos/file-name.png"` to its line.
// No logo? Leave out `logo` and the name is shown as text instead.
export type BrandLogo = { name: string; logo?: string; url?: string };

export const BRANDS_USING_NALPOP: BrandLogo[] = [
  { name: "Ayabawoman" },
  { name: "Cladini", logo: "/brands-logos/cladini.png" },
  { name: "TemAde Studios", logo: "/brands-logos/temade-studios.png" },
  { name: "Jayda Woman", logo: "/brands-logos/jayda-woman.png" },
  { name: "Moelle Zavian", logo: "/brands-logos/moelle-zavian.png" },
  { name: "Ciscacecil", logo: "/brands-logos/ciscacecil.png" },
  { name: "Lola Signatures", logo: "/brands-logos/lola-signatures.png" },
  { name: "Spice of Lagos", logo: "/brands-logos/spice-of-lagos.png" },
  { name: "Zoba Martin" },
  { name: "Isale Eko from Derin", logo: "/brands-logos/isale-eko-from-derin.png" },
  { name: "For Style Sake", logo: "/brands-logos/fss.png" },
  { name: "Ara Lagos", logo: "/brands-logos/ara-lagos.png" },
  { name: "AO Curates", logo: "/brands-logos/ao-curates.png" },
  { name: "Wanni Fuga", logo: "/brands-logos/wanni-fuga.png" },
];
