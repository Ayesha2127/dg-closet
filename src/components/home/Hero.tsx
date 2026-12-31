import HeroCarousel, { type HeroVideoSlide } from "./HeroCarousel";

/**
 * Hero content — the three brand videos from public/video, in order.
 * Text was written after reviewing the actual footage of each video:
 *   1. hero1 — friends in pastel embroidered formals at a café
 *   2. hero2 — ivory suit + rust dupatta in a flower-lit evening garden
 *   3. hero3 — black botanical print with lace borders + red floral drape
 */
const slides: HeroVideoSlide[] = [
  {
    src: "/video/hero1.mp4",
    poster: "/video/hero1-poster.jpg",
    eyebrow: "DG Closet — Festive Formals",
    headline: "Pretty moments,",
    accent: "beautifully dressed",
    sub: "Soft pastel embroidery made for celebrations with your favourite people.",
  },
  {
    src: "/video/hero2.mp4",
    poster: "/video/hero2-poster.jpg",
    eyebrow: "DG Closet — Timeless Elegance",
    headline: "Timeless pieces,",
    accent: "dreamily styled",
    sub: "Ivory embroidery and warm drapes, made for evenings that stay with you.",
  },
  {
    src: "/video/hero3.mp4",
    poster: "/video/hero3-poster.jpg",
    eyebrow: "DG Closet — Statement Florals",
    headline: "Bold florals,",
    accent: "quietly refined",
    sub: "Statement botanicals finished with delicate lace — designed to be remembered.",
  },
];

export default function Hero() {
  return <HeroCarousel slides={slides} />;
}
