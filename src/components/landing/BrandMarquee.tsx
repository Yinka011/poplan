"use client";
import { BRANDS_USING_NALPOP } from "@/data/brandsUsingNalpop";

export default function BrandMarquee() {
  const brands = BRANDS_USING_NALPOP;
  if (brands.length === 0) return null;

  // Repeat the list so the strip is always wider than the screen, then
  // render two identical halves so the loop has no visible jump.
  const reps = Math.max(1, Math.ceil(8 / brands.length));
  const half = Array.from({ length: reps }, () => brands).flat();

  const renderItem = (b: (typeof brands)[number], key: string) => {
    const inner = b.logo ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={b.logo} alt={b.name} className="nalpop-marquee-logo" />
    ) : (
      <span className="nalpop-marquee-text">{b.name}</span>
    );
    return b.url ? (
      <a key={key} href={b.url} target="_blank" rel="noopener noreferrer" className="nalpop-marquee-item" aria-label={b.name}>
        {inner}
      </a>
    ) : (
      <div key={key} className="nalpop-marquee-item">{inner}</div>
    );
  };

  return (
    <section aria-label="Brands using Nalpop" style={{ background: "#fff", padding: "2.5rem 0 3rem", borderTop: "1px solid #eef2ef", borderBottom: "1px solid #eef2ef" }}>
      <style>{`
        .nalpop-marquee-title{font-size:.72rem;letter-spacing:.18em;color:#8A6D2F;text-align:center;margin:0 1rem 1.6rem}
        .nalpop-marquee{overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent);mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent)}
        .nalpop-marquee-track{display:flex;width:max-content;animation:nalpop-scroll 40s linear infinite}
        .nalpop-marquee:hover .nalpop-marquee-track{animation-play-state:paused}
        .nalpop-marquee-half{display:flex;align-items:center;flex-shrink:0}
        .nalpop-marquee-item{display:flex;align-items:center;justify-content:center;height:56px;padding:0 2.2rem;text-decoration:none}
        .nalpop-marquee-logo{height:42px;width:auto;max-width:190px;object-fit:contain;filter:grayscale(1);opacity:.65;transition:filter .25s,opacity .25s}
        .nalpop-marquee-item:hover .nalpop-marquee-logo{filter:none;opacity:1}
        .nalpop-marquee-text{font-family:Georgia,serif;font-size:1.35rem;color:#1B3A2D;opacity:.75;white-space:nowrap}
        @keyframes nalpop-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        @media (prefers-reduced-motion:reduce){.nalpop-marquee-track{animation:none;flex-wrap:wrap;justify-content:center;width:auto}.nalpop-marquee-half[aria-hidden="true"]{display:none}.nalpop-marquee{-webkit-mask-image:none;mask-image:none}}
      `}</style>
      <p className="nalpop-marquee-title">BRANDS ALREADY ON NALPOP</p>
      <div className="nalpop-marquee">
        <div className="nalpop-marquee-track">
          <div className="nalpop-marquee-half">{half.map((b, i) => renderItem(b, `a${i}`))}</div>
          <div className="nalpop-marquee-half" aria-hidden="true">{half.map((b, i) => renderItem(b, `b${i}`))}</div>
        </div>
      </div>
    </section>
  );
}
