# nathaliegribinski.art — current Squarespace site (audited 2026-12-01)

## Look
- Background: near-black `#272725`; text white
- Accent: orange `#EA5F1A` (also `#F86212`) — name, quote, highlights
- Fonts: **Josefin Sans** (headings + body), **Poppins** (navigation) — both free Google Fonts
- Header: name top-left in orange, centered two-row nav, Instagram / LinkedIn / YouTube icons top-right, painting strip as banner
- Home: big name, tagline, orange pull-quote, artist statement, slideshow linking to Paintings / Corporate / Commission / Digital

## Pages
| Nav label | Current URL | What's on it |
|---|---|---|
| Home | `/` | Name, tagline "Painting is a language that creates connection through play.", statement, 8-slide carousel |
| About | `/about` | Biography, Artist Statement, 2 images |
| Paintings | `/paintings-new` | Index of 7 series: Tourlicoulis, Inner Movement, Dots, Abstracts, Flowers, Boxes, Paper (each its own page) |
| Corporate | `/corporate` | Curated selection, rotating exhibitions, commissioned works, licensing, gifts/limited editions, large installations, wellness spaces; 14 images, 1 video |
| Commissions | `/commissions` | Created for You, The Process, Timing, Request a Commission; 9 images |
| Digital | `/digital` | The Animal's Carnaval, Psychedelic Monsters; ~55 images, 1 video |
| Videos | `/videos` | 8 embedded videos |
| CV | `/digital-1` | Curriculum Vitae |
| Art Lessons | `/artlessons` | Lessons for children and adults, call to action; 4 images |
| Contact | `/contact` | Contact form |
| (not in nav) | `/digital-1-1` | Shipping & Returns policy |
| (not in nav) | `/cart` | Squarespace shop cart |

Painting series pages: `/tourlicoulisnew`, `/inner-movement`, `/dots`, `/abstracts`, `/flowers`, `/boxesnew`, `/paper`

## Fix in the rebuild
- Odd URLs: CV is `/digital-1`, Shipping is `/digital-1-1`, Paintings is `/paintings-new` → clean URLs + redirects from the old ones
- Wrong page titles (hurts Google): Art Lessons is titled "About Nathalie Gribinski"; CV and Shipping are titled "Digital Illustrations…"
- Most painting images have no alt text (hurts accessibility and Google Images)
- **Decided 2026-12-01: no online shop.** Drop the cart; each painting gets an "Inquire about this piece" button that emails with the painting's title filled in. Keep a short shipping info section for buyers who inquire.
- Contact form needs a new provider off Squarespace (e.g. Formspree / Netlify Forms)
