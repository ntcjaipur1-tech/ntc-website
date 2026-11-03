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

## Backlog
- P1: Quotation PDF generation, WhatsApp follow-up reminders, repeat-order reminders
- P1: Bulk product import (CSV), real brand logos
- P2: AI CRM insights, purchase history per customer, sales analytics by category/brand, multi-language (Hindi)
