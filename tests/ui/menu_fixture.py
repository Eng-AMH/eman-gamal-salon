# Test fixture for the public menu: intercepts /api/public with the real 0008 menu structure
# (4 grouped cards with stages + a long-name service + one without photo) so the redesign can be checked
# against realistic content. Used by menu_shots.py / menu_check.py. NOT shipped to production.
import json
def stg(i,ar,en,p,m): return {"id":i,"name_ar":ar,"name_en":en,"price":p,"mins":m}
FIX={
 "branches":[
  {"id":1,"name_ar":"دمياط الجديدة","name_en":"New Damietta","open_min":600,"close_min":1380,"off_day":None,"map_url":"https://maps.google.com/?q=damietta","phone":"01012345678","address":"الحي الأول، دمياط الجديدة، محافظة دمياط"},
  {"id":2,"name_ar":"كفر سعد","name_en":"Kafr Saad","open_min":600,"close_min":1320,"off_day":5,"map_url":"https://maps.google.com/?q=kafr-saad","phone":"01112345678","address":"شارع الجمهورية، كفر سعد، محافظة دمياط"}],
 "categories":[
  {"key":"facial","name_ar":"جلسات العناية بالبشرة والفيشال","name_en":"Skin Care & Facials","icon":"gem","sort":45},
  {"key":"handfoot","name_ar":"الباديكير والمانيكير","name_en":"Pedicure & Manicure","icon":"hand","sort":15},
  {"key":"nails","name_ar":"الأظافر","name_en":"Nails","icon":"hand","sort":10},
  {"key":"bath","name_ar":"الحمامات المغربية والتركية","name_en":"Moroccan & Turkish Baths","icon":"sparkles","sort":70},
  {"key":"wax","name_ar":"إزالة الشعر","name_en":"Waxing","icon":"wind","sort":50},
  {"key":"product","name_ar":"المنتجات","name_en":"Products","icon":"shopping-bag","sort":900}],
 "services":[
  {"id":101,"cat":"facial","name_ar":"تنظيف عميق وتفتيح ونضارة فورية","name_en":"Deep Cleansing, Brightening & Glow","price":500,"mins":60,"img":"/img/svc-1.webp","group":1,"stages":[
    stg(11,"جلسة تنظيف البشرة الكلاسيكية – 12 مرحلة","Classic Facial – 12 Stages",500,60),
    stg(12,"جلسة تنظيف البشرة المتقدمة – 17 مرحلة","Advanced Facial – 17 Stages",800,75),
    stg(13,"جلسة تنظيف البشرة الفاخرة والشاملة – 19 مرحلة","Luxury Facial – 19 Stages",1000,90),
    stg(14,"جلسة جهاز تنظيف البشرة المخصص (Pologen)","Pologen Oxygen Facial Machine",500,45),
    stg(15,"جلسة أكسوجينيو مع فيشيال 9 مراحل","OxyGeneo & 9-Stage Facial",1500,90)]},
  {"id":102,"cat":"handfoot","name_ar":"البادكير والمانكير والعناية بالأيدي والأقدام","name_en":"Pedicure & Manicure","price":250,"mins":60,"img":"/img/svc-8.webp","group":1,"stages":[
    stg(21,"باديكير VIP للقدم","VIP Foot Pedicure",500,60),stg(22,"باديكير سوفت للقدم – 9 خطوات","Soft Foot Pedicure – 9 Steps",350,45),
    stg(23,"مانيكير اليد السوفت","Soft Hand Manicure",250,30),stg(24,"عرض الباديكير الشامل (VIP Combo)","VIP Combo",700,120),
    stg(25,"عرض الصحاب – باديكير VIP لشخصين","Duo Friends VIP Pedicure",750,60)]},
  {"id":103,"cat":"nails","name_ar":"فيك نيلز","name_en":"Fake Nails","price":300,"mins":90,"img":"/img/svc-11.webp","group":1,"stages":[
    stg(31,"فيك نيلز ساده (بدون رسم أو تصميم)","Fake Nails – Plain",300,90),stg(32,"فيك نيلز بالديزاين (مع الرسومات والتصميمات)","Fake Nails – With Design",500,120)]},
  {"id":104,"cat":"bath","name_ar":"الحمام المغربي والتركي الفاخر","name_en":"Moroccan & Turkish Baths","price":1500,"mins":90,"img":"/img/svc-5.webp","group":1,"stages":[
    stg(41,"الحمام المغربي الملكي – 12 مرحلة","Royal Moroccan Bath – 12 Stages",1500,90),stg(42,"الحمام المغربي والتركي الفاخر","Moroccan & Turkish Bath",2000,120),
    stg(43,"الحمام المغربي 12 مرحلة مع سويت كامل","Moroccan Bath & Sweet Full Body",2000,150)]},
  {"id":105,"cat":"wax","name_ar":"إزالة شعر الوجه بالخيط","name_en":"Facial Threading","price":120,"mins":20,"img":"","stages":[]},
  {"id":106,"cat":"wax","name_ar":"إزالة الشعر بالشمع للجسم بالكامل مع العناية بالبشرة بعد الجلسة","name_en":"Full Body Waxing with Post-Session Skin Care","price":950,"mins":75,"img":"/img/skin.jpg","stages":[]}],
 "settings":{"wa":"201012345678","insta":"https://instagram.com/emangamal","fb":"https://facebook.com/emangamal","lead":0,"maxdays":60,"cancel_h":24,"ts":""}}
# the real /api/public also returns every stage as a normal (bookable) row with parent_id; add them like decSv does
for _g in [x for x in FIX["services"] if x.get("stages")]:
    for _s in _g["stages"]:
        FIX["services"].append({"id":_s["id"],"cat":_g["cat"],"parent_id":_g["id"],"name_ar":_g["name_ar"]+" — "+_s["name_ar"],"name_en":_g["name_en"]+" — "+_s["name_en"],
            "stage_ar":_s["name_ar"],"stage_en":_s["name_en"],"price":_s["price"],"mins":_s["mins"],"img":_g["img"]})
def install(ctx):
    ctx.route("**/api/public",lambda r:r.fulfill(status=200,content_type="application/json",body=json.dumps(FIX)))
