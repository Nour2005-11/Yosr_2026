/* ==========================================================
   يُسَر — i18n.js
   التبديل بين العربية والإنجليزية مع تغيير اتجاه الصفحة
   النصوص من قاعدة البيانات تبقى بلغتها الأصلية كما كتبها أصحابها
   ========================================================== */
(function () {
  'use strict';

  const DICT = {
    ar: {
      'nav.home': 'الرئيسية', 'nav.orgs': 'المؤسسات', 'nav.opps': 'الفرص', 'nav.register': 'انضم إلينا',
      'nav.login': 'دخول', 'nav.portal': 'حسابي', 'nav.news': 'الأخبار',
      'common.loading': 'جارٍ التحميل…', 'common.viewAll': 'عرض الكل', 'common.search': 'بحث',
      'common.searchPlaceholder': 'ابحث باسم المؤسسة أو الخدمة أو المدينة…',
      'common.save': 'حفظ', 'common.cancel': 'إلغاء', 'common.send': 'إرسال', 'common.close': 'إغلاق',
      'common.name': 'الاسم', 'common.email': 'البريد الإلكتروني', 'common.phone': 'الهاتف',
      'common.city': 'المدينة', 'common.governorate': 'المحافظة', 'common.password': 'كلمة المرور',
      'common.all': 'الكل', 'common.choose': '— اختاري —', 'common.logout': 'تسجيل الخروج',
      'common.none': 'لا يوجد', 'common.yes': 'نعم', 'common.no': 'لا', 'common.date': 'التاريخ',
      'home.eyebrow': 'منصة فلسطينية للأشخاص ذوي الإعاقة',
      'home.title': 'لكل قدرة <em>طريق</em>، ولكل عسر <em>يسر</em>',
      'home.lead': 'منصة تجمع الأشخاص ذوي الإعاقة بالمؤسسات والخدمات والفرص في قطاع غزة، بخصوصية محفوظة وخطوة واحدة في كل مرة.',
      'home.ctaPrimary': 'ابحث عن خدمة', 'home.ctaSecondary': 'سجّل كمستفيد',
      'home.statOrgs': 'مؤسسة معتمدة', 'home.statBenef': 'مستفيد مسجّل', 'home.statOpps': 'فرصة متاحة', 'home.statGovs': 'محافظات مغطاة',
      'home.servicesTitle': 'الخدمات', 'home.servicesDesc': 'ست فئات خدمات، وتُعرض المؤسسات المقدمة لها فور اعتمادها',
      'home.servicesEmpty': 'ستظهر فئات الخدمات هنا بعد تجهيز البيانات المرجعية.',
      'home.orgsTitle': 'مؤسسات شريكة', 'home.orgsDesc': 'تُعرض المؤسسة بعد التحقق من ترخيصها واعتمادها من فريق المنصة',
      'home.orgsEmpty': 'لا توجد مؤسسات معتمدة بعد. المؤسسات التي تسجّل نفسها تظهر هنا مباشرة بعد الاعتماد.',
      'home.dirKicker': 'من دليل المؤسسات', 'home.verified': 'معتمدة',
      'home.orgServices': 'خدمة', 'home.orgOpps': 'فرصة',
      'home.privacyTitle': 'خصوصية محفوظة', 'home.privacySub': 'بياناتك تظهر متى ما قررتِ',
      'news.title': 'أخبار المنصة', 'news.lead': 'كل ما يجري مع فريق يُسَر والمؤسسات الشريكة',
      'news.empty': 'ما في أخبار منشورة بعد — أول خبر رح يطلع هون.',
      'notif.title': 'الإشعارات', 'notif.empty': 'ما في إشعارات جديدة', 'notif.markAll': 'تحديد الكل كمقروء',
      'home.verseKicker': 'رسالتنا', 'home.verseSub': 'لكل شخص قدرة تستحق أن تُرى، ولكل مؤسسة دور يستحق أن يُصل.',
      'home.noOrgs': 'لسا ما في مؤسسات معتمدة — كوني أول مؤسسة تنضم.', 'home.newOnPlatform': 'على المنصة حديثاً',
      'home.oppsTitle': 'فرص متاحة', 'home.oppsDesc': 'وظائف وتدريب وتطوّع تنشرها المؤسسات المعتمدة',
      'home.oppsEmpty': 'لا توجد فرص منشورة حالياً. المؤسسات المعتمدة تستطيع نشر الفرص من بوابتها.',
      'home.talentsTitle': 'دليل القدرات', 'home.talentsDesc': 'أشخاص اختاروا عرض مهاراتهم علناً، بأسمائهم الأولى فقط',
      'home.talentsEmpty': 'لا يوجد من اختار الظهور في دليل القدرات بعد.',
      'home.howTitle': 'كيف تعمل المنصة؟',
      'home.how1t': 'أنشئ حسابك', 'home.how1d': 'مستفيد أو مؤسسة أو متطوع، في دقيقة واحدة.',
      'home.how2t': 'حدّد احتياجك', 'home.how2d': 'اطلب خدمة أو قدّم مهاراتك، وأنت تتحكم بمن يراها.',
      'home.how3t': 'نتحقق ونربط', 'home.how3d': 'فريق المنصة يعتمد المؤسسات، والحالات تُوجّه للمختصين.',
      'home.how4t': 'تابع الحالة', 'home.how4d': 'كل خطوة تُسجَّل في ملفك، وكل إجراء في سجل التدقيق.',
      'home.ctaTitle': 'مؤسسة تعمل في هذا المجال؟', 'home.ctaText': 'سجّلي مؤسستك ليتم التحقق من بياناتها واعتمادها وعرض خدماتها على المنصة.',
      'home.ctaBtn': 'انضم كمؤسسة', 'home.verse': 'فإن مع العسر يسرا',
      'dir.title': 'دليل المؤسسات', 'dir.lead': 'مؤسسات معتمدة فقط، مرت على تحقق فريق المنصة',
      'dir.allGovs': 'كل المحافظات', 'dir.allTypes': 'كل الأنواع',
      'dir.empty': 'لا توجد مؤسسات مطابقة لبحثك.', 'dir.orgsCount': 'مؤسسة', 'dir.services': 'خدمة', 'dir.view': 'عرض الملف',
      'opps.title': 'الفرص', 'opps.lead': 'وظائف وتدريب وتطوّع تنشرها المؤسسات المعتمدة',
      'opps.empty': 'لا توجد فرص مطابقة حالياً.', 'opps.remote': 'عن بُعد', 'opps.deadline': 'آخر موعد',
      'opps.salary': 'الراتب', 'opps.seats': 'مقاعد', 'opps.accessibility': 'تسهيلات الوصول',
      'org.about': 'عن المؤسسة', 'org.services': 'الخدمات المقدمة', 'org.opps': 'الفرص المتاحة',
      'org.contact': 'التواصل', 'org.notFound': 'المؤسسة غير موجودة أو لم تُعتمد بعد.',
      'org.verifiedOn': 'معتمدة منذ', 'org.website': 'الموقع الإلكتروني', 'org.noServices': 'لم تُضف خدمات بعد.',
      'orgType.ngo': 'جمعية أهلية', 'orgType.rehab_center': 'مركز تأهيل', 'orgType.school': 'مركز تعليمي',
      'orgType.employer': 'صاحب عمل', 'orgType.gov': 'جهة حكومية',
      'oppType.job': 'وظيفة', 'oppType.training': 'تدريب', 'oppType.volunteer': 'تطوّع',
      'reg.title': 'انضم إلى يُسَر', 'reg.lead': 'اختر نوع الحساب المناسب لك',
      'reg.tabBen': 'مستفيد', 'reg.tabOrg': 'مؤسسة', 'reg.tabVol': 'متطوع',
      'reg.fullName': 'الاسم الكامل', 'reg.birth': 'تاريخ الميلاد', 'reg.gender': 'الجنس',
      'reg.male': 'ذكر', 'reg.female': 'أنثى', 'reg.visibility': 'من يرى ملفك؟',
      'reg.visPrivate': 'أنا فقط (خاص)', 'reg.visOrgs': 'المؤسسات المعتمدة', 'reg.visPublic': 'الجميع في دليل القدرات',
      'reg.visHint': 'البيانات الصحية تبقى داخلية دائماً ولا تُعرض لأي جهة خارج المنصة.',
      'reg.headline': 'عنوان مختصر (يظهر إن اخترت الظهور)', 'reg.notes': 'ملاحظات تساعدنا في خدمتك (اختياري)',
      'reg.consent': 'أوافق على سياسة الخصوصية وشروط الاستخدام',
      'reg.submitBen': 'إنشاء حساب المستفيد',
      'reg.orgName': 'اسم المؤسسة', 'reg.slug': 'الرابط المختصر', 'reg.slugHint': 'حروف إنجليزية صغيرة وأرقام وشرطات فقط',
      'reg.orgType': 'نوع المؤسسة', 'reg.license': 'رقم الترخيص', 'reg.contactName': 'اسم المسؤول',
      'reg.about': 'نبذة عن المؤسسة وخدماتها', 'reg.website': 'الموقع الإلكتروني (اختياري)',
      'reg.consentOrg': 'أقر بأن البيانات صحيحة وأوافق على شروط الانضمام',
      'reg.submitOrg': 'إرسال طلب الانضمام',
      'reg.skills': 'المهارات أو مجالات المساعدة', 'reg.submitVol': 'تسجيل كمتطوع',
      'reg.haveAccount': 'لديك حساب بالفعل؟', 'reg.loginLink': 'تسجيل الدخول',
      'reg.successBen': 'تم إنشاء حسابك بنجاح، يمكنك الدخول الآن.', 'reg.successOrg': 'تم استلام طلب الانضمام، سنراجعه ونعتمد مؤسستك قريباً.',
      'reg.successVol': 'تم تسجيلك كمتطوع، شكراً لك.',
      'login.title': 'تسجيل الدخول', 'login.sub': 'حساب واحد لكل المستخدمين، والواجهة تفتح حسب دورك',
      'login.email': 'البريد الإلكتروني', 'login.password': 'كلمة المرور', 'login.submit': 'دخول',
      'login.noAccount': 'ليس لديك حساب؟', 'login.registerLink': 'سجّل الآن',
      'login.staff': 'دخول فريق المنصة والمؤسسات من هنا، والمستفيدون بنفس الصفحة.',
      'portal.title': 'حسابي', 'portal.profile': 'ملفك الشخصي', 'portal.cases': 'طلباتي وحالاتي',
      'portal.newRequest': 'طلب دعم جديد', 'portal.requestTitle': 'عنوان الطلب', 'portal.requestDesc': 'اشرح احتياجك',
      'portal.category': 'نوع الخدمة', 'portal.priority': 'الأولوية', 'portal.submitRequest': 'إرسال الطلب',
      'portal.noCases': 'لا توجد طلبات بعد. أول طلب لك سيظهر هنا مع رقم متابعة.',
      'portal.visibility': 'مستوى الظهور', 'portal.headline': 'العنوان العام', 'portal.saveProfile': 'حفظ التعديلات',
      'portal.code': 'رقم المتابعة', 'portal.updated': 'تم الحفظ',
      'status.new': 'جديد', 'status.under_review': 'قيد المراجعة', 'status.assigned': 'مُوجّه لمؤسسة',
      'status.in_progress': 'قيد التنفيذ', 'status.waiting': 'بانتظار المستفيد', 'status.resolved': 'تم الحل',
      'status.closed': 'مغلق', 'status.rejected': 'مرفوض', 'status.pending': 'بانتظار المراجعة',
      'status.verified': 'معتمد', 'status.suspended': 'موقوف',
      'status.open': 'مفتوحة', 'status.closed': 'مغلقة', 'status.draft': 'مسودة', 'status.active': 'مفعّل',
      'priority.low': 'منخفضة', 'priority.normal': 'عادية', 'priority.high': 'مرتفعة', 'priority.urgent': 'عاجلة',
      'portalOrg.title': 'بوابة المؤسسة', 'portalOrg.profile': 'ملف المؤسسة', 'portalOrg.opps': 'الفرص المنشورة',
      'portalOrg.addOpp': 'نشر فرصة جديدة', 'portalOrg.cases': 'الحالات', 'portalOrg.noOpps': 'لم تنشر أي فرصة بعد.',
      'portalOrg.noCases': 'لا توجد حالات مسندة لمؤسستك بعد.', 'portalOrg.publish': 'نشر', 'portalOrg.closeOpp': 'إغلاق',
      'portalOrg.pendingNote': 'مؤسستك بانتظار الاعتماد. بعد الاعتماد يمكنك نشر الفرص واستقبال الحالات.',
      'portalOrg.title_opp': 'عنوان الفرصة', 'portalOrg.type': 'نوع الفرصة', 'portalOrg.desc': 'الوصف',
      'portalOrg.seats': 'عدد المقاعد', 'portalOrg.deadline': 'آخر موعد', 'portalOrg.remote': 'عن بُعد',
      'portalOrg.oppType': 'نوع الفرصة', 'portalOrg.status': 'الحالة', 'portalOrg.accept': 'قبول الحالة',
      'footer.about': 'منصة تجمع الأشخاص ذوي الإعاقة بالمؤسسات والخدمات والفرص في غزة.',
      'footer.platform': 'المنصة', 'footer.support': 'الدعم', 'footer.legal': 'قانوني',
      'footer.register': 'التسجيل', 'footer.login': 'تسجيل الدخول', 'footer.privacy': 'سياسة الخصوصية',
      'footer.terms': 'شروط الاستخدام', 'footer.access': 'إمكانية الوصول', 'footer.rights': 'جميع الحقوق محفوظة',
      'footer.contact': 'تواصل معنا',
    },
    en: {
      'nav.home': 'Home', 'nav.orgs': 'Organizations', 'nav.opps': 'Opportunities', 'nav.register': 'Join us',
      'nav.login': 'Sign in', 'nav.portal': 'My account', 'nav.news': 'News',
      'common.loading': 'Loading…', 'common.viewAll': 'View all', 'common.search': 'Search',
      'common.searchPlaceholder': 'Search by organization, service or city…',
      'common.save': 'Save', 'common.cancel': 'Cancel', 'common.send': 'Send', 'common.close': 'Close',
      'common.name': 'Name', 'common.email': 'Email', 'common.phone': 'Phone',
      'common.city': 'City', 'common.governorate': 'Governorate', 'common.password': 'Password',
      'common.all': 'All', 'common.choose': '— Select —', 'common.logout': 'Sign out',
      'common.none': 'None', 'common.yes': 'Yes', 'common.no': 'No', 'common.date': 'Date',
      'home.eyebrow': 'A Palestinian platform for persons with disabilities',
      'home.title': 'Every ability has a <em>path</em>, every hardship has <em>ease</em>',
      'home.lead': 'One platform connecting persons with disabilities to organizations, services and opportunities across Gaza — private by design, one step at a time.',
      'home.ctaPrimary': 'Find a service', 'home.ctaSecondary': 'Register as a beneficiary',
      'home.statOrgs': 'Verified organizations', 'home.statBenef': 'Registered beneficiaries', 'home.statOpps': 'Open opportunities', 'home.statGovs': 'Governorates covered',
      'home.servicesTitle': 'Services', 'home.servicesDesc': 'Six service categories, with the organizations that provide them',
      'home.servicesEmpty': 'Service categories will appear here once reference data is ready.',
      'home.orgsTitle': 'Partner organizations', 'home.orgsDesc': 'Organizations appear after their license is verified',
      'home.orgsEmpty': 'No verified organizations yet. Newly registered organizations appear here right after approval.',
      'home.dirKicker': 'From the directory', 'home.verified': 'Verified',
      'home.orgServices': 'services', 'home.orgOpps': 'opportunities',
      'home.privacyTitle': 'Privacy by default', 'home.privacySub': 'Your details show only when you decide',
      'news.title': 'Platform news', 'news.lead': 'What the Yosr team and partner organizations are up to',
      'news.empty': 'No published news yet — the first update will appear here.',
      'notif.title': 'Notifications', 'notif.empty': 'No new notifications', 'notif.markAll': 'Mark all as read',
      'home.verseKicker': 'Our message', 'home.verseSub': 'Every person has an ability worth seeing, every organization a role worth fulfilling.',
      'home.noOrgs': 'No verified organizations yet — be the first to join.', 'home.newOnPlatform': 'new on the platform',
      'home.oppsTitle': 'Open opportunities', 'home.oppsDesc': 'Jobs, training and volunteering posted by verified organizations',
      'home.oppsEmpty': 'No opportunities published yet. Verified organizations can post from their portal.',
      'home.talentsTitle': 'Talent directory', 'home.talentsDesc': 'People who chose to show their skills publicly, first names only',
      'home.talentsEmpty': 'No one has chosen to appear in the talent directory yet.',
      'home.howTitle': 'How it works',
      'home.how1t': 'Create your account', 'home.how1d': 'Beneficiary, organization or volunteer — in one minute.',
      'home.how2t': 'State your need', 'home.how2d': 'Request a service or offer your skills; you control who sees it.',
      'home.how3t': 'We verify and connect', 'home.how3d': 'The team verifies organizations and routes cases to specialists.',
      'home.how4t': 'Track your case', 'home.how4d': 'Every step is logged in your file, every action in the audit trail.',
      'home.ctaTitle': 'Does your organization work in this field?', 'home.ctaText': 'Register your organization to be verified and list your services on the platform.',
      'home.ctaBtn': 'Join as an organization', 'home.verse': 'Indeed, with hardship comes ease',
      'dir.title': 'Organizations', 'dir.lead': 'Verified organizations only, checked by the platform team',
      'dir.allGovs': 'All governorates', 'dir.allTypes': 'All types',
      'dir.empty': 'No organizations match your search.', 'dir.orgsCount': 'organizations', 'dir.services': 'services', 'dir.view': 'View profile',
      'opps.title': 'Opportunities', 'opps.lead': 'Jobs, training and volunteering from verified organizations',
      'opps.empty': 'No matching opportunities right now.', 'opps.remote': 'Remote', 'opps.deadline': 'Deadline',
      'opps.salary': 'Salary', 'opps.seats': 'Seats', 'opps.accessibility': 'Accessibility',
      'org.about': 'About', 'org.services': 'Services', 'org.opps': 'Open opportunities',
      'org.contact': 'Contact', 'org.notFound': 'Organization not found or not verified yet.',
      'org.verifiedOn': 'Verified since', 'org.website': 'Website', 'org.noServices': 'No services added yet.',
      'orgType.ngo': 'NGO', 'orgType.rehab_center': 'Rehabilitation center', 'orgType.school': 'Training center',
      'orgType.employer': 'Employer', 'orgType.gov': 'Government body',
      'oppType.job': 'Job', 'oppType.training': 'Training', 'oppType.volunteer': 'Volunteering',
      'reg.title': 'Join Yosr', 'reg.lead': 'Choose the account that fits you',
      'reg.tabBen': 'Beneficiary', 'reg.tabOrg': 'Organization', 'reg.tabVol': 'Volunteer',
      'reg.fullName': 'Full name', 'reg.birth': 'Date of birth', 'reg.gender': 'Gender',
      'reg.male': 'Male', 'reg.female': 'Female', 'reg.visibility': 'Who can see your profile?',
      'reg.visPrivate': 'Only me (private)', 'reg.visOrgs': 'Verified organizations', 'reg.visPublic': 'Everyone in the talent directory',
      'reg.visHint': 'Health information always stays internal and is never shown outside the platform.',
      'reg.headline': 'Short headline (shown if you choose visibility)', 'reg.notes': 'Notes that help us serve you (optional)',
      'reg.consent': 'I agree to the privacy policy and terms of use',
      'reg.submitBen': 'Create beneficiary account',
      'reg.orgName': 'Organization name', 'reg.slug': 'Short link', 'reg.slugHint': 'Lowercase English letters, numbers and dashes only',
      'reg.orgType': 'Organization type', 'reg.license': 'License number', 'reg.contactName': 'Contact person',
      'reg.about': 'About the organization and its services', 'reg.website': 'Website (optional)',
      'reg.consentOrg': 'I confirm the data is accurate and accept the membership terms',
      'reg.submitOrg': 'Submit membership request',
      'reg.skills': 'Skills or areas you can help with', 'reg.submitVol': 'Register as volunteer',
      'reg.haveAccount': 'Already have an account?', 'reg.loginLink': 'Sign in',
      'reg.successBen': 'Account created successfully. You can sign in now.', 'reg.successOrg': 'Your request was received; we will review and verify your organization soon.',
      'reg.successVol': 'You are registered as a volunteer. Thank you.',
      'login.title': 'Sign in', 'login.sub': 'One account for everyone — the interface opens according to your role',
      'login.email': 'Email', 'login.password': 'Password', 'login.submit': 'Sign in',
      'login.noAccount': "Don't have an account?", 'login.registerLink': 'Register',
      'login.staff': 'Platform team and organizations sign in here; beneficiaries use the same page.',
      'portal.title': 'My account', 'portal.profile': 'My profile', 'portal.cases': 'My requests and cases',
      'portal.newRequest': 'New support request', 'portal.requestTitle': 'Request title', 'portal.requestDesc': 'Describe your need',
      'portal.category': 'Service type', 'portal.priority': 'Priority', 'portal.submitRequest': 'Submit request',
      'portal.noCases': 'No requests yet. Your first request will appear here with a tracking code.',
      'portal.visibility': 'Visibility', 'portal.headline': 'Public headline', 'portal.saveProfile': 'Save changes',
      'portal.code': 'Tracking code', 'portal.updated': 'Saved',
      'status.new': 'New', 'status.under_review': 'Under review', 'status.assigned': 'Assigned',
      'status.in_progress': 'In progress', 'status.waiting': 'Waiting for beneficiary', 'status.resolved': 'Resolved',
      'status.closed': 'Closed', 'status.rejected': 'Rejected', 'status.pending': 'Pending review',
      'status.verified': 'Verified', 'status.suspended': 'Suspended',
      'status.open': 'Open', 'status.closed': 'Closed', 'status.draft': 'Draft', 'status.active': 'Active',
      'priority.low': 'Low', 'priority.normal': 'Normal', 'priority.high': 'High', 'priority.urgent': 'Urgent',
      'portalOrg.title': 'Organization portal', 'portalOrg.profile': 'Organization profile', 'portalOrg.opps': 'Published opportunities',
      'portalOrg.addOpp': 'Post a new opportunity', 'portalOrg.cases': 'Cases', 'portalOrg.noOpps': 'No opportunities published yet.',
      'portalOrg.noCases': 'No cases assigned to your organization yet.', 'portalOrg.publish': 'Publish', 'portalOrg.closeOpp': 'Close',
      'portalOrg.pendingNote': 'Your organization is pending verification. Once verified you can post opportunities and receive cases.',
      'portalOrg.title_opp': 'Opportunity title', 'portalOrg.type': 'Opportunity type', 'portalOrg.desc': 'Description',
      'portalOrg.seats': 'Seats', 'portalOrg.deadline': 'Deadline', 'portalOrg.remote': 'Remote',
      'portalOrg.oppType': 'Opportunity type', 'portalOrg.status': 'Status', 'portalOrg.accept': 'Accept case',
      'footer.about': 'A platform connecting persons with disabilities to organizations, services and opportunities in Gaza.',
      'footer.platform': 'Platform', 'footer.support': 'Support', 'footer.legal': 'Legal',
      'footer.register': 'Register', 'footer.login': 'Sign in', 'footer.privacy': 'Privacy policy',
      'footer.terms': 'Terms of use', 'footer.access': 'Accessibility', 'footer.rights': 'All rights reserved',
      'footer.contact': 'Contact us',
    },
  };

  const KEY = 'yosr-lang';
  let lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'ar';

  function t(key, fallback) {
    return (DICT[lang] && DICT[lang][key]) || (DICT.ar[key]) || fallback || key;
  }

  function apply() {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key, el.textContent);
      if (el.hasAttribute('data-i18n-html')) el.innerHTML = val;
      else el.textContent = val;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-lang-btn]').forEach((b) => { b.textContent = lang === 'ar' ? 'EN' : 'عربي'; });
    document.title = document.title.replace(/\s*—.*$/, '') + ' — ' + (lang === 'ar' ? 'يُسَر' : 'Yosr');
  }

  window.I18N = {
    t,
    get lang() { return lang; },
    setLang(next) {
      lang = next === 'en' ? 'en' : 'ar';
      localStorage.setItem(KEY, lang);
      apply();
      document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
      if (window.API && document.body && document.body.dataset.user) {
        API.patch('/api/me/prefs', { locale: lang }).catch(() => {});
      }
    },
    toggle() { this.setLang(lang === 'ar' ? 'en' : 'ar'); },
    apply,
  };
  window.t = t;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lang-btn]');
    if (btn) { e.preventDefault(); window.I18N.toggle(); }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
