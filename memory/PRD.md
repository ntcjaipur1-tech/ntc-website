# NTC – Nityananda Trading Company · PRD

## Original problem statement
Premium industrial automation website + B2B platform for NTC, Jaipur: dark navy/electric-blue glassmorphism theme (aligned to NTC logo colours: mauve, royal blue, sky blue), homepage (hero "Powering Industries Through Intelligent Automation", categories, products, about, industries, why NTC, inquiry), searchable catalogue with brand/category/spec filters, comparison, related products, datasheets; product pages with 360° 3D viewer (R3F) LEFT + info RIGHT; AI assistant using verified catalogue data; B2B quotations saved to DB with email + WhatsApp; admin (products/categories/brands, uploads for images/3D/datasheets, quotations, leads, analytics); About, Industries; floating WhatsApp button bottom-right on every page with product-prefilled message.

## User choices
- AI: Claude Opus 5.5 (Emergent LLM key) · DB: built-in MongoDB · Email alert: Emergent managed Resend → ntcjaipur1@gmail.com
- Catalogue: EMPTY (12 categories seeded only; products/brands added by admin)
- WhatsApp +91 96940 95993 · Address: Shop No-06, Sangam Colony, Sikar Road, Rd No 14, near MRF Tyre Showroom, VKI Area, Jaipur 302013

## Architecture
- Backend FastAPI (`server.py`, `email_service.py`, `storage.py`), MongoDB collections: users, categories, brands, products, inquiries, counters, files, events, chat_messages, login_attempts
- Auth: JWT (httpOnly cookie + Bearer), bcrypt, brute-force lockout; admin seeded from env
- Files: Emergent Object Storage via `/api/admin/upload`, served by `/api/files/{path}`
- AI: `/api/chat` SSE streaming, catalogue JSON in system prompt, rate-limited (15 msgs/10 min)
- Frontend React + Tailwind + framer-motion + @react-three/fiber/drei; procedural representative 3D models per category, GLB override when uploaded, photo fallback

## Implemented (2026-06)
- All public pages: Home, Catalogue, Product detail (3D viewer), Compare, About, Industries, Quote, Contact, 404
- Floating WhatsApp (public pages) + AI assistant widget with "Send inquiry" tab
- Admin: login, dashboard analytics, product CRUD with specs/features/FAQs/images/GLB/datasheet/downloads, categories & brands, quotations pipeline (status/notes/WhatsApp/email), customer leads
- Tested: iteration_1 (backend 22/22 after fixes, frontend all flows pass)

