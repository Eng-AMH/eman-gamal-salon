/* content.js - كل المحتوى اللي بيتغير من غير ما نلمس الكود: النصوص، الصور الثابتة، ترتيب الأقسام، المميزات، الآراء.
   (الفئات والخدمات والأسعار من لوحة الأدمن، مش من هنا.) */
const SITE={
images:{
  logo:'/img/logo2.webp',               // علامة الشعار (النافبار + الفوتر)
  wordmark:'/img/wordmark.webp',        // اسم الصالون المكتوب
  loginLogo:'/img/logo-full-brown.webp' // لوجو شاشة دخول الإدارة والكاشير
},
sections:[ // غيّري الترتيب بنقل السطر، أو اجعلي show:false لإخفاء قسم
  {id:'services',show:true},
  {id:'about',   show:true},
  {id:'reviews', show:true},
  {id:'contact', show:true}
],
// أيقونات الفئات الأساسية (احتياطي لو الباك إند ما رجّعش الفئات). الفئات الجديدة بتاخد أيقونتها من لوحة الأدمن.
categories:{nails:'hand',makeup:'palette',hair:'scissors',skin:'smile',wax:'wind',spa:'flower-2',bath:'sparkles'},
features:[['award','f1','f1d'],['gem','f2','f2d'],['heart','f3','f3d']],
reviews:[], // آراء حقيقية بس، الشكل: {n:'الاسم',s:'الفرع/الخدمة',a:'النص عربي',e:'English text'}
texts:`brand:صالون إيمان جمال للتجميل|Beauty Salon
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
heroT:جمالك بيبدأ من هنا|Complete beauty services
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
aboutT:احجزي جلستك في اقرب فرع لإطلالة أجمل بكل ثقة|Complete beauty, one place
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
sat:السبت|Saturday
bath:الحمامات المغربية والتركية|Moroccan & Turkish Baths
stages:المراحل|Stages
chooseStage:اختاري الجلسة|Choose a session
startsFrom:تبدأ من|From
nCats:الفئات|Categories
catAdd:إضافة فئة|Add category
catTitle:الفئة|Category
catIcon:الأيقونة|Icon
catSort:الترتيب (الأصغر الأول)|Order (smallest first)
catHint:كل فئة لازم ترتبط بمحطة (كراسي) عشان الحجز يشتغل. لو المحطة مش موجودة اعمليها الأول من تبويب المحطات. الفئة اللي عليها خدمات ما تتحذفش.|Each category must use a station (chairs) so booking works. Create the station first in the Stations tab if needed. A category that still has services cannot be deleted.
catBuilt:فئة أساسية: تقدري تعدّلي اسمها وأيقونتها بس ما تتحذفش|Built-in category: you can rename it and change its icon, but not delete it
svStages:المراحل (اختياري)|Stages (optional)
stgHint:كل مرحلة ليها سعرها ومدتها وبتتحجز لوحدها. لو الخدمة ليها مراحل بتبقى عنوان بس في المنيو، والعميلة بتختار مرحلة. سيبي المدة فاضية لو نفس مدة الخدمة.|Each stage has its own price and duration and is booked on its own. A service with stages is only a heading in the menu; the client picks a stage. Leave the duration empty to use the service duration.
stgName:اسم المرحلة|Stage name
stgNameEn:اسم المرحلة (إنجليزي)|Stage name (English)
stgAdd:إضافة مرحلة|Add stage
stgDel:حذف المرحلة|Remove stage
svHasStg:مراحل|stages
cancelCall:لإلغاء الحجز أو تعديله تواصلي مع الفرع:|To cancel or change this booking please contact the branch:`
};
