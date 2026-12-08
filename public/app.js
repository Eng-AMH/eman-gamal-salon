const esc=s=>String(s??"").replace(/[&<>"\x27`]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","\x27":"&#39;","`":"&#96;"}[c]));
/* Delegated event dispatch. Replaces inline on* attributes so the CSP needs no 'unsafe-inline' for scripts.
   Markup carries data-click / data-change / data-input / data-keydown = handler name (+ data-a = JSON args);
   handlers live in the H table of each page script and run with this = the element and event = the DOM event. */
const H={};
['click','change','input','keydown'].forEach(tp=>document.addEventListener(tp,ev=>{
  for(let el=ev.target;el&&el.nodeType===1;el=el.parentElement){
    const n=el.dataset[tp];
    if(n&&H[n]){let A=[];if(el.dataset.a){try{A=JSON.parse(el.dataset.a)}catch(e){}}H[n].call(el,ev,A);if(ev.cancelBubble)break}
  }
}));
const safeImg=v=>{v=String(v??"");return /^\d+$/.test(v)?"/api/img/"+v:/^\/img\/[\w.-]+\.(?:jpe?g|png|webp)$/.test(v)?v:""};
const R=`brand:صالون إيمان جمال للتجميل|Beauty Salon
wax:إزالة الشعر|Waxing
spa:مساج|Spa
min:دقيقة|min
egp:ج.م|EGP
branch:الفرع|Branch
service:الخدمة|Service
date:التاريخ|Date
time:الوقت|Time
name:الاسم|Name
phone:الهاتف|Phone
booked:تم استلام حجزك، هنأكد معاكي قريب|Booking received. We will confirm soon.
bad2:من فضلك أكملي كل الحقول|Please fill every field
login:دخول|Sign in
setup:إنشاء حساب المدير الأول|Create first admin
user:اسم المستخدم|Username
pass:كلمة السر|Password
bad:بيانات غير صحيحة|Wrong details
services:الخدمات|Services
bookings:الحجوزات|Bookings
cart:الطلب الحالي|Current order
total:المجموع|Total
clear:مسح الطلب|Clear
print:طباعة الفاتورة|Print receipt
pay:إتمام الدفع|Pay
cash:كاش|Cash
card:كارت|Card
paid:تم الدفع|Paid
pending:قيد الانتظار|Pending
confirmed:مؤكد|Confirmed
done:تمت|Done
cancelled:ملغي|Cancelled
dash:لوحة التحكم|Dashboard
staff:الموظفين|Staff
branches:الفروع|Branches
save:حفظ|Save
add:إضافة|Add
del:حذف|Delete
price:السعر|Price
cat:القسم|Category
role:الدور|Role
admin:مدير|Admin
cashier:كاشير|Cashier
active:مفعّل|Active
img:صورة|Image
shifts:الحضور|Attendance
customers:العملاء|Customers
monthBooking:حجوزات الشهر|Month bookings
revenue:الإيرادات|Revenue
name_ar:الاسم بالعربي|Arabic name
name_en:الاسم بالإنجليزي|English name
next:التالي|Next
back:السابق|Back
confirmBooking:تأكيد الحجز|Confirm booking
skin:العناية بالبشرة|Skin Care
hair:العناية بالشعر|Hair Care
makeup:المكياج|Makeup
nails:الأظافر|Nails
product:المنتجات|Products
all:كل الخدمات|All services
stService:اختر الخدمة|Choose service
stDate:اختر التاريخ|Choose date
stTime:الوقت|Time
stInfo:البيانات|Details
stConfirm:تأكيد الحجز|Confirm
cHome:الرئيسية|Home
cServ:الخدمات|Services
cAbout:من نحن|About
cReviews:آراء العملاء|Reviews
cContact:تواصل معنا|Contact
heroT:خدمات تجميل متكاملة|Complete beauty services
heroP:لإطلالة أجمل .. بكل ثقة|A more beautiful look .. with confidence
bookNow:احجزي الآن|Book now
bookTitle:حجز الجلسات|Book a session
bookSub:اختاري الخدمة و أكملي بيانات الحجز|Choose a service and complete your details
reqService:الخدمة المطلوبة|Requested service
tagline2:جمالك .. هدفنا|Your beauty .. our goal
duration:المدة|Duration
priceL:السعر|Price
oneSession:جلسة واحدة|One session
nDash:لوحة التحكم|Dashboard
nServices:إدارة الخدمات|Services
nSessions:إدارة الجلسات|Sessions
nReports:التقارير|Reports
show:عرض|Show
confirmDel:متأكدة من الحذف؟|Delete this item?
showPw:إظهار|Show
hidePw:إخفاء|Hide
loadFail:تعذّر تحميل الخدمات|Couldn’t load the services
retry:إعادة المحاولة|Try again
notFoundT:الصفحة غير موجودة|Page not found
svFrom:متاحة من|Available from
svTo:إلى|Until
svWinHint:اختياري: حددي الساعات اللي الخدمة دي بتتحجز فيها. سيبيها (—) لو متاحة طول ساعات الفرع.|Optional: the hours this service can be booked. Leave (—) to follow branch hours.
rushT:ساعات الزحمة|Rush hours
rushHint:في الفترات دي بتحددي أقصى عدد حجوزات أونلاين في نفس الوقت لكل خدمة، والباقي بيفضل للعميلات اللي بتيجي بنفسها. اكتبي 0 لقفل الحجز أونلاين تمامًا.|In these periods you cap simultaneous online bookings per service, keeping the rest for walk-ins. Enter 0 to close online booking completely.
rushAdd:إضافة فترة|Add period
rushMax:أقصى حجوزات أونلاين|Max online bookings
rushEmpty:مفيش فترات زحمة محددة.|No rush periods set.
rushSave:بعد التعديل دوسي «حفظ» في سياسة الحجز تحت.|After editing, press Save in Booking policy below.
slotFull:ممتلئ|Full
slotLeft:متبقي|left
slotLegend:المواعيد الرمادية المقفولة اتحجزت بالكامل.|Greyed-out locked times are fully booked.
askDelT:تأكيد الحذف|Confirm deletion
askSure:تأكيد الإجراء|Please confirm
askNo:إلغاء|Cancel
askYes:نعم، احذف|Yes, delete
askOk:نعم، تأكيد|Yes, confirm
askUndo:لا يمكن التراجع عن هذا الإجراء.|This can’t be undone.
delBranch:حذف الفرع|Delete branch
delBranchQ:سيتم حذف فرع «{n}» مع محطاته وأيام إجازاته. الحجوزات والفواتير القديمة تفضل محفوظة.|Branch “{n}” and its stations and closures will be deleted. Past bookings and receipts are kept.
branchBusy:لا يمكن حذف الفرع، عليه حجوزات قادمة أو موظفين. انقليهم أو ألغيهم الأول.|This branch still has upcoming bookings or staff. Move or cancel them first.
lastBranch:لا يمكن حذف آخر فرع.|You can’t delete the last branch.
noAddBranch:إضافة الفروع غير متاحة.|Adding branches is disabled.
cancelBkQ:متأكدة من إلغاء الحجز؟|Cancel this booking?
statusQ:متأكدة من تغيير حالة الحجز؟|Change this booking’s status?
no_show:لم تحضر|No-show
void:ملغي|Void
nBookings:الحجوزات|Bookings
nCustomers:العملاء|Customers
nStaff:الخبيرات|Staff
stfAdd:إضافة خبيرة|Add staff member
stfCap:عدد الخبيرات النشطات (طاقة الفرع في نفس الوقت)|Active staff (branch capacity at one time)
stfDoes:بتعمل إيه|What she does
stfGen:خدمات (كل حاجة ماعدا الحمام المغربي)|General services (everything except the Moroccan bath)
stfGenShort:خدمات (كل حاجة ماعدا الحمام المغربي)|General services (all but Moroccan bath)
stfAll:تحديد الكل|Select all
stfNone:مسح|Clear
stfSkillReq:اختاري على الأقل حاجة واحدة بتعملها الخبيرة|Pick at least one thing she does
stfDoesHint:الخبيرة بتظهر في الفاتورة وبتتحسب في الحجز للأقسام اللي معلّمة هنا بس.|She can only be put on an invoice, and only counts for online booking, in the sections ticked here.
stfZero:الحجز الإلكتروني متوقف لحد ما تضيفي خبيرات|online booking is off until you add staff
stfNoBr:بدون فرع - اختاري فرع|No branch - pick one
payBk:تحصيل الحجز|Collect payment
forBk:حجز|Booking
bkSvcGone:خدمة الحجز غير متاحة|The booked service is no longer available
discTot:إجمالي الخصومات|Discounts
expTot:المصروفات|Expenses
netInc:الصافي (إيراد - مصروفات)|Net (revenue - expenses)
expAmt:المبلغ|Amount
expNote:البيان|Description
expAdd:إضافة مصروف|Add expense
stockQ:المخزون (للمنتجات فقط، فاضي = غير محدد)|Stock (products only, empty = untracked)
discL:خصم|Discount
discPct:نسبة %|Percent %
discEgp:مبلغ|Amount
staffPick:الخبيرة (اختياري)|Staff member (optional)
staffMore:+ خبيرة تانية|+ another staff member
staffNeed:عدد الخبيرات المطلوبة|Staff needed
staffNeedH:كام خبيرة بتشتغل على الجلسة في نفس الوقت. الحجز بياخد العدد ده من خبيرات الفرع.|How many staff work on one session at the same time. A booking uses this many of the branch's staff.
walkinStaff:خبيرات محجوزة لزباين بدون حجز|Staff kept for walk-ins
walkinHint:الحجز الأونلاين بيستبعد العدد ده من خبيرات الفرع. الحجز اليدوي من الكاشير بيستخدم الكل.|Online booking leaves this many staff free. Bookings made by the salon can use everyone.
pendH:مهلة الحجز المعلّق (ساعات)|Pending booking hold (hours)
pendHint:الحجز اللي ماتأكدش في المهلة دي بيتلغي لوحده ويفضّي مكانه. 0 = مفيش مهلة.|A booking not confirmed within this time is cancelled automatically and frees its place. 0 = no limit.
phMax:أقصى حجوزات للرقم في اليوم|Max bookings per phone per day
stfOverAsk:التعطيل ده هيخلي {n} يوم فيه حجوزات محتاجة خبيرات أكتر من المتاح (أولها {d}). كملي؟ الحجوزات هتفضل زي ما هي ولازم تتراجع يدوي.|This leaves {n} day(s) with bookings that need more staff than available (first: {d}). Continue? The bookings stay and must be handled manually.
capFull:السعة ممتلئة في الوقت ده (خبيرات أو كراسي)|Capacity is full at that time (staff or chairs)
stfOver:التعديل هيعمل نقص في الخبيرات|This change would leave bookings short of staff
discount:خصم|Discount
nDay:جدول اليوم|Day schedule
dayPrint:طباعة الجدول|Print schedule
custAct:إجراءات|Actions
custNote:ملاحظة|Note
custBlock:حظر الحجز الأونلاين لهذا الرقم|Block online booking for this number
custBlocked:محظور|Blocked
custExport:تصدير بيانات العميلة|Export customer data
custErase:حذف بيانات العميلة|Erase customer data
custEraseQ:هيتم مسح الاسم والرقم من كل حجوزاتها نهائياً (الأرقام المالية تفضل). متأكد؟|This permanently removes the name and phone from all her bookings (financial totals stay). Continue?
retainM:مدة الاحتفاظ ببيانات الحجوزات (شهور)|Booking data retention (months)
retainH:0 = بدون حذف تلقائي. بعد المدة تتمسح الأسماء والأرقام من الحجوزات المنتهية.|0 = never. After this period names/phones are erased from finished bookings.
nSettings:الإعدادات|Settings
logout:تسجيل الخروج|Sign out
hello:مرحباً,|Hello,
welcome:مرحباً بك في لوحة التحكم|Welcome to the dashboard
tagline:إدارة سهلة .. لعمل أجمل|Easy management .. better work
viewSite:عرض الموقع|View site
totalCust:إجمالي العملاء|Total customers
monthSess:جلسة هذا الشهر|Sessions this month
newBook:حجز جديد|New bookings
latest:أحدث الحجوزات|Latest bookings
viewAll:عرض الكل|View all
bstats:إحصائيات الحجز|Booking stats
week:هذا الأسبوع|This week
month:هذا الشهر|This month
support:الدعم الفني|Support
supportP:نحن هنا لمساعدتك دائماً|We are always here to help
contact:تواصل معنا|Contact us
addService:إضافة خدمة|Add service
addStaff:إضافة موظف|Add staff
reports:عرض التقارير|View reports
client:العميلة|Client
orders:الطلبات|Orders
method:الدفع|Method
empty:لا يوجد عناصر في الطلب|The order is empty
noData:لا توجد بيانات بعد|No data yet
secServices:خدماتنا|Our Services
aboutT:جمال متكامل في مكان واحد|Complete beauty, one place
aboutP:في صالون إيمان جمال نقدّم لكِ تجربة عناية متكاملة بأيدي متخصصات وبأجود الخامات، في أجواء راقية تشعرك بالراحة والاهتمام من أول لحظة.|At Eman Gamal we offer a complete care experience by trained specialists using premium products, in a refined space that makes you feel cared for from the first moment.
f1:متخصصات محترفات|Expert specialists
f1d:خبرة وعناية بكل تفصيلة|Care in every detail
f2:خامات أصلية|Premium products
f2d:أفضل الماركات العالمية|Trusted global brands
f3:أجواء راقية|Refined space
f3d:راحة وخصوصية كاملة|Comfort and privacy
hoursV:يومياً من 10 صباحاً حتى 10 مساءً|Daily 10 AM - 10 PM
bookBranch:احجزي في هذا الفرع|Book at this branch
whatsapp:واتساب|WhatsApp
call:اتصال|Call
rights:جميع الحقوق محفوظة|All rights reserved.
off:غير مفعّل|Inactive
addr:العنوان|Address
branchName:اسم الفرع|Branch name
lastVisit:آخر حجز|Last booking
count:عدد الحجوزات|Bookings
items:الخدمات|Items
cstat:الحالة|Status
in:دخول|In
out:خروج|Out
nStations:الأماكن والكراسي|Stations & seats
seats:عدد الكراسي|Seats
station:المكان|Station
addStation:إضافة مكان|Add station
searchPh:ابحثي عن خدمة|Search for a service
taken:هذا الموعد اتحجز، اختاري وقت تاني|That slot was just taken, please choose another time
busy:محاولات كتير، جرّبي بعد شوية|Too many attempts, please try again later
privacy:سياسة الخصوصية|Privacy policy
terms:الشروط|Terms
consent:أوافق على استخدام بياناتي لتأكيد الحجز —|I agree to my data being used to confirm my booking —
netErr:تعذّر الاتصال، جرّبي تاني|Connection problem, please try again
saved:تم الحفظ|Saved
done2:تم|Done
badInput:البيانات غير صحيحة، راجعيها|Please check the data
forbidden:غير مسموح|Not allowed
conflict:العملية متعارضة مع بيانات حالية|Conflicts with existing data
nf:غير موجود|Not found
rateErr:محاولات كتير، جرّبي بعد شوية|Too many attempts, try again later
uploading:جاري رفع الصورة...|Uploading image...
rmImg:إزالة الصورة|Remove image
orderNo:رقم الإيصال|Receipt
voidAct:إلغاء الإيصال|Void receipt
voidReason:سبب الإلغاء (إلزامي)|Reason for voiding (required)
voided:تم إلغاء الإيصال|Receipt voided
zrep:إقفال اليوم (Z)|Day close (Z)
cashTot:كاش|Cash
cardTot:كارت|Card
ordCount:عدد الإيصالات|Receipts
voidTot:الملغي|Voided
firstLast:أول/آخر إيصال|First/last receipt
byCashier:حسب الكاشير|By cashier
pickBranch:اختاري الفرع|Select branch
goCashier:الكاشير|Cashier
loadMore:عرض المزيد|Load more
allSt:كل الحالات|All statuses
searchBk:بحث بالاسم/الهاتف|Search name/phone
noImg:بدون صورة|No image
preview:معاينة|Preview
closeBtn:إغلاق|Close
unofficial:هذا ليس فاتورة ضريبية|Not a tax invoice
waConfirm:أكّدي على واتساب|Confirm on WhatsApp
manageBk:إدارة حجزي|Manage my booking
bkLookup:ابحثي عن حجزك|Find your booking
refNo:الرقم المرجعي|Reference number
last4:آخر 4 أرقام من الهاتف|Last 4 digits of phone
cancelBk:إلغاء الحجز|Cancel booking
cancelDone:تم إلغاء الحجز|Booking cancelled
cantCancel:لا يمكن الإلغاء إلا قبل الموعد بـ|Cancellation is only possible at least
hoursBefore:ساعات|hours before
notFound:الحجز غير موجود أو البيانات غير مطابقة|Booking not found or details do not match
backHome:الرئيسية|Home
mapLink:الخريطة|Map
tomorrowBk:حجوزات بكرة|Tomorrow's bookings
manualBk:حجز جديد|New booking
bkNote:ملاحظة|Note
sendConfirm:رسالة تأكيد|Confirmation message
sendRemind:رسالة تذكير|Reminder message
policy:سياسة الحجز|Booking policy
leadMin:أقل مدة قبل الموعد (دقيقة)|Minimum notice (minutes)
maxDays:أقصى مدة حجز مقدّم (يوم)|Max days ahead
cancelH:نافذة الإلغاء (ساعات)|Cancellation window (hours)
autoConf:تأكيد الحجز تلقائياً|Auto-confirm bookings
waGen:رقم واتساب العام|General WhatsApp number
insta:رابط انستجرام|Instagram link
fb:رابط فيسبوك|Facebook link
mapUrl:رابط الخريطة|Map link
openT:وقت الفتح|Opening time
closeT:وقت الإغلاق|Closing time
offDay:يوم الإجازة|Weekly day off
none:بدون|None
social:تابعينا|Follow us
newBooking:حجز جديد وصل!|New booking!
pickTime:اختاري الوقت|Pick a time
httpsOnly:الروابط لازم تبدأ بـ https://|Links must start with https://
sun:الأحد|Sunday
mon:الاثنين|Monday
tue:الثلاثاء|Tuesday
wed:الأربعاء|Wednesday
thu:الخميس|Thursday
fri:الجمعة|Friday
sat:السبت|Saturday`;
const D={ar:{},en:{}};R.split('\n').forEach(l=>{const i=l.indexOf(':'),[a,e]=l.slice(i+1).split('|');D.ar[l.slice(0,i)]=a;D.en[l.slice(0,i)]=e});
let L=['ar','en'].includes(localStorage.L)?localStorage.L:'ar';
const t=k=>D[L][k]||D.ar[k]||k,$=s=>document.querySelector(s),O=(a,f)=>a.map(f).join(''),nm=o=>esc((L=='ar'?o.name_ar||o.name_en:o.name_en||o.name_ar)||'');
const I=(n,c='')=>`<svg class="ic ${c}"><use href="/icons.svg#${n}"/></svg>`;
const money=n=>(+n).toLocaleString('en')+' '+t('egp');
const api=async(p,b,m)=>{const r=await fetch('/api/'+p,{method:m||(b?'POST':'GET'),headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});const j=await r.json().catch(()=>({}));if(!r.ok)throw j;return j};
function applyLang(){document.documentElement.lang=L;document.documentElement.dir=L=='ar'?'rtl':'ltr';document.querySelectorAll('[data-i]').forEach(e=>e.textContent=t(e.dataset.i));const b=$('#lb');if(b)b.textContent=L=='ar'?'EN':'عربي';window.render&&render()}
function setLang(){L=L=='ar'?'en':'ar';localStorage.L=L;applyLang()}
let mdn=null;document.addEventListener('mousedown',e=>{mdn=e.target});document.addEventListener('keydown',e=>{if(e.key=='Escape'&&$('#m')&&$('#m').innerHTML)closeM()});
const ask=(msg,o)=>new Promise(res=>{o=o||{};const ov=document.createElement('div');ov.className='modal cf';ov.innerHTML=`<div class=box role=alertdialog aria-modal=true aria-labelledby=cft><div class=cfi>${o.danger?'!':'?'}</div><h3 id=cft>${t(o.danger?'askDelT':'askSure')}</h3><p></p>${o.danger?`<small>${t('askUndo')}</small>`:''}<div class=acts><button class="btn o" type=button data-r=0>${t('askNo')}</button><button class="btn ${o.danger?'dg':''}" type=button data-r=1>${t(o.danger?(o.yes||'askYes'):'askOk')}</button></div></div>`;ov.querySelector('p').textContent=msg;const k=e=>{if(e.key==='Escape')f(0)},f=v=>{document.removeEventListener('keydown',k);ov.remove();res(!!v)};ov.addEventListener('click',e=>{if(e.target===ov)f(0);const b=e.target.closest('[data-r]');if(b)f(+b.dataset.r)});document.addEventListener('keydown',k);document.body.appendChild(ov);ov.querySelector('[data-r="0"]').focus()});
const modal=h=>{$('#m').innerHTML=`<div class=modal data-click=g1><div class=box role=dialog aria-modal=true>${h}</div></div>`;const f=$('#m').querySelector('input,select,button');f&&f.focus()},closeM=()=>$('#m').innerHTML='';
const errMsg=e=>e&&e.error?(({bad:'badInput',forbidden:'forbidden',conflict:'conflict',nf:'nf',rate:'rateErr',auth:'forbidden',full:'taken',cap_full:'capFull',over:'stfOver',branch_busy:'branchBusy',last_branch:'lastBranch',no_add:'noAddBranch'})[e.error]||'netErr'):'netErr';
function toast(m,k){let w=document.getElementById('tw');if(!w){w=document.createElement('div');w.id='tw';w.setAttribute('aria-live','polite');w.setAttribute('role','status');document.body.appendChild(w)}const x=document.createElement('div');x.className='toast '+(k||'ok');x.textContent=m;w.appendChild(x);setTimeout(()=>x.remove(),k=='err'?5000:2500)}
const act=async(fn,ok,btn)=>{if(btn){if(btn.dataset.busy)return;btn.dataset.busy=1;btn.disabled=true}try{const r=await fn();ok&&toast(t(ok));return r}catch(e){if(e&&e.error=='auth'){location.reload();return}toast(t(errMsg(e)),'err')}finally{if(btn){delete btn.dataset.busy;btn.disabled=false}}};
window.addEventListener('unhandledrejection',e=>{if(e.reason&&e.reason.error)toast(t(errMsg(e.reason)),'err')});
const waPh=p=>{p=String(p||'').replace(/\D/g,'');return p.startsWith('0')?'20'+p.slice(1):p};
const waMsg=(x,kind)=>{const n=x.name,sv=L=='ar'?x.sa||x.svc_ar:x.se||x.svc_en,d=x.date+' '+x.time;return L=='ar'?(kind=='c'?`أهلاً ${n}، تم تأكيد حجزك في صالون إيمان جمال: ${sv} يوم ${d}. رقم الحجز ${x.ref}.`:`أهلاً ${n}، تذكير بموعدك في صالون إيمان جمال: ${sv} يوم ${d}. لو محتاجة تغيّري الموعد من فضلك كلّمينا. رقم الحجز ${x.ref}.`):(kind=='c'?`Hello ${n}, your booking at Eman Gamal Salon is confirmed: ${sv} on ${d}. Ref ${x.ref}.`:`Hello ${n}, a reminder of your appointment at Eman Gamal Salon: ${sv} on ${d}. Please contact us if you need to change it. Ref ${x.ref}.`)};
const waLink=(x,kind)=>'https://wa.me/'+waPh(x.phone)+'?text='+encodeURIComponent(waMsg(x,kind));
let _pn=null,_ac=null;const _bt=document.title;document.addEventListener('click',()=>{try{_ac=_ac||new(window.AudioContext||window.webkitAudioContext)()}catch(e){}},{once:true});
const notifyNew=n=>{if(_pn!==null&&n>_pn){toast(t('newBooking'));try{if(_ac){const o=_ac.createOscillator(),g=_ac.createGain();o.connect(g);g.connect(_ac.destination);o.frequency.value=880;g.gain.value=.08;o.start();o.stop(_ac.currentTime+.25)}}catch(e){}}_pn=n;document.title=(n?'('+n+') ':'')+_bt};
const tomorrow=()=>cairoDay(1);
function manualModal(o){const sv=o.services.filter(s=>s.cat!='product'&&s.active!==0);
modal(`<div class=mh><h3>${t('manualBk')}</h3><button class="btn s ibtn" data-click=g2 aria-label="${t('closeBtn')}">${I('x')}</button></div><div class=fg>${o.branches?`<label class=f for=mbb><span>${t('branch')}</span><select id=mbb>${O(o.branches,b=>`<option value=${b.id}>${nm(b)}</option>`)}</select></label>`:''}<label class=f for=mbs><span>${t('reqService')}</span><select id=mbs>${O(sv,x=>`<option value=${x.id}>${nm(x)}</option>`)}</select></label><label class=f for=mbd><span>${t('date')}</span><input type=date id=mbd min="${cairoDay()}" value="${cairoDay()}"></label><label class=f for=mbt><span>${t('pickTime')}</span><select id=mbt></select></label><label class=f for=mbn><span>${t('name')}</span><input id=mbn autocomplete=off></label><label class=f for=mbp><span>${t('phone')}</span><input id=mbp type=tel dir=ltr autocomplete=off></label><label class="f w" for=mbo><span>${t('bkNote')}</span><input id=mbo maxlength=200></label></div><div class=acts><button class=btn id=mbk>${t('save')}</button></div>`);
const g=id=>document.querySelector('#m #'+id),sl=async()=>{try{const r=await api(`slots?branch=${o.branches?g('mbb').value:o.branch}&service=${g('mbs').value}&date=${g('mbd').value}`);g('mbt').innerHTML=r.filter(x=>x.free>0).map(x=>`<option>${x.t}</option>`).join('')||`<option value="">-</option>`}catch(e){g('mbt').innerHTML=''}};
['mbs','mbd'].concat(o.branches?['mbb']:[]).forEach(i=>g(i).onchange=sl);sl();
g('mbk').onclick=()=>act(async()=>{await api('bookings/manual',{branch_id:o.branches?+g('mbb').value:o.branch,service_id:+g('mbs').value,date:g('mbd').value,time:g('mbt').value,name:g('mbn').value,phone:dg(g('mbp').value),note:g('mbo').value});closeM();o.done&&await o.done()},'saved',g('mbk'))}
const out=async()=>{await api('logout',{});location.reload()};
async function guard(roles,go){const r=await api('me').catch(()=>({me:null}));r.setup=!r.me&&location.hash=='#setup';if(r.me&&roles.includes(r.me.role))return go(r.me);
document.body.innerHTML=`<div class="modal lgn"><form class=box id=lf novalidate><img class=lgo src=/img/logo-full-brown.webp width=110 height=111 alt="Eman Gamal Beauty Salon"><h2>${r.setup?t('setup'):t('login')}</h2><label class=fl for=u>${t('user')}</label><input id=u autocomplete=username autocapitalize=none spellcheck=false placeholder="${t('user')}"><label class=fl for=p>${t('pass')}</label><div class=pw><input id=p type=password autocomplete="${r.setup?'new-password':'current-password'}" placeholder="${t('pass')}"><button type=button class=pwb id=pwb aria-label="${t('showPw')}">${t('showPw')}</button></div>${r.setup?`<label class=fl for=n>${t('name')}</label><input id=n placeholder="${t('name')}"><label class=fl for=tk>Setup token</label><input id=tk type=password autocomplete=off placeholder="Setup token">`:''}<p id=er role=alert></p><button class=btn style=width:100% id=lg type=submit>${t('login')}</button></form></div>`;
pwb.onclick=()=>{const h=p.type=='password';p.type=h?'text':'password';pwb.textContent=t(h?'hidePw':'showPw');pwb.setAttribute('aria-label',pwb.textContent);p.focus()};u.focus();
lf.onsubmit=async ev=>{ev.preventDefault();er.textContent='';lg.disabled=true;lg.classList.add('ld');try{if(r.setup)await api('setup',{username:u.value,password:p.value,name:n.value,token:tk.value});await api('login',{username:u.value,password:p.value});location.reload()}catch(e){lg.disabled=false;lg.classList.remove('ld');er.textContent=t('bad');lf.classList.remove('shk');void lf.offsetWidth;lf.classList.add('shk')}}}
const shrink=f=>new Promise(ok=>{const i=new Image();i.onload=()=>{const s=Math.min(1,900/i.width),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.85).split(',')[1])};i.src=URL.createObjectURL(f)});

const poll=(fn,ms=45000)=>{let bad=0,t0;const run=async()=>{if(document.hidden)return;try{await fn();bad=0}catch(e){if(e&&e.error=='auth'){location.reload();return}bad=Math.min(bad+1,5)}clearTimeout(t0);t0=setTimeout(run,ms*2**bad)};document.addEventListener('visibilitychange',()=>{if(!document.hidden)run()});t0=setTimeout(run,ms)};

const dg=s=>String(s??'').replace(/[٠-٩۰-۹]/g,c=>{const i='٠١٢٣٤٥٦٧٨٩'.indexOf(c);return i>=0?i:'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)});
const cairoDay=(n=0)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(new Date(Date.now()+n*864e5));
document.addEventListener('DOMContentLoaded',()=>{const y=document.getElementById('yr');if(y)y.textContent=new Date().getFullYear()});

/* Event handlers (CSP: no inline handlers). Dispatched by the delegation block in app.js via data-click / data-change / data-input / data-keydown. */
H.g1=function(event,A){event.target==this&&mdn==this&&closeM()};/* onclick */
H.g2=function(event,A){closeM()};/* onclick */
