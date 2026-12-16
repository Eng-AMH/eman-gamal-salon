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
needSvc:اختاري الخدمة والفرع الأول|Please choose a service and a branch first
needDate:اختاري التاريخ الأول|Please choose a date first
needTime:اختاري الوقت الأول|Please choose a time first
needName:اكتبي اسمك (حرفين على الأقل)|Please enter your name (at least 2 letters)
needPhone:رقم الموبايل غير صحيح، اكتبيه 11 رقم زي 01012345678|Invalid mobile number, please enter 11 digits like 01012345678
needConsent:علّمي على خانة الموافقة تحت عشان نكمل الحجز|Please tick the consent box below to continue
badSlot:الموعد ده مبقاش متاح، اختاري وقت تاني|This time is no longer available, please choose another
badSvc:الخدمة دي مش متاحة للحجز دلوقتي، اختاري خدمة تانية|This service cannot be booked right now, please choose another
login:دخول|Sign in
cashLogin:دخول الكاشير|Cashier sign in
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
nServices:الأصناف والآيتمز|Sections & items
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
reopenNote:تقدري تفتحيه تاني من حالة الحجز لو الميعاد لسه فاضي.|You can reopen it from the booking status if the time is still free.
askUndo:لا يمكن التراجع عن هذا الإجراء.|This can’t be undone.
delBranch:حذف الفرع|Delete branch
delBranchQ:سيتم حذف فرع «{n}» مع محطاته وأيام إجازاته. الحجوزات والفواتير القديمة تفضل محفوظة.|Branch “{n}” and its stations and closures will be deleted. Past bookings and receipts are kept.
branchBusy:لا يمكن حذف الفرع، عليه حجوزات قادمة أو موظفين. انقليهم أو ألغيهم الأول.|This branch still has upcoming bookings or staff. Move or cancel them first.
lastBranch:لا يمكن حذف آخر فرع.|You can’t delete the last branch.
noAddBranch:إضافة الفروع غير متاحة.|Adding branches is disabled.
cancelBkQ:متأكدة من إلغاء الحجز؟|Cancel this booking?
bkPaid:الحجز ده مدفوع. الغي الفاتورة الأول من تبويب الجلسات وبعدها تقدر تلغي الحجز.|This booking is paid. Void the invoice in Sessions first, then cancel the booking.
clT:أيام الإغلاق (إجازات وأعياد)|Closure days (holidays)
clHint:اختاري الفرع والتاريخ. العميلات مش هيقدروا يحجزوا في الأيام دي. الحجوزات اللي اتعملت قبل كده مش بتتلغي لوحدها.|Pick a branch and dates. Clients cannot book on these days. Existing bookings are not cancelled automatically.
clAll:كل الفروع|All branches
clFrom:من تاريخ|From
clTo:إلى تاريخ (اختياري)|To (optional)
clReason:السبب (اختياري)|Reason (optional)
clAdd:إغلاق الأيام دي|Close these days
clOpen:إعادة فتح|Reopen
clDelQ:هتفتحي الأيام دي للحجز تاني؟|Reopen these days for booking?
clHasT:فيه حجوزات في الأيام دي|There are bookings on these days
clHasQ:الحجوزات دي هتفضل زي ما هي. لازم تلغيها أو تكلمي العميلات بنفسك.|These bookings stay as they are. Cancel them or call the clients yourself.
clHasGo:أقفل برضه|Close anyway
bkUp:النهارده والجاية|Today & upcoming
bkToday:النهارده بس|Today only
bkMore:ظاهر أول 200 حجز بس. اختاري يوم معيّن أو ابحثي بالاسم عشان توصلي لباقي الحجوزات.|Showing the first 200 bookings only. Pick a day or search by name to find the rest.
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
pendH:إلغاء الحجز المعلّق قبل الميعاد بـ (ساعات)|Cancel unconfirmed bookings this many hours before the appointment
pendHint:لو الكاشير ما أكدش الحجز لحد قبل الميعاد بالمدة دي، بيتلغي لوحده ويفضّي مكانه (مش قبل ساعة من وقت الحجز). 0 = مفيش إلغاء تلقائي.|If the cashier has not confirmed a booking by this many hours before the appointment, it is cancelled automatically and frees its place (never within 1 hour of being made). 0 = no automatic cancel.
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
monthSess:حجوزات هذا الشهر (مؤكدة ومنفّذة)|Bookings this month (confirmed & done)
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
finT:احجزي ميعادك أونلاين|Book your session online
finK:حجز أونلاين|Online booking
fLinks:روابط سريعة|Quick links
fTop:للأعلى|Back to top
aboutT:صالون إيمان جمال في دمياط الجديدة وكفر سعد|Eman Gamal salon in New Damietta and Kafr Saad
aboutP:اختاري الجلسة والفرع والميعاد من الموقع. السعر ومدة الجلسة مكتوبين قدامك قبل ما تحجزي.|Pick your session, branch and time online. You see the price and length before you book.
f1:متخصصات محترفات|Expert specialists
f1d:خبرة وعناية بكل تفصيلة|Care in every detail
f2:خامات أصلية|Premium products
f2d:أفضل الماركات العالمية|Trusted global brands
f3:أجواء راقية|Refined space
f3d:راحة وخصوصية كاملة|Comfort and privacy
hoursFmt:يومياً من {a} حتى {b}|Daily {a} - {b}
hoursOffFmt:من {a} حتى {b}، إجازة يوم {d}|{a} - {b}, closed on {d}
hAm:صباحاً|AM
hPm:مساءً|PM
hMid:منتصف الليل|midnight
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
menuBtn:القائمة|Menu
searchBtn:بحث|Search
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
addSvc:إضافة خدمة أخرى|Add another service
ordTtl:ترتيب الخدمات|Order of services
ordHint:رتّبي الخدمات بالأسهم زي ما تحبي، والمواعيد بتتحدث لوحدها طالما الصالون فاضي.|Re-order the services with the arrows; times update automatically as long as the salon is free.
ordBusy:الصالون مش فاضي بالترتيب ده في الميعاد ده. جرّبي ترتيب تاني أو غيّري الميعاد.|The salon is not free at this time in that order. Try another order or change the time.
moveUp:تحريك لأعلى|Move up
moveDown:تحريك لأسفل|Move down
changeTime:تغيير ميعاد الحجز|Change booking time
chainNote:الخدمات بتتنفذ ورا بعض بالترتيب ده في نفس اليوم|Services are done one after another, same day
modeSame:كله في يوم واحد|All in one visit
modeSplit:كل خدمة في ميعاد لوحدها|Each service on its own time
modeHint:عايزة خدمة النهارده وخدمة تانية يوم تاني أو في وقت مختلف؟ اختاري «كل خدمة في ميعاد لوحدها».|Want one service today and another on a different day or time? Choose “Each service on its own time”.
pickWhen:اختاري اليوم والوقت|Pick a day and time
needAll:اختاري يوم ووقت لكل خدمة|Please pick a day and time for every service
splitOverlap:خدمتين ميعادهم متداخل في نفس اليوم، غيّري ميعاد واحدة منهم|Two services overlap on the same day, please change one of them
booked1:اتحجزت|Booked
partOk:اتحجز جزء من طلبك، والباقي محتاج ميعاد تاني.|Part of your request is already booked; the rest needs another time.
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
waAsk:واتساب للتأكيد|WhatsApp to confirm
nbNew:حجز جديد بانتظار تأكيدك|New booking waiting for your confirmation
nbMore:حجوزات تانية بانتظار التأكيد|more bookings waiting
policy:سياسة الحجز|Booking policy
leadMin:أقل مدة قبل الموعد (دقيقة)|Minimum notice (minutes)
maxDays:أقصى مدة حجز مقدّم (يوم)|Max days ahead
cancelH:تحذير الإلغاء القريب (ساعات قبل الميعاد)|Late-cancel warning (hours before the appointment)
cancelHint:لو لغيتي حجز ميعاده أقل من المدة دي، هتظهرلك رسالة تحذير قبل التأكيد. 0 = من غير تحذير.|If you cancel a booking whose time is closer than this, a warning is shown before you confirm. 0 = no warning.
cancelSoon:تنبيه: ميعاد الحجز بعد أقل من {h} ساعة. الأفضل تكلمي العميلة قبل الإلغاء.|Note: this booking is in less than {h} hours. It is better to call the client before cancelling.
termsH:شروط الحجز (بتظهر في صفحة الشروط)|Booking terms (shown on the Terms page)
termsAr:النص بالعربي|Arabic text
termsEn:النص بالإنجليزي (اختياري)|English text (optional)
termsHint:اكتبي سياسة الإلغاء والتأخير والدفع. سطر فاضي بين كل فقرة والتانية. لو سبتيه فاضي بيظهر نص عام.|Write your cancellation, lateness and payment policy. Leave a blank line between paragraphs. If empty a short generic text is shown.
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
dupBk:عندك حجز بالفعل في نفس الميعاد ده. شوفيه من صفحة "حجزي" برقم الحجز، أو اختاري ميعاد تاني.|You already have a booking at this time. Check it from "My booking" with its reference, or pick another time.
whyPast:اليوم ده فات. اختاري تاريخ من النهارده ورايح.|That day has passed. Please pick today or a later date.
whyFar:التاريخ ده بعيد لسه ومش متاح للحجز دلوقتي. اختاري تاريخ أقرب.|This date is too far ahead to book yet. Please pick an earlier date.
whyClosed:الفرع مقفول في اليوم ده (إجازة). اختاري يوم تاني.|The branch is closed on this day (holiday). Please pick another day.
whyOff:اليوم ده الإجازة الأسبوعية للفرع. اختاري يوم تاني.|This is the branch's weekly day off. Please pick another day.
whyLate:مفيش مواعيد متاحة النهارده (الوقت فات أو الحجز بيتقفل قبل الموعد بشوية). جرّبي بكرة.|No more times are available today (the booking cut-off has passed). Please try tomorrow.
whyNone:مفيش مواعيد متاحة للخدمة دي في اليوم ده. جرّبي يوم تاني.|No times are available for this service on this day. Please try another day.
whyNostaff:الخدمة دي مش متاحة للحجز في الفرع ده حالياً. اختاري فرع تاني أو تواصلي معانا|This service can't be booked at this branch right now. Try another branch or contact us
whyFull:كل مواعيد اليوم ده ممتلئة. جرّبي يوم تاني.|All times on this day are full. Please try another day.
whyErr:حصلت مشكلة في تحميل المواعيد. جرّبي تاني.|We could not load the times. Please try again.
autoCx:الحجز ده اتلغى لأنه ما اتأكدش قبل الميعاد. لو لسه حابة تحجزي، احجزي ميعاد جديد أو كلمي الفرع:|This booking was cancelled because it was not confirmed before the appointment. Please book again or call the branch:
cancelCall:لإلغاء الحجز أو تعديله تواصلي مع الفرع:|To cancel or change this booking please contact the branch:
stp1:الخدمة|Service
stp2:الموعد|Date & time
stp3:بياناتك|Your details
stp4:المراجعة|Review
wzStep:الخطوة {n} من {m}|Step {n} of {m}
ttl1:اختاري الخدمة والفرع|Choose your service and branch
sub1:تقدري تضيفي أكتر من خدمة، وهتتنفذ ورا بعض في نفس اليوم.|Add as many services as you like; they are done back to back on the same day.
ttl2:اختاري اليوم والوقت|Pick a day and a time
sub2:المواعيد المتاحة بتظهر بعد ما تختاري اليوم.|Available times appear once you pick a day.
ttl3:بياناتك|Your details
sub3:هنتواصل معاكي على الرقم ده عشان نأكد الحجز.|We will contact you on this number to confirm.
ttl4:راجعي حجزك|Review your booking
sub4:اتأكدي من التفاصيل قبل ما تبعتي الطلب.|Check the details before you send the request.
today:النهارده|Today
tomorrow:بكرة|Tomorrow
otherDate:تاريخ تاني|Another date
selSvcs:الخدمات المختارة|Selected services
noSvcYet:لسه ما اخترتيش خدمة. اختاري من القايمة تحت.|No service yet. Pick one from the list below.
pickSvc:اختاري خدمة|Choose a service
open_now:مفتوح الآن|Open now
closed_now:مقفول دلوقتي|Closed now
openUntil:مفتوح حتى {t}|Open until {t}
opensAt:بيفتح {t}|Opens at {t}
closedToday:إجازة النهارده|Closed today
heroOpen:مفتوح الآن في {b} حتى {t}|Open now at {b} until {t}
heroClosed:مقفول دلوقتي، بنفتح {t}|Closed now, opening {t}
heroBrowse:تصفّحي الخدمات|Browse services
svSub:اختاري الخدمة وشوفي السعر والمدة، وبعدها احجزي في أقرب فرع.|See the price and duration, then book at the nearest branch.
secAbout:عن الصالون|About us
secContact:فروعنا|Our branches
morning:صباحاً|Morning
afternoon:بعد الظهر|Afternoon
evening:مساءً|Evening
edit:تعديل|Edit
yourBooking:حجزك|Your booking
dur:المدة|Duration
when:الموعد|When
confirmNote:الحجز بيتأكد من الصالون. هنتواصل معاكي على واتساب أو بالتليفون، ومش مؤكد قبل كده.|The salon confirms every booking. We will contact you on WhatsApp or by phone; it is not confirmed before that.
okTitle:وصلنا طلب حجزك|We received your booking request
okSub:لسه ما اتأكدش. هنتواصل معاكي لتأكيده، أو تأكديه بنفسك على واتساب.|It is not confirmed yet. We will contact you, or you can confirm it yourself on WhatsApp.
copyRef:نسخ|Copy
copied:اتنسخ|Copied
addCal:إضافة للتقويم|Add to calendar
fName:اسمك|Your name
fPhone:رقم الموبايل|Mobile number
phoneHint:11 رقم زي 01012345678|11 digits, like 01012345678
noRes:مفيش خدمات بالاسم ده.|No services match your search.
clrSearch:مسح البحث|Clear search
tlSent:وصل الطلب|Received
tlConf:اتأكد|Confirmed
tlDone:تمّت|Done
tlCx:اتلغى|Cancelled
bkLead:اكتبي رقم الحجز وآخر 4 أرقام من رقم موبايلك.|Enter your reference and the last 4 digits of your mobile number.
findItem:دوّري على خدمة أو منتج|Search services or products
payMethod:طريقة الدفع|Payment method
viewCart:عرض الطلب|View order
itemsN:{n} عناصر|{n} items
allCats:الكل|All
bkEmpty:مفيش حجوزات في الفترة دي.|No bookings in this period.
payNow:تحصيل|Collect
attPending:{n} حجز بيستنى التأكيد|{n} bookings waiting for confirmation
attOne:حجز واحد بيستنى التأكيد|1 booking waiting for confirmation
attGo:راجعي الحجوزات|Review bookings
attNone:مفيش حاجة بتستنى. كله تمام.|Nothing is waiting. All clear.
revRange:الإيرادات|Revenue
maxSv:أقصى عدد 4 خدمات في الحجز الواحد|Up to 4 services per booking
secsT:الأصناف والآيتمز|Sections & items
secNew:صنف جديد|New section
itemNew:آيتم جديد|New item
itemEdit:تفاصيل الآيتم|Item details
secEdit:تعديل الصنف|Edit section
secBack:كل الأصناف|All sections
itemsN:آيتم|items
secEmpty:الصنف ده لسه مفيهوش آيتمز. دوسي «آيتم جديد» وضيفي أول واحد.|No items yet. Press "New item" to add the first.
secHint:الصنف هو العنوان (زي «الباديكير والمانيكير»)، وجواه الآيتمز اللي العميلة بتحجزها. دوسي على أي آيتم تشوفي تفاصيله وتحطي عليه صورة وخصم.|A section is a heading; its items are what clients book. Open an item to set its image and discount.
itName:اسم الآيتم|Item name
itMins:المدة بالدقايق (فاضية = نفس مدة الصنف)|Minutes (empty = same as section)
discT:خصم لفترة محدودة|Limited-time discount
discPct:نسبة الخصم %|Discount %
discEnd:ينتهي في|Ends at
discNoEnd:من غير تاريخ انتهاء بيفضل شغال لحد ما تشيليه.|With no end date it stays on until you remove it.
disc1:24 ساعة|24 hours
disc3:3 أيام|3 days
disc7:أسبوع|1 week
discClr:إلغاء الخصم|Remove discount
discNow:السعر بعد الخصم|Price after discount
discWas:بدل|instead of
itInh:الصورة من الصنف|Image from the section
dayU:يوم|d
tkOff:انتهى|Ended
secNote:الآيتمز اللي جوه الصنف بتتعدل من هنا. صفحة الصنف بتغيّر الاسم والقسم والصورة بس.|Items inside are edited here.
`
};
