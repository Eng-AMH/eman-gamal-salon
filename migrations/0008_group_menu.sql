-- 0008 (v5.15) Group the price list into "services with stages" (what the new site design shows).
-- RUN ONCE, AFTER the v5.15 code is deployed AND you opened the site/admin page once (that first request creates
-- the `categories` table and the services.parent_id / stage_ar / stage_en columns), and AFTER 0006 + 0007:
--   Cloudflare dashboard > Storage & databases > D1 > eman-gamal-salon-db > Console
-- or:  npx wrangler d1 execute eman-gamal-salon-db --remote --file migrations/0008_group_menu.sql
-- Safe to run again. Back up first (scripts/backup.sh). Deletes nothing.
--
-- What it does: the 15 price-list items of 0006/0007 keep their id, price, duration, station and staff need.
-- Each one becomes a STAGE of one of 4 menu cards (a stage is a normal service row with parent_id set), so
-- bookings, invoices, capacity and reports work exactly as before. Old bookings keep their stored names and prices.
-- A stage is booked on its own; the card (the "group") is only a heading and cannot be booked or sold.
-- Duration / price / name of every stage can still be edited in Admin > Services > (the card) > Stages.

-- Two new menu sections (the other two cards use the built-in sections `bath` and `nails`).
INSERT OR IGNORE INTO categories(key,name_ar,name_en,icon,station,sort) VALUES
 ('facial','جلسات العناية بالبشرة والفيشال','Skin Care & Facials','gem','skin',45),
 ('handfoot','الباديكير والمانيكير والعناية بالأيدي والأقدام','Pedicure & Manicure','hand','pedi',15);

-- The 4 cards (headings). Price = cheapest stage ("from"), photos are the ones in public/img/.
INSERT INTO services(cat,station,name_ar,name_en,price,mins,img,active,staff_need)
SELECT 'facial','skin','تنظيف عميق وتفتيح ونضارة فورية','Deep Cleansing, Brightening & Glow',500,60,'/img/svc-1.webp',1,1
WHERE NOT EXISTS(SELECT 1 FROM services WHERE name_en='Deep Cleansing, Brightening & Glow' AND parent_id IS NULL);
INSERT INTO services(cat,station,name_ar,name_en,price,mins,img,active,staff_need)
SELECT 'handfoot','pedi','البادكير والمانكير والعناية بالأيدي والأقدام','Pedicure & Manicure',250,60,'/img/svc-8.webp',1,1
WHERE NOT EXISTS(SELECT 1 FROM services WHERE name_en='Pedicure & Manicure' AND parent_id IS NULL);
INSERT INTO services(cat,station,name_ar,name_en,price,mins,img,active,staff_need)
SELECT 'nails','nails','فيك نيلز','Fake Nails',300,90,'/img/svc-11.webp',1,1
WHERE NOT EXISTS(SELECT 1 FROM services WHERE name_en='Fake Nails' AND parent_id IS NULL);
INSERT INTO services(cat,station,name_ar,name_en,price,mins,img,active,staff_need)
SELECT 'bath','bath','الحمام المغربي والتركي الفاخر','Moroccan & Turkish Baths',1500,90,'/img/svc-5.webp',1,1
WHERE NOT EXISTS(SELECT 1 FROM services WHERE name_en='Moroccan & Turkish Baths' AND parent_id IS NULL);

-- Hang the 15 items under their card. Name becomes "card — item"; the short item name is kept as the stage label.
UPDATE services SET
  parent_id=(SELECT h.id FROM services h WHERE h.name_en='Deep Cleansing, Brightening & Glow' AND h.parent_id IS NULL),
  stage_ar=name_ar, stage_en=name_en, cat='facial', img='/img/svc-1.webp',
  name_ar='تنظيف عميق وتفتيح ونضارة فورية — '||name_ar, name_en='Deep Cleansing, Brightening & Glow — '||name_en
WHERE parent_id IS NULL AND name_en IN ('Classic Facial – 12 Stages','Advanced Facial – 17 Stages','Luxury Facial – 19 Stages','Pologen Oxygen Facial Machine','OxyGeneo & 9-Stage Facial');

UPDATE services SET
  parent_id=(SELECT h.id FROM services h WHERE h.name_en='Pedicure & Manicure' AND h.parent_id IS NULL),
  stage_ar=name_ar, stage_en=name_en, cat='handfoot', img='/img/svc-8.webp',
  name_ar='البادكير والمانكير والعناية بالأيدي والأقدام — '||name_ar, name_en='Pedicure & Manicure — '||name_en
WHERE parent_id IS NULL AND name_en IN ('VIP Foot Pedicure','Soft Foot Pedicure – 9 Steps','Soft Hand Manicure','VIP Combo','Duo Friends VIP Pedicure');

UPDATE services SET
  parent_id=(SELECT h.id FROM services h WHERE h.name_en='Fake Nails' AND h.parent_id IS NULL),
  stage_ar=name_ar, stage_en=name_en, img='/img/svc-11.webp',
  name_ar='فيك نيلز — '||name_ar, name_en='Fake Nails — '||name_en
WHERE parent_id IS NULL AND name_en IN ('Fake Nails – Plain','Fake Nails – With Design');

UPDATE services SET
  parent_id=(SELECT h.id FROM services h WHERE h.name_en='Moroccan & Turkish Baths' AND h.parent_id IS NULL),
  stage_ar=name_ar, stage_en=name_en, img='/img/svc-5.webp',
  name_ar='الحمام المغربي والتركي الفاخر — '||name_ar, name_en='Moroccan & Turkish Baths — '||name_en
WHERE parent_id IS NULL AND name_en IN ('Royal Moroccan Bath – 12 Stages','Moroccan & Turkish Bath','Moroccan Bath & Sweet Full Body');