## Iteration 2 (2026-06)
- Imported 31 real products from the Selec, Multispan and Trinity PDF catalogues (scripts/import_catalog.py): real images cropped from the PDFs, specs transcribed from the catalogues, a per-product datasheet PDF (the catalogue page), brands Selec/Atsel/Multispan/Trinity, and 3 new categories (Energy & Power Meters, Temperature & Process Controllers, Power Supplies)
- (Jun 2026) 3D cube REMOVED. Hero is now deep-navy with a factory background and a right-side product slider (HeroProductSlider.jsx): one real PDF product per category (GET /api/products/hero, 14 items), auto-advances every 5s (pauses on hover), swipe on mobile, arrows + dots, white info card (brand, name, model, category, description), orange Request Quote + View Product Details; clicking the image opens the same preview popup.
- (Jun 2026) Admin "Homepage Showcase" page (/admin/showcase): drag categories (grip handle, framer-motion Reorder) to set slider order → PUT /api/admin/hero-order {categories:[slugs]} stored in db.settings key "hero_order"; pick one product (with image) per category, or reset to automatic. PUT /api/admin/hero-pick {category, slug|null}; stored as products.hero_pick.
- (Jun 2026) Hamburger menu removed: Home/Products/Industries/About NTC/Compare/Contact always visible (inline on lg+, scrollable row under logo on smaller screens). Catalogue page has a category pill row (All products + counts) under the search bar. Tested in iteration_5 (backend 70/70, frontend flows pass; mobile arrow/assistant overlap fixed after).
- (Jun 2026) FortuneArrt brand added: 204 lighting models in 50 series (Industrial Lighting category) from 6 user catalogue screenshots (/root/catalog_src/fortune). Scripts: extract_fortunearrt.py (Gemini vision → JSON), crop_fortunearrt.py (photo crops + overrides.json), import_fortunearrt.py (idempotent, deletes brand products and re-imports). MRP intentionally NOT imported (user choice). Photos AI-upscaled 4x with fal-ai/esrgan (Universal Key; scripts/enhance_fortunearrt.py → /root/catalog_src/fortune/crops_hd, used by import if present; SeedVR rejected — it invented textures). No datasheets (pages contain prices). Lighting product pages open on photos first. Variant chips natural-sorted. Admin edits keep existing series when model unchanged.
- (Jun 2026) Light type filter: products.light_family (Flameproof, High Bay, Well Glass & Pit, Cleanroom, Panel, Facade); GET /api/lighting/types; /api/products?light_type=. Catalogue shows LightTypeBar when category=industrial-lighting. Homepage LightingHighlight strip (after BusinessProducts): Flameproof/High Bay tabs, 4 series cards each (lights only), type links, "View all lighting".
- (Jun 2026) Product category bar dropdown → full-width white mega menu (CategoryBar.jsx): product-type headings (products.product_type, LLM-assigned per series via scripts/classify_types.py; lighting = light_family) with series links underneath, balanced into 5 (xl) / 4 (md) columns with dividers, category image + "View all" on right, active tab dark. Mobile (<768): tap opens accordion panel. GET /api/categories/{slug}/menu; /api/products?product_type=.
- (Jun 2026) SICK brand: 17 inductive proximity sensor families (57 size variants; series sick-<fam>) in Sensors category, product_type "Inductive Proximity Sensors"; scripts/import_sick.py (hand-transcribed from user's 5 SICK pages in /root/catalog_src/sick; crops with bg→white). No real order codes (catalogue had none) — model = "<FAM> <thread size/dimensions>".
- (Jun 2026) Multi-product quote: quote list (localStorage ntc_quote via SiteProvider basket/addToBasket/removeFromBasket/inBasket/clearBasket), "Add to quote list" on product page + "Quote" on product cards, nav Quote badge count. QuoteForm uses ItemsEditor (QuoteItems.jsx) rows; POST /api/inquiries accepts items[] (≤30); product summary "<first> (+N more)". Owner email + admin detail show item table.
- (Jun 2026) Customer confirmation email (customer_confirmation_html) sent to enquirer after owner email. WhatsApp owner alert via CallMeBot (whatsapp_service.py; needs CALLMEBOT_API_KEY secret, CALLMEBOT_PHONE=+919694095993 in .env); silently skipped when key missing.
- (Jun 2026) Daily enquiry summary: .emergent/crons.yml "daily-enquiry-sum" 0 21 * * * Asia/Kolkata → POST /api/cron/daily-summary (Bearer WEBHOOK_CRON_SECRET, idempotent via db.cron_runs _id=run_id, background send of daily_summary_html to OWNER_EMAIL; sends even with 0 enquiries). Quote list WhatsApp share: "Send list on WhatsApp" in ItemsEditor (testid {prefix}-share-whatsapp) builds wa.me message of all rows.
- (Jun 2026) Faster owner alerts: create_inquiry now awaits email_owner (before response) instead of background; send_email retries 3x on 429/5xx/network (12s timeout); inquiry.owner_email = sent|failed (+owner_email_at), shown in admin detail "Email alert". Cron owner-email-retry */15 → POST /api/cron/email-retry resends failed ones (last 2 days). Shared _cron_accept() for cron auth/idempotency. Customer email + WhatsApp still background (notify_customer).
- (Jun 2026) Customer feedback system (backend/feedback.py router): inquiry.feedback_token (returned by POST /api/inquiries); public GET/POST /api/feedback/{token} (one per token via unique index, honeypot `website`, ≤2 links, ratings 1-5, consent_publish); GET /api/testimonials (approved+consent only, no contact info). Admin: GET /api/admin/feedback (filters status/rating/product/date_from/date_to YYYY-MM-DD, stats follow filters), PATCH status (approve needs consent), DELETE (unsets inquiry.feedback_at), GET /api/admin/feedback-export CSV, GET /api/admin/inquiries/{id}/feedback-link, POST .../feedback-request {origin}. Cron feedback-requests 11:00 IST emails link 3-10 days after enquiry (skips names starting "test"). Deleting inquiry deletes its feedback. Frontend: /feedback/:token (pages/Feedback.jsx), StarRating.jsx, Testimonials.jsx carousel on Home (hidden if none), admin /admin/feedback (AdminFeedback.jsx), inquiry sheet FeedbackRequest (WhatsApp/email/copy), quote success feedback invite.









- (old) Light homepage hero with an interactive R3F 3D cube (drag/touch rotate, faces swap among 8 showcase products, click opens a preview). Products are picked with the admin "Homepage 3D cube" switch
- Business-style light product portfolio section with category tabs
- Tested: iteration_2 (backend 32/32, frontend all flows; chip clipping fixed)

## Iteration 3 (2026-06)
- Full range import: a vision LLM (Gemini 2.5 Pro) read all 118 catalogue pages (scripts/extract_catalog_llm.py, then import_catalog_llm.py). 937 products total; 4 more categories (Counters, Power Quality, CTs, Accessories); every product has a datasheet built from its catalogue page; 333 have no photo
- Catalogue Load more pagination; AI context ranks matching products and includes a full model index; chat bold links fixed; server file cache for images
- Homepage category bar under the navbar (white strip like the reference) with a hover mega menu of products; empty categories hidden

## Iteration 4-5 (2026-06)
- Series grouping: series/series_name fields, /products?group=true aggregation with variant_count, /products/{slug}/variants, a model selector on product pages, "N models" badges, related products from other series (tested iteration_4, 100%)
- Theme recoloured to the NTC logo palette: deep royal navy #061334, logo mauve #a866ac, royal #0f4fb0, sky #62c4ec; mauve to sky gradient buttons, headline and header line

## Backlog
- P1: Quotation PDF generation, WhatsApp follow-up reminders, repeat-order reminders
- P1: Bulk product import (CSV), real brand logos
- P2: AI CRM insights, purchase history per customer, sales analytics by category/brand, multi-language (Hindi)
- (Jun 2026) Customer accounts: Emergent Google sign-in (customer_auth.py; /account page, navbar Sign in, AuthCallback via useLocation hash) + email/password register/login/forgot/reset for customers (same customers/customer_sessions). Google login with ntcjaipur1@gmail.com → admin JWT; password admin login kept. /account lists the customer's enquiries (by email) with status + feedback link; quote form prefilled.
- (Jun 2026) AI tools (ai_tools.py): chat assistant model picker Claude (claude-opus-5-5) / ChatGPT (gpt-5.5) / Gemini (gemini-3.1-pro-preview); admin "Write description with AI" in ProductEditor (POST /api/admin/ai/product-copy); AI reply drafts in inquiry sheet (POST /api/admin/inquiries/{id}/ai-reply); AI Image Studio /admin/ai-studio (Nano Banana gemini-3.1-flash-image-preview; banner/industry/product presets; product images only applied on admin click, marks ai_image); Document Library /admin/documents (upload kind "document", db.documents).

## 2026-12-05 Customer auth security hardening (iteration 12 backend tests: pass)
- Email verification gate for password accounts (403 on inquiries until verified, resend 3/hr), Google pre-hijack guard, last-XFF IP lockout + per-email lockout, reset-token cap 3/hr, header logout, admin-only document files.
- Account page: no inquiries call for unverified users; full email shown on mobile.
- Backlog: admin login per-email lock, TTL for failed-login counters, atomic reset-token use.
