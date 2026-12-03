import { AmenityId, Language, PropertyType } from '../types/housing';

export interface Translations {
  brandName: string;
  cityFixed: string;
  nav: {
    home: string;
    browse: string;
    studentDashboard: string;
    landlordDashboard: string;
    addListing: string;
    signIn: string;
    signOut: string;
    integrationGuide: string;
  };
  langToggleLabel: string;
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allDistricts: string;
    allTypes: string;
    maxPriceLabel: string;
    searchCta: string;
    publishCta: string;
  };
  home: {
    featuredTitle: string;
    featuredSubtitle: string;
    noFeaturedTitle: string;
    noFeaturedDesc: string;
    viewAll: string;
    districtsTitle: string;
    districtsSubtitle: string;
    howTitle: string;
    studentsStepTitle: string;
    studentsStepDesc: string;
    landlordsStepTitle: string;
    landlordsStepDesc: string;
    mapStepTitle: string;
    mapStepDesc: string;
    errachidiaScopeNote: string;
  };
  search: {
    title: string;
    scopeNotice: string;
    filtersTitle: string;
    keywordLabel: string;
    keywordPlaceholder: string;
    districtLabel: string;
    typeLabel: string;
    minPrice: string;
    maxPrice: string;
    minRooms: string;
    anyRooms: string;
    amenitiesLabel: string;
    sortLabel: string;
    sortNewest: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    resetFilters: string;
    resultsCount: string;
    emptyTitle: string;
    emptyDesc: string;
    viewList: string;
    viewMap: string;
    loadingMessage: string;
  };
  card: {
    perMonth: string;
    rooms: string;
    roomSingle: string;
    available: string;
    unavailable: string;
    saveAria: string;
    unsaveAria: string;
    viewDetails: string;
    noPhotosTitle: string;
    noPhotosHint: string;
  };
  detail: {
    backToResults: string;
    photosTab: string;
    videosTab: string;
    noRealPhotos: string;
    noVideos: string;
    videoBadge: string;
    videoDemoExplain: string;
    descriptionTitle: string;
    specsTitle: string;
    cityLabel: string;
    districtLabel: string;
    addressLabel: string;
    typeLabel: string;
    roomsLabel: string;
    priceLabel: string;
    amenitiesTitle: string;
    mapTitle: string;
    mapSubtitle: string;
    openExternalMap: string;
    contactTitle: string;
    contactNote: string;
    phoneLabel: string;
    whatsappLabel: string;
    emailLabel: string;
    hoursLabel: string;
    noSharedContact: string;
    saveProperty: string;
    savedProperty: string;
    inquiryTitle: string;
    inquiryName: string;
    inquiryPhone: string;
    inquiryEmail: string;
    inquiryMoveIn: string;
    inquiryMessage: string;
    inquiryPlaceholder: string;
    sendInquiry: string;
    inquirySent: string;
    inquiryValidationError: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    emailRequiredNotice: string;
    nameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    passwordLabel: string;
    roleLabel: string;
    roleStudent: string;
    roleLandlord: string;
    loginBtn: string;
    registerBtn: string;
    switchToRegister: string;
    switchToLogin: string;
    demoSectionTitle: string;
    demoStudentBtn: string;
    demoLandlordBtn: string;
    validationRequired: string;
    validationEmail: string;
    validationPassword: string;
    loginSuccess: string;
    registerSuccess: string;
    verifyTitle: string;
    verifySubtitle: string;
    verifyCodeLabel: string;
    verifyBtn: string;
    verifyingBtn: string;
    sendingCodeBtn: string;
    resendBtn: string;
    backToEditEmail: string;
    codeExpiryHint: string;
    codeSentSuccess: string;
    codeResentSuccess: string;
    sendErrorGeneric: string;
    invalidCodeError: string;
    accountGateTitle: string;
    accountGateDesc: string;
    accountGateCta: string;
    emailLinkedBadge: string;
    forgotPasswordLink: string;
    forgotTitle: string;
    forgotSubtitle: string;
    forgotSendBtn: string;
    forgotCodeSent: string;
    newPasswordLabel: string;
    confirmPasswordLabel: string;
    passwordMismatch: string;
    resetPasswordBtn: string;
    resettingPasswordBtn: string;
    resetSuccess: string;
    wrongPassword: string;
    backToLogin: string;
    gateHeadline: string;
    gateSubtitle: string;
    gateTabLogin: string;
    gateTabRegister: string;
    gatePoint1: string;
    gatePoint2: string;
    gatePoint3: string;
    googleSignInBtn: string;
    googleSigningInBtn: string;
    orDivider: string;
    googlePopupError: string;
  };
  studentDash: {
    title: string;
    subtitle: string;
    savedTab: string;
    inquiriesTab: string;
    savedCount: string;
    inquiriesCount: string;
    noSavedTitle: string;
    noSavedDesc: string;
    exploreBtn: string;
    noInquiriesTitle: string;
    noInquiriesDesc: string;
    statusPending: string;
    statusReplied: string;
    moveInLabel: string;
    removeSaved: string;
  };
  landlordDash: {
    title: string;
    subtitle: string;
    addBtn: string;
    myListingsTab: string;
    inquiriesTab: string;
    totalListings: string;
    activeListings: string;
    totalInquiries: string;
    noListingsTitle: string;
    noListingsDesc: string;
    editBtn: string;
    deleteBtn: string;
    confirmDeleteMsg: string;
    confirmYes: string;
    confirmNo: string;
    toggleAvailable: string;
    markReplied: string;
    noInquiries: string;
    formTitleAdd: string;
    formTitleEdit: string;
    cancelEdit: string;
    fieldTitleAr: string;
    fieldTitleFr: string;
    fieldDescAr: string;
    fieldDescFr: string;
    fieldPrice: string;
    fieldRooms: string;
    fieldType: string;
    fieldCity: string;
    fieldCityLockedNote: string;
    fieldDistrict: string;
    fieldAddressAr: string;
    fieldAddressFr: string;
    fieldAmenities: string;
    fieldMapTitle: string;
    fieldMapHint: string;
    fieldMediaTitle: string;
    uploadPhotosBtn: string;
    uploadVideosBtn: string;
    addSamplePhoto: string;
    addSampleVideo: string;
    removeMedia: string;
    fieldContactTitle: string;
    fieldContactName: string;
    fieldContactPhone: string;
    fieldContactWhatsapp: string;
    fieldContactEmail: string;
    fieldContactHours: string;
    shareToggleLabel: string;
    submitAdd: string;
    submitUpdate: string;
    saveSuccess: string;
    updateSuccess: string;
    deleteSuccess: string;
    validationHeader: string;
  };
  map: {
    pinLabel: string;
    clickToPin: string;
    selectedCoords: string;
    zoomIn: string;
    zoomOut: string;
    resetView: string;
    errachidiaBadge: string;
    ouedZiz: string;
    landmarksLegend: string;
    loadingMap: string;
    unavailableTitle: string;
    unavailableDesc: string;
    openGoogleMaps: string;
    dragHint: string;
  };
  integration: {
    buttonLabel: string;
    title: string;
    subtitle: string;
    closeBtn: string;
    dbTitle: string;
    dbDesc: string;
    mediaTitle: string;
    mediaDesc: string;
    mapsTitle: string;
    mapsDesc: string;
    demoNotice: string;
  };
  propertyTypes: Record<PropertyType, string>;
  amenities: Record<AmenityId, string>;
  footer: {
    tagline: string;
    scope: string;
    rights: string;
    termsLink: string;
  };
  legal: {
    modalTitle: string;
    lastUpdated: string;
    introNotice: string;
    closeBtn: string;
    section1Title: string;
    section1Body: string;
    section2Title: string;
    section2Body: string;
    section3Title: string;
    section3Body: string;
    section4Title: string;
    section4Body: string;
  };
  director: {
    roleBadge: string;
    displayName: string;
    modalTitle: string;
    bio: string;
    fullNameLabel: string;
    fullNameValue: string;
    birthDateLabel: string;
    locationLabel: string;
    whatsappLabel: string;
    facebookLabel: string;
    instagramLabel: string;
    emailLabel: string;
    closeBtn: string;
    openAriaLabel: string;
  };
  moderation: {
    legalAgreementLabel: string;
    mediaFormatsHint: string;
    uploadingMedia: string;
    statusPending: string;
    statusApproved: string;
    statusRejected: string;
    rejectionReasonTitle: string;
    submittedPendingNotice: string;
    accountBlockedError: string;
    reportBtn: string;
    reportModalTitle: string;
    reportModalSubtitle: string;
    reportReasonPlaceholder: string;
    reportSubmitBtn: string;
    reportCancelBtn: string;
    reportSuccess: string;
    reportRevertedNotice: string;
    listingUnavailableNotice: string;
    adminNavLabel: string;
    adminTitle: string;
    adminSubtitle: string;
    adminClaimTitle: string;
    adminClaimSubtitle: string;
    adminClaimBtn: string;
    adminLoginTitle: string;
    adminLoginSubtitle: string;
    adminEmailLabel: string;
    adminPasswordLabel: string;
    adminLoginBtn: string;
    adminLogoutBtn: string;
    adminBackToSite: string;
    adminTabPending: string;
    adminTabApproved: string;
    adminTabRejected: string;
    adminTabBlocked: string;
    adminEmptyQueue: string;
    adminUploaderLabel: string;
    adminGalleryLabel: string;
    adminVideosLabel: string;
    adminNoPhotos: string;
    adminNoVideos: string;
    adminApproveBtn: string;
    adminRejectBtn: string;
    adminRejectReasonPlaceholder: string;
    adminRejectConfirmBtn: string;
    adminDeleteBanBtn: string;
    adminBlockUserCheckbox: string;
    adminDeleteBanConfirmBtn: string;
    adminUnblockBtn: string;
    adminReportsBadge: string;
    adminBlockedUsersEmpty: string;
    adminGoogleBtn: string;
    adminStarterSeedBtn: string;
    adminStarterSeedDone: string;
  };
  pwa: {
    installBtn: string;
    iosInstallBtn: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    close: string;
    offlineNotice: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ar: {
    brandName: 'IFRI',
    cityFixed: 'الرشيدية',
    nav: {
      home: 'الرئيسية',
      browse: 'تصفح السكن',
      studentDashboard: 'فضاء الطالب',
      landlordDashboard: 'فضاء المالك',
      addListing: 'أضف إعلانًا',
      signIn: 'تسجيل الدخول',
      signOut: 'تسجيل الخروج',
      integrationGuide: 'الربط التقني',
    },
    langToggleLabel: 'Français',
    hero: {
      kicker: 'منصة كراء السكن في مدينة الرشيدية فقط',
      title: 'ابحث عن سكن للكراء في الرشيدية، أو اعرض منزلك مباشرة',
      subtitle:
        'منصة محلية مخصصة للطلبة والعائلات وأصحاب المنازل في جميع أحياء الرشيدية؛ تصفّح الشقق والغرف مع الصور والخريطة وتواصل مع المالك دون وسطاء.',
      searchPlaceholder: 'ابحث بالعنوان، الحي أو الوصف (مثل: ستوديو قرب الكلية)...',
      allDistricts: 'جميع أحياء الرشيدية',
      allTypes: 'كل أنواع السكن',
      maxPriceLabel: 'أقصى سعر (درهم)',
      searchCta: 'بحث عن سكن',
      publishCta: 'إضافة إعلان سكن',
    },
    home: {
      featuredTitle: 'مساكن متاحة حاليًا في الرشيدية',
      featuredSubtitle: 'عروض محينة للطلاب والعائلات في مختلف أحياء المدينة.',
      noFeaturedTitle: 'لا توجد إعلانات سكن منشورة حاليًا',
      noFeaturedDesc: 'تُعرض هنا الإعلانات الحقيقية التي يضيفها أصحاب المنازل في مدينة الرشيدية فقط.',
      viewAll: 'عرض جميع النتائج',
      districtsTitle: 'استكشف أحياء الرشيدية',
      districtsSubtitle: 'اختر المنطقة القريبة من كليتك أو مقر عملك لعرض المساكن المتوفرة فيها فقط.',
      howTitle: 'كيف تعمل منصة IFRI في الرشيدية؟',
      studentsStepTitle: '01. للطلاب والباحثين عن سكن',
      studentsStepDesc:
        'ابحث حسب الحي والسعر وعدد الغرف والمرافق، واطلع على الصور والفيديو وموقع المنزل على الخريطة.',
      landlordsStepTitle: '02. لأصحاب المنازل',
      landlordsStepDesc:
        'أنشئ إعلانك خلال دقائق، حدد موقع المنزل بدبوس على خريطة الرشيدية، واختر بيانات التواصل التي تشاركها.',
      mapStepTitle: '03. تركيز حصري على الرشيدية',
      mapStepDesc:
        'جميع الإعلانات ونتائج البحث مخصصة لمدينة الرشيدية ومناطقها فقط لضمان دقة النتائج وسرعة الوصول.',
      errachidiaScopeNote: 'نتائج البحث محصورة في مدينة الرشيدية (تافيلالت) ومناطقها.',
    },
    search: {
      title: 'نتائج البحث عن السكن في الرشيدية',
      scopeNotice: 'عرض العقارات المتواجدة في مدينة الرشيدية ومناطقها فقط.',
      filtersTitle: 'تصفية النتائج',
      keywordLabel: 'كلمة مفتاحية',
      keywordPlaceholder: 'ستوديو، مكيف، قرب الكلية...',
      districtLabel: 'الحي أو المنطقة بالرشيدية',
      typeLabel: 'نوع السكن',
      minPrice: 'أدنى سعر (درهم)',
      maxPrice: 'أقصى سعر (درهم)',
      minRooms: 'الحد الأدنى للغرف',
      anyRooms: 'أي عدد',
      amenitiesLabel: 'المرافق المتوفرة',
      sortLabel: 'ترتيب حسب',
      sortNewest: 'الأحدث أولًا',
      sortPriceAsc: 'السعر: من الأقل إلى الأعلى',
      sortPriceDesc: 'السعر: من الأعلى إلى الأقل',
      resetFilters: 'إعادة ضبط الفلاتر',
      resultsCount: 'عقارًا متاحًا في الرشيدية',
      emptyTitle: 'لم يتم العثور على مساكن مطابقة لبحثك',
      emptyDesc: 'جرّب توسيع نطاق السعر أو اختيار حي آخر داخل مدينة الرشيدية.',
      viewList: 'عرض الشبكة',
      viewMap: 'عرض الخريطة',
      loadingMessage: 'جارٍ تحديث النتائج...',
    },
    card: {
      perMonth: '/ شهر',
      rooms: 'غرف',
      roomSingle: 'غرفة واحدة',
      available: 'متاح للكراء',
      unavailable: 'تم الكراء',
      saveAria: 'حفظ السكن في المفضلة',
      unsaveAria: 'إزالة السكن من المفضلة',
      viewDetails: 'التفاصيل والتواصل',
      noPhotosTitle: 'بدون صور مرفوعة بعد',
      noPhotosHint: 'تُعرض الصور الحقيقية التي يرفعها صاحب المنزل فقط',
    },
    detail: {
      backToResults: 'العودة إلى نتائج البحث',
      photosTab: 'الصور',
      videosTab: 'مقاطع الفيديو',
      noRealPhotos: 'لم يرفع صاحب المنزل صورًا حقيقية لهذا السكن بعد. يمكنك التواصل معه لطلب صور أو تحديد موعد معاينة.',
      noVideos: 'لم يضف صاحب المنزل مقاطع فيديو لهذا السكن بعد.',
      videoBadge: 'جولة فيديو',
      videoDemoExplain:
        'معاينة تفاعلية لمقطع الفيديو (في الإنتاج يتم تشغيل الفيديو المرفوع عبر خدمة تخزين الوسائط).',
      descriptionTitle: 'الوصف الكامل للسكن',
      specsTitle: 'المواصفات الأساسية',
      cityLabel: 'المدينة',
      districtLabel: 'الحي / المنطقة',
      addressLabel: 'وصف الموقع',
      typeLabel: 'نوع السكن',
      roomsLabel: 'عدد الغرف',
      priceLabel: 'السومة الكرائية',
      amenitiesTitle: 'المرافق المتوفرة',
      mapTitle: 'موقع السكن على خريطة الرشيدية',
      mapSubtitle: 'الموقع التقريبي أو الدقيق المحدد من طرف صاحب المنزل داخل الرشيدية.',
      openExternalMap: 'فتح الإحداثيات في Google Maps',
      contactTitle: 'بيانات التواصل مع صاحب المنزل',
      contactNote: 'تظهر فقط وسائل التواصل التي وافق صاحب المنزل على مشاركتها.',
      phoneLabel: 'الهاتف',
      whatsappLabel: 'واتساب',
      emailLabel: 'البريد الإلكتروني',
      hoursLabel: 'أوقات التواصل المفضلة',
      noSharedContact: 'فضّل صاحب المنزل التواصل عبر نموذج الاستفسار أسفله فقط.',
      saveProperty: 'حفظ في المفضلة',
      savedProperty: 'محفوظ في المفضلة',
      inquiryTitle: 'إرسال طلب معاينة أو استفسار',
      inquiryName: 'الاسم الكامل',
      inquiryPhone: 'رقم الهاتف',
      inquiryEmail: 'البريد الإلكتروني',
      inquiryMoveIn: 'تاريخ الانتقال المتوقع',
      inquiryMessage: 'رسالتك لصاحب المنزل',
      inquiryPlaceholder: 'مرحبًا، أود الاستفسار عن توفر السكن وموعد للمعاينة...',
      sendInquiry: 'إرسال الطلب',
      inquirySent: 'تم إرسال طلبك بنجاح وحفظه في لوحة التحكم الخاصة بك.',
      inquiryValidationError: 'يرجى ملء الاسم ورقم الهاتف والرسالة قبل الإرسال.',
    },
    auth: {
      loginTitle: 'تسجيل الدخول إلى منصة IFRI',
      loginSubtitle: 'ادخل بحسابك المرتبط بالبريد الإلكتروني كطالب أو كصاحب منزل في الرشيدية.',
      registerTitle: 'إنشاء حساب جديد مرتبط بالبريد الإلكتروني',
      registerSubtitle: 'كل حساب جديد على IFRI يتطلب ربطه وتأكيده عبر بريدك الإلكتروني.',
      emailRequiredNotice: 'إلزامي: يجب ربط الحساب ببريد إلكتروني صالح وتأكيده قبل التفعيل.',
      nameLabel: 'الاسم الكامل',
      emailLabel: 'البريد الإلكتروني',
      phoneLabel: 'رقم الهاتف',
      passwordLabel: 'كلمة المرور',
      roleLabel: 'نوع الحساب',
      roleStudent: 'طالب / باحث عن سكن',
      roleLandlord: 'صاحب منزل',
      loginBtn: 'دخول بالبريد الإلكتروني',
      registerBtn: 'إرسال رمز التأكيد للبريد',
      switchToRegister: 'ليس لدي حساب؟ إنشاء حساب جديد',
      switchToLogin: 'لديك حساب بالفعل؟ سجّل الدخول',
      demoSectionTitle: 'دخول تجريبي سريع (مرتبط ببريد إلكتروني)',
      demoStudentBtn: 'طالب (salma.etudiante@ifri.ma)',
      demoLandlordBtn: 'صاحب منزل (lahcen.proprio@ifri.ma)',
      validationRequired: 'يرجى تعبئة جميع الحقول المطلوبة.',
      validationEmail: 'يرجى إدخال بريد إلكتروني صحيح.',
      validationPassword: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
      loginSuccess: 'مرحبًا بك! تم تسجيل الدخول بنجاح.',
      registerSuccess: 'تم تأكيد بريدك الإلكتروني وإنشاء حسابك بنجاح.',
      verifyTitle: 'تأكيد ربط البريد الإلكتروني',
      verifySubtitle: 'أدخل رمز التحقق المرسل إلى بريدك الإلكتروني لتفعيل الحساب:',
      verifyCodeLabel: 'رمز التحقق (6 أرقام)',
      verifyBtn: 'تأكيد البريد وتفعيل الحساب',
      verifyingBtn: 'جارٍ التحقق من الرمز...',
      sendingCodeBtn: 'جارٍ إرسال رمز التحقق...',
      resendBtn: 'إعادة إرسال الرمز',
      backToEditEmail: 'تغيير البريد الإلكتروني',
      codeExpiryHint: 'تنتهي صلاحية الرمز بعد 10 دقائق. تحقق من البريد الوارد أو مجلد الرسائل غير المرغوب فيها.',
      codeSentSuccess: 'تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني بنجاح.',
      codeResentSuccess: 'تم إرسال رمز تحقق جديد صالح لمدة 10 دقائق إلى بريدك الإلكتروني.',
      sendErrorGeneric: 'تعذر إرسال رمز التحقق. يرجى المحاولة مجددًا.',
      invalidCodeError: 'رمز التحقق غير صحيح أو منتهي الصلاحية. يرجى مراجعة الرمز والمحاولة مجددًا.',
      accountGateTitle: 'يتطلب إنشاء حساب مرتبط بالبريد الإلكتروني',
      accountGateDesc: 'لإضافة إعلانات أو متابعة طلبات السكن، سجّل الدخول أو أنشئ حسابًا مرتبطًا ببريدك الإلكتروني.',
      accountGateCta: 'إنشاء حساب بالبريد الإلكتروني',
      emailLinkedBadge: 'حساب مرتبط بالبريد الإلكتروني',
      forgotPasswordLink: 'نسيت كلمة السر؟',
      forgotTitle: 'استعادة كلمة السر',
      forgotSubtitle:
        'أدخل البريد الإلكتروني المرتبط بحسابك كطالب أو صاحب منزل لإرسال رمز التحقق وتعيين كلمة سر جديدة.',
      forgotSendBtn: 'إرسال رمز استعادة كلمة السر',
      forgotCodeSent:
        'تم إرسال رمز استعادة كلمة السر المكون من 6 أرقام إلى بريدك الإلكتروني بنجاح.',
      newPasswordLabel: 'كلمة السر الجديدة',
      confirmPasswordLabel: 'تأكيد كلمة السر الجديدة',
      passwordMismatch: 'كلمتا السر غير متطابقتين.',
      resetPasswordBtn: 'تأكيد الرمز وتحديث كلمة السر',
      resettingPasswordBtn: 'جارٍ تحديث كلمة السر...',
      resetSuccess:
        'تمت استعادة وتحديث كلمة السر بنجاح! يمكنك الآن تسجيل الدخول بكلمة السر الجديدة.',
      wrongPassword:
        'كلمة السر غير صحيحة. يمكنك الضغط على «نسيت كلمة السر؟» لاستعادتها عبر البريد.',
      backToLogin: 'العودة إلى تسجيل الدخول',
      gateHeadline: 'سجّل الدخول أو أنشئ حسابك للدخول إلى منصة IFRI',
      gateSubtitle:
        'منصة سكن الطلبة والعائلات في مدينة الرشيدية. يلزم تأكيد الحساب بالبريد الإلكتروني قبل تصفح العروض أو نشر إعلان.',
      gateTabLogin: 'تسجيل الدخول',
      gateTabRegister: 'إنشاء حساب جديد',
      gatePoint1: 'عروض حقيقية وموثقة في أحياء مدينة الرشيدية فقط',
      gatePoint2: 'خريطة تفاعلية دقيقة وتواصل مباشر مع أصحاب المنازل',
      gatePoint3: 'حماية الحساب وتفعيله برمز تحقق عبر بريدك الإلكتروني',
      googleSignInBtn: 'المتابعة بحساب Google',
      googleSigningInBtn: 'جارٍ تسجيل الدخول عبر Google...',
      orDivider: 'أو عبر البريد الإلكتروني',
      googlePopupError: 'تعذر إتمام تسجيل الدخول عبر Google. يرجى السماح بالنوافذ المنبثقة والمحاولة مجددًا.',
    },
    studentDash: {
      title: 'لوحة تحكم الطالب والباحث عن سكن',
      subtitle: 'تابع العقارات التي قمت بحفظها وطلبات المعاينة المرسلة لأصحاب المنازل.',
      savedTab: 'المساكن المحفوظة',
      inquiriesTab: 'طلباتي المرسلة',
      savedCount: 'مساكن محفوظة',
      inquiriesCount: 'طلبات مرسلة',
      noSavedTitle: 'لا توجد مساكن محفوظة بعد',
      noSavedDesc: 'تصفح عروض الرشيدية واضغط على زر الحفظ للرجوع إليها لاحقًا.',
      exploreBtn: 'تصفح المساكن في الرشيدية',
      noInquiriesTitle: 'لم ترسل أي طلبات بعد',
      noInquiriesDesc: 'افتح أي إعلان في الرشيدية وأرسل طلب معاينة مباشر لصاحب المنزل.',
      statusPending: 'قيد الانتظار',
      statusReplied: 'تمت المراجعة',
      moveInLabel: 'تاريخ الانتقال',
      removeSaved: 'إزالة',
    },
    landlordDash: {
      title: 'لوحة تحكم صاحب المنزل',
      subtitle: 'أضف إعلانات الكراء في الرشيدية، عدّل تفاصيلها، وحدد موقعها وبيانات التواصل.',
      addBtn: 'إضافة إعلان جديد',
      myListingsTab: 'إعلاناتي',
      inquiriesTab: 'طلبات الطلاب الواردة',
      totalListings: 'إجمالي الإعلانات',
      activeListings: 'إعلانات متاحة',
      totalInquiries: 'الطلبات الواردة',
      noListingsTitle: 'لا توجد إعلانات مضافة بعد',
      noListingsDesc: 'ابدأ بإضافة أول منزل أو غرفة للكراء في مدينة الرشيدية.',
      editBtn: 'تعديل',
      deleteBtn: 'حذف',
      confirmDeleteMsg: 'هل أنت متأكد من حذف هذا الإعلان؟',
      confirmYes: 'نعم، حذف',
      confirmNo: 'إلغاء',
      toggleAvailable: 'تغيير التوفر',
      markReplied: 'تحديد كمقروء',
      noInquiries: 'لا توجد طلبات واردة من الطلاب حاليًا.',
      formTitleAdd: 'إضافة إعلان سكن جديد في الرشيدية',
      formTitleEdit: 'تعديل إعلان السكن',
      cancelEdit: 'إلغاء',
      fieldTitleAr: 'عنوان الإعلان (بالعربية)',
      fieldTitleFr: 'عنوان الإعلان (بالفرنسية - اختياري)',
      fieldDescAr: 'الوصف الكامل للسكن (بالعربية)',
      fieldDescFr: 'وصف السكن بالفرنسية (اختياري)',
      fieldPrice: 'السعر الشهري (بالدرهم MAD)',
      fieldRooms: 'عدد الغرف',
      fieldType: 'نوع السكن',
      fieldCity: 'المدينة',
      fieldCityLockedNote: 'المنصة مخصصة حصريًا لمدينة الرشيدية.',
      fieldDistrict: 'الحي أو المنطقة في الرشيدية',
      fieldAddressAr: 'العنوان أو وصف الموقع',
      fieldAddressFr: 'وصف الموقع بالفرنسية (اختياري)',
      fieldAmenities: 'المرافق المتوفرة',
      fieldMapTitle: 'تحديد موقع المنزل على خريطة الرشيدية',
      fieldMapHint: 'انقر على الخريطة لوضع دبوس الموقع أو اختر الحي ليتم التحديد تلقائيًا.',
      fieldMediaTitle: 'صور ومقاطع فيديو المنزل',
      uploadPhotosBtn: 'رفع صور من الجهاز',
      uploadVideosBtn: 'رفع فيديو من الجهاز',
      addSamplePhoto: 'إضافة صورة تجريبية',
      addSampleVideo: 'إضافة فيديو تجريبي',
      removeMedia: 'حذف',
      fieldContactTitle: 'بيانات التواصل التي تختار مشاركتها',
      fieldContactName: 'اسم المعلن',
      fieldContactPhone: 'رقم الهاتف',
      fieldContactWhatsapp: 'رقم واتساب',
      fieldContactEmail: 'البريد الإلكتروني',
      fieldContactHours: 'أوقات التواصل المناسبة',
      shareToggleLabel: 'مشاركة علنًا في الإعلان',
      submitAdd: 'نشر الإعلان في الرشيدية',
      submitUpdate: 'حفظ التعديلات',
      saveSuccess: 'تم نشر إعلانك بنجاح وهو ظاهر الآن في نتائج البحث بالرشيدية.',
      updateSuccess: 'تم تحديث الإعلان بنجاح.',
      deleteSuccess: 'تم حذف الإعلان.',
      validationHeader: 'يرجى استكمال الحقول المطلوبة التالية:',
    },
    map: {
      pinLabel: 'موقع السكن',
      clickToPin: 'انقر على الخريطة أو اسحب الدبوس لتحديد الموقع',
      selectedCoords: 'الإحداثيات المحددة',
      zoomIn: 'تكبير',
      zoomOut: 'تصغير',
      resetView: 'إعادة التمركز على الرشيدية',
      errachidiaBadge: 'خريطة الرشيدية الواقعية (Google Maps)',
      ouedZiz: 'وادي زيز',
      landmarksLegend: 'خريطة حية لمدينة الرشيدية (تافيلالت)',
      loadingMap: 'جارٍ تحميل خريطة الرشيدية...',
      unavailableTitle: 'تعذر عرض الخريطة التفاعلية حاليًا',
      unavailableDesc:
        'تأكد من تفعيل مفتاح Google Maps API أو الاتصال بالإنترنت، أو افتح الموقع مباشرة عبر Google Maps.',
      openGoogleMaps: 'فتح الرشيدية في Google Maps',
      dragHint: 'يمكنك النقر على الخريطة أو سحب الدبوس',
    },
    integration: {
      buttonLabel: 'دليل الربط التقني (البيانات والخرائط)',
      title: 'مواضع الربط بالخدمات الخلفية في المستقبل',
      subtitle:
        'يعمل التطبيق حاليًا ببيانات تجريبية محفوظة محليًا (localStorage). يوضح هذا الدليل النقاط الجاهزة للربط الإنتاجي:',
      closeBtn: 'إغلاق',
      dbTitle: '1. قاعدة البيانات والتحقق عبر البريد (Database & Gmail SMTP)',
      dbDesc:
        'يتم إرسال رموز التحقق عبر الواجهة الخلفية (/api/auth/*) باستخدام Nodemailer وGmail SMTP عبر متغيري البيئة GMAIL_USER وGMAIL_APP_PASSWORD، بينما تُحفظ الإعلانات والطلبات محليًا عبر src/services/integrationHooks.ts إلى حين ربطها بقاعدة بيانات إنتاجية.',
      mediaTitle: '2. خدمة رفع الصور والفيديو (Media Storage)',
      mediaDesc:
        'تقبل نماذج المالك ملفات الصور والفيديو المحلية حاليًا عبر Data URLs / Object URLs. في الإنتاج يتم ربط الدالة uploadMediaFiles() بخدمة Cloudinary أو Amazon S3 أو Firebase Storage.',
      mapsTitle: '3. خدمة الخرائط (Google Maps Platform)',
      mapsDesc:
        'مكوّن ErrachidiaMap مرتبط الآن بخدمة Google Maps JavaScript API عبر @vis.gl/react-google-maps ومضبوط على مدينة الرشيدية (31.9314, -4.4266) مع دعم التحديد المباشر للدبوس والعربية/الفرنسية.',
      demoNotice: 'ملاحظة: جميع التغييرات التي تقوم بها الآن تُحفظ تلقائيًا في متصفحك للتجربة الكاملة.',
    },
    propertyTypes: {
      studio: 'ستوديو',
      room: 'غرفة مستقلة',
      apartment: 'شقة',
      house: 'منزل كامل',
      shared: 'سكن مشترك للطلبة',
    },
    amenities: {
      wifi: 'إنترنت Wi-Fi',
      ac: 'مكيف هواء',
      water_heater: 'سخان ماء',
      furnished: 'مفروش / أثاث',
      kitchen: 'مطبخ مجهز',
      washing_machine: 'غسالة ملابس',
      balcony: 'شرفة / تيراس',
      parking: 'موقف سيارات',
      near_university: 'قريب من الكلية',
    },
    footer: {
      tagline: 'منصة IFRI لربط الطلاب والباحثين عن سكن بأصحاب المنازل في مدينة الرشيدية.',
      scope: 'خدمة مخصصة لمدينة الرشيدية ومناطقها — المغرب',
      rights: '© 2026 IFRI Errachidia. جميع الحقوق محفوظة.',
      termsLink: 'شروط الاستخدام وسياسة الخصوصية',
    },
    legal: {
      modalTitle: 'شروط الاستخدام وسياسة الخصوصية',
      lastUpdated: 'آخر تحديث: نوفمبر 2026 — الرشيدية',
      introNotice:
        'منصة IFRI مخصصة حصرًا لكراء السكن داخل مدينة الرشيدية بين الطلبة والعائلات وأصحاب المنازل بدون وساطة أو سمسرة.',
      closeBtn: 'إغلاق',
      section1Title: '1. نطاق المنصة والوساطة',
      section1Body:
        'تعمل منصة IFRI كدليل إلكتروني لتسهيل التواصل المباشر بين الباحثين عن سكن وأصحاب المنازل في مدينة الرشيدية ومناطقها فقط، ولا تتدخل المنصة في إبرام العقود أو تحصيل مبالغ الكراء.',
      section2Title: '2. سياسة المراجعة القبلية والمحتوى المقبول',
      section2Body:
        'تخضع جميع الإعلانات الجديدة أو المعدّلة (بما في ذلك الصور بصيغ JPG/PNG/WEBP والفيديو بصيغة MP4) لمراجعة يدوية إلزامية من طرف الإدارة قبل نشرها للعموم. يُمنع منعًا باتًا نشر أي محتوى فاضح أو مسيء أو مضلل أو غير قانوني، ويحق للإدارة رفض الإعلان أو حذفه نهائيًا مع حظر حساب المخالف.',
      section3Title: '3. الخصوصية وحماية المعطيات الشخصية',
      section3Body:
        'تجمع المنصة فقط البيانات الضرورية لتشغيل الحساب (الاسم، البريد الإلكتروني، رقم الهاتف، وتفضيلات التواصل التي يختارها المالك علنًا). تُحفظ البيانات بشكل آمن ولا تُباع أو تُشارك مع أطراف تسويقية خارجية، ويمكن للمستخدم تعديل إعلاناته أو طلب حذف بياناته عبر مراسلة إدارة المنصة.',
      section4Title: '4. مسؤولية المالك والباحث عن سكن',
      section4Body:
        'يتحمل صاحب المنزل كامل المسؤولية عن صحة المعلومات والصور والأسعار المنشورة. كما نوصي جميع الطلبة والباحثين عن سكن بمعاينة السكن ميدانيًا والتأكد من هوية المالك قبل دفع أي تسبيق أو توقيع عقد الكراء.',
    },
    director: {
      roleBadge: 'المدير',
      displayName: 'LAHCEN OUKHOUAOU',
      modalTitle: 'معلومات المدير وصاحب المنصة',
      bio: 'طالب جامعي تخصص الفلسفة التطبيقية في كلية العلوم الإنسانية والاجتماعية بالرشيدية',
      fullNameLabel: 'الاسم الكامل',
      fullNameValue: 'لحسن وخواوو',
      birthDateLabel: 'تاريخ الازدياد',
      locationLabel: 'المنطقة',
      whatsappLabel: 'وتساب',
      facebookLabel: 'فيسبوك',
      instagramLabel: 'أنستغرام',
      emailLabel: 'الإيمايل',
      closeBtn: 'إغلاق',
      openAriaLabel: 'عرض معلومات المدير LAHCEN OUKHOUAOU',
    },
    moderation: {
      legalAgreementLabel:
        'أؤكد أن جميع الصور ومقاطع الفيديو والأوصاف تتوافق مع قواعد المنصة ولا تحتوي على أي محتوى فاضح أو مسيء أو غير قانوني.',
      mediaFormatsHint:
        'الصيغ المسموح بها: صور JPG / PNG / WEBP (الحد الأقصى 5 ميغابايت للصورة) وفيديو MP4 فقط (الحد الأقصى 25 ميغابايت).',
      uploadingMedia: 'جارٍ رفع الملفات والتحقق منها...',
      statusPending: 'قيد مراجعة الإدارة',
      statusApproved: 'معتمد ومنشور',
      statusRejected: 'مرفوض',
      rejectionReasonTitle: 'سبب الرفض من الإدارة:',
      submittedPendingNotice:
        'تم إرسال إعلانك بنجاح وهو الآن قيد مراجعة الإدارة ولن يظهر للعموم إلا بعد الموافقة عليه.',
      accountBlockedError:
        'تم حظر هذا الحساب من قبل إدارة المنصة ولا يمكنه تسجيل الدخول أو نشر إعلانات جديدة.',
      reportBtn: 'الإبلاغ عن الإعلان',
      reportModalTitle: 'الإبلاغ عن إعلان مخالف',
      reportModalSubtitle:
        'إذا كان هذا الإعلان يحتوي على محتوى مسيء أو غير قانوني أو مضلل، يرجى توضيح السبب لإعادة مراجعته.',
      reportReasonPlaceholder: 'اكتب سبب الإبلاغ بوضوح...',
      reportSubmitBtn: 'إرسال البلاغ',
      reportCancelBtn: 'إلغاء',
      reportSuccess: 'تم تسجيل بلاغك بنجاح. شكرًا لمساهمتك في أمان المنصة.',
      reportRevertedNotice:
        'تلقى هذا الإعلان 3 بلاغات أو أكثر وتم إخفاؤه تلقائيًا وإعادته إلى المراجعة.',
      listingUnavailableNotice:
        'هذا الإعلان غير متاح للعرض العام حاليًا لأنه قيد المراجعة أو غير معتمد.',
      adminNavLabel: 'لوحة المراجعة',
      adminTitle: 'لوحة المراجعة والإشراف (/admin)',
      adminSubtitle:
        'مراجعة جميع إعلانات السكن الجديدة (الصور والفيديو والأوصاف) قبل نشرها للعموم.',
      adminClaimTitle: 'إعداد كلمة مرور المدير لأول مرة',
      adminClaimSubtitle:
        'أنشئ كلمة مرور قوية لحماية لوحة المراجعة الخاصة بالإدارة.',
      adminClaimBtn: 'تعيين كلمة مرور المدير والدخول',
      adminLoginTitle: 'تسجيل دخول المدير',
      adminLoginSubtitle:
        'هذه الصفحة محمية ومخصصة لمدير منصة IFRI فقط لمراجعة الإعلانات المعلقة.',
      adminEmailLabel: 'بريد المدير الإلكتروني',
      adminPasswordLabel: 'كلمة مرور الإدارة',
      adminLoginBtn: 'دخول إلى لوحة المراجعة',
      adminLogoutBtn: 'تسجيل خروج الإدارة',
      adminBackToSite: 'العودة إلى الموقع',
      adminTabPending: 'بانتظار المراجعة',
      adminTabApproved: 'المعتمدة',
      adminTabRejected: 'المرفوضة',
      adminTabBlocked: 'الحسابات المحظورة',
      adminEmptyQueue: 'لا توجد إعلانات في هذه القائمة حاليًا.',
      adminUploaderLabel: 'معلومات الناشر',
      adminGalleryLabel: 'معرض الصور المرفوعة',
      adminVideosLabel: 'مقاطع الفيديو المرفوعة',
      adminNoPhotos: 'لم يرفع المعلن صورًا.',
      adminNoVideos: 'لم يرفع المعلن مقاطع فيديو.',
      adminApproveBtn: 'موافقة ونشر',
      adminRejectBtn: 'رفض مع السبب',
      adminRejectReasonPlaceholder: 'اكتب سبب الرفض (يظهر لصاحب الإعلان فقط)...',
      adminRejectConfirmBtn: 'تأكيد الرفض',
      adminDeleteBanBtn: 'حذف وحظر',
      adminBlockUserCheckbox: 'حظر حساب هذا المستخدم نهائيًا',
      adminDeleteBanConfirmBtn: 'تأكيد الحذف النهائي للملفات والإعلان',
      adminUnblockBtn: 'إلغاء الحظر',
      adminReportsBadge: 'بلاغات',
      adminBlockedUsersEmpty: 'لا توجد حسابات محظورة حاليًا.',
      adminGoogleBtn: 'الدخول بحساب المدير عبر Google',
      adminStarterSeedBtn: 'إضافة 3 نماذج إعلانات للرشيدية (للمراجعة)',
      adminStarterSeedDone: 'تمت إضافة 3 إعلانات أولية إلى قائمة الانتظار للمراجعة والموافقة.',
    },
    pwa: {
      installBtn: 'تثبيت التطبيق',
      iosInstallBtn: 'تثبيت على الآيفون',
      iosTitle: 'تثبيت IFRI على هاتف iPhone / iPad',
      iosStep1: '1. اضغط على زر المشاركة (Share) في أسفل متصفح Safari.',
      iosStep2: '2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).',
      close: 'إغلاق',
      offlineNotice: 'أنت غير متصل بالإنترنت — يتم عرض البيانات المحفوظة مؤقتًا.',
    },
  },
  fr: {
    brandName: 'IFRI',
    cityFixed: 'Errachidia',
    nav: {
      home: 'Accueil',
      browse: 'Logements',
      studentDashboard: 'Espace Étudiant',
      landlordDashboard: 'Espace Propriétaire',
      addListing: 'Publier',
      signIn: 'Connexion',
      signOut: 'Déconnexion',
      integrationGuide: 'Architecture',
    },
    langToggleLabel: 'العربية',
    hero: {
      kicker: 'Location de logements dédiée à Errachidia',
      title: 'Trouvez un logement à louer à Errachidia ou publiez votre bien directement',
      subtitle:
        'Plateforme locale dédiée aux étudiants, familles et propriétaires dans tous les quartiers d’Errachidia : explorez les offres avec photos et carte, et contactez le propriétaire sans intermédiaire.',
      searchPlaceholder: 'Rechercher par quartier, titre ou mot-clé (ex: studio FSTE)...',
      allDistricts: 'Tous les quartiers d’Errachidia',
      allTypes: 'Tous les types',
      maxPriceLabel: 'Budget max (MAD)',
      searchCta: 'Rechercher',
      publishCta: 'Déposer une annonce',
    },
    home: {
      featuredTitle: 'Logements disponibles à Errachidia',
      featuredSubtitle: 'Annonces sélectionnées pour étudiants et familles à travers la ville.',
      noFeaturedTitle: 'Aucune annonce publiée pour le moment',
      noFeaturedDesc: 'Seuls les logements réellement ajoutés par les propriétaires à Errachidia sont affichés ici.',
      viewAll: 'Voir toutes les annonces',
      districtsTitle: 'Explorer par quartier à Errachidia',
      districtsSubtitle: 'Sélectionnez un secteur proche de votre faculté ou lieu de travail.',
      howTitle: 'Comment fonctionne IFRI à Errachidia ?',
      studentsStepTitle: '01. Pour les étudiants et chercheurs',
      studentsStepDesc:
        'Filtrez par quartier, budget, nombre de pièces et équipements, puis consultez photos, vidéos et localisation sur la carte.',
      landlordsStepTitle: '02. Pour les propriétaires',
      landlordsStepDesc:
        'Publiez votre annonce en quelques minutes, placez un repère sur la carte d’Errachidia et choisissez vos coordonnées visibles.',
      mapStepTitle: '03. Centré sur Errachidia',
      mapStepDesc:
        'Toutes les annonces et recherches sont strictement limitées à la ville d’Errachidia et ses quartiers pour des résultats pertinents.',
      errachidiaScopeNote: 'Résultats exclusivement limités à la ville d’Errachidia (Tafilalet).',
    },
    search: {
      title: 'Résultats de recherche à Errachidia',
      scopeNotice: 'Affichage exclusif des biens situés à Errachidia et ses quartiers.',
      filtersTitle: 'Filtres de recherche',
      keywordLabel: 'Mot-clé',
      keywordPlaceholder: 'Studio, climatisé, proche FSTE...',
      districtLabel: 'Quartier / Secteur à Errachidia',
      typeLabel: 'Type de logement',
      minPrice: 'Prix min (MAD)',
      maxPrice: 'Prix max (MAD)',
      minRooms: 'Pièces minimum',
      anyRooms: 'Indifférent',
      amenitiesLabel: 'Équipements inclus',
      sortLabel: 'Trier par',
      sortNewest: 'Plus récents',
      sortPriceAsc: 'Prix croissant',
      sortPriceDesc: 'Prix décroissant',
      resetFilters: 'Réinitialiser',
      resultsCount: 'logement(s) disponible(s) à Errachidia',
      emptyTitle: 'Aucun logement ne correspond à vos critères',
      emptyDesc: 'Essayez d’élargir votre budget ou de choisir un autre quartier d’Errachidia.',
      viewList: 'Vue grille',
      viewMap: 'Vue carte',
      loadingMessage: 'Mise à jour des résultats...',
    },
    card: {
      perMonth: '/ mois',
      rooms: 'pièces',
      roomSingle: '1 pièce',
      available: 'Disponible',
      unavailable: 'Loué',
      saveAria: 'Enregistrer ce logement',
      unsaveAria: 'Retirer des favoris',
      viewDetails: 'Voir détails',
      noPhotosTitle: 'Aucune photo réelle ajoutée',
      noPhotosHint: 'Seules les photos réelles téléversées par le propriétaire sont affichées',
    },
    detail: {
      backToResults: 'Retour aux résultats',
      photosTab: 'Photos',
      videosTab: 'Vidéos',
      noRealPhotos: 'Le propriétaire n’a pas encore ajouté de photos réelles pour ce bien. Contactez-le pour demander des photos ou planifier une visite.',
      noVideos: 'Aucune vidéo n’a encore été ajoutée pour ce logement.',
      videoBadge: 'Visite vidéo',
      videoDemoExplain:
        'Aperçu vidéo interactif (en production, lecture directe depuis le service de stockage média).',
      descriptionTitle: 'Description complète',
      specsTitle: 'Caractéristiques principales',
      cityLabel: 'Ville',
      districtLabel: 'Quartier / Secteur',
      addressLabel: 'Précision d’adresse',
      typeLabel: 'Type de bien',
      roomsLabel: 'Nombre de pièces',
      priceLabel: 'Loyer mensuel',
      amenitiesTitle: 'Équipements disponibles',
      mapTitle: 'Localisation à Errachidia',
      mapSubtitle: 'Emplacement indiqué par le propriétaire dans le périmètre d’Errachidia.',
      openExternalMap: 'Ouvrir les coordonnées sur Google Maps',
      contactTitle: 'Coordonnées du propriétaire',
      contactNote: 'Seuls les moyens de contact autorisés par le propriétaire sont affichés.',
      phoneLabel: 'Téléphone',
      whatsappLabel: 'WhatsApp',
      emailLabel: 'E-mail',
      hoursLabel: 'Horaires préférés',
      noSharedContact: 'Le propriétaire préfère être contacté via le formulaire ci-dessous.',
      saveProperty: 'Enregistrer',
      savedProperty: 'Enregistré',
      inquiryTitle: 'Demander une visite ou contacter',
      inquiryName: 'Nom complet',
      inquiryPhone: 'Téléphone',
      inquiryEmail: 'E-mail',
      inquiryMoveIn: 'Date d’entrée souhaitée',
      inquiryMessage: 'Votre message',
      inquiryPlaceholder: 'Bonjour, ce logement est-il disponible pour une visite cette semaine ?',
      sendInquiry: 'Envoyer la demande',
      inquirySent: 'Votre demande a été envoyée et enregistrée dans votre tableau de bord.',
      inquiryValidationError: 'Veuillez renseigner votre nom, téléphone et message.',
    },
    auth: {
      loginTitle: 'Connexion à IFRI',
      loginSubtitle: 'Connectez-vous avec votre compte lié à une adresse e-mail à Errachidia.',
      registerTitle: 'Créer un compte lié à un e-mail',
      registerSubtitle: 'Chaque inscription sur IFRI doit être liée et confirmée par une adresse e-mail valide.',
      emailRequiredNotice: 'Obligatoire : un e-mail valide et vérifié est requis pour créer un compte.',
      nameLabel: 'Nom complet',
      emailLabel: 'Adresse e-mail',
      phoneLabel: 'Numéro de téléphone',
      passwordLabel: 'Mot de passe',
      roleLabel: 'Profil du compte',
      roleStudent: 'Étudiant / Chercheur de logement',
      roleLandlord: 'Propriétaire',
      loginBtn: 'Connexion par e-mail',
      registerBtn: 'Envoyer le code à l’e-mail',
      switchToRegister: 'Pas encore de compte ? Créer un compte lié à un e-mail',
      switchToLogin: 'Déjà inscrit ? Se connecter',
      demoSectionTitle: 'Accès démo rapide (lié à un e-mail)',
      demoStudentBtn: 'Étudiant (salma.etudiante@ifri.ma)',
      demoLandlordBtn: 'Propriétaire (lahcen.proprio@ifri.ma)',
      validationRequired: 'Veuillez remplir tous les champs obligatoires.',
      validationEmail: 'Veuillez saisir une adresse e-mail valide.',
      validationPassword: 'Le mot de passe doit contenir au moins 6 caractères.',
      loginSuccess: 'Connexion réussie.',
      registerSuccess: 'E-mail confirmé et compte créé avec succès.',
      verifyTitle: 'Confirmer votre adresse e-mail',
      verifySubtitle: 'Saisissez le code de vérification envoyé à votre adresse e-mail :',
      verifyCodeLabel: 'Code de vérification (6 chiffres)',
      verifyBtn: 'Confirmer l’e-mail et activer',
      verifyingBtn: 'Vérification en cours...',
      sendingCodeBtn: 'Envoi du code en cours...',
      resendBtn: 'Renvoyer le code',
      backToEditEmail: 'Modifier l’e-mail',
      codeExpiryHint: 'Ce code est valable 10 minutes. Vérifiez votre boîte de réception ou vos courriers indésirables.',
      codeSentSuccess: 'Le code de vérification à 6 chiffres a bien été envoyé à votre adresse e-mail.',
      codeResentSuccess: 'Un nouveau code valable 10 minutes vient d’être envoyé à votre adresse e-mail.',
      sendErrorGeneric: 'Impossible d’envoyer le code de vérification. Veuillez réessayer.',
      invalidCodeError: 'Code de vérification invalide ou expiré. Veuillez réessayer.',
      accountGateTitle: 'Compte lié à un e-mail requis',
      accountGateDesc: 'Pour publier des annonces ou suivre vos demandes, connectez-vous ou créez un compte avec votre e-mail.',
      accountGateCta: 'Créer un compte par e-mail',
      emailLinkedBadge: 'Compte lié par e-mail',
      forgotPasswordLink: 'Mot de passe oublié ?',
      forgotTitle: 'Récupération du mot de passe',
      forgotSubtitle:
        'Saisissez l’e-mail lié à votre compte étudiant ou propriétaire pour recevoir un code et définir un nouveau mot de passe.',
      forgotSendBtn: 'Envoyer le code de récupération',
      forgotCodeSent:
        'Un code de récupération à 6 chiffres vient d’être envoyé à votre adresse e-mail.',
      newPasswordLabel: 'Nouveau mot de passe',
      confirmPasswordLabel: 'Confirmer le nouveau mot de passe',
      passwordMismatch: 'Les mots de passe ne correspondent pas.',
      resetPasswordBtn: 'Confirmer le code et mettre à jour',
      resettingPasswordBtn: 'Mise à jour en cours...',
      resetSuccess:
        'Mot de passe réinitialisé avec succès ! Vous pouvez maintenant vous connecter.',
      wrongPassword:
        'Mot de passe incorrect. Cliquez sur « Mot de passe oublié ? » pour le réinitialiser.',
      backToLogin: 'Retour à la connexion',
      gateHeadline: 'Connectez-vous ou créez un compte pour accéder à IFRI',
      gateSubtitle:
        'Plateforme dédiée au logement étudiant et familial à Errachidia. Un compte vérifié par e-mail est requis avant d’accéder au site.',
      gateTabLogin: 'Connexion',
      gateTabRegister: 'Créer un compte',
      gatePoint1: 'Annonces réelles situées exclusivement à Errachidia',
      gatePoint2: 'Carte interactive et prise de contact directe avec les propriétaires',
      gatePoint3: 'Compte sécurisé et vérifié par code envoyé à votre e-mail',
      googleSignInBtn: 'Continuer avec Google',
      googleSigningInBtn: 'Connexion Google en cours...',
      orDivider: 'ou par e-mail',
      googlePopupError: 'Connexion Google interrompue. Veuillez autoriser les fenêtres pop-up et réessayer.',
    },
    studentDash: {
      title: 'Tableau de bord Étudiant',
      subtitle: 'Retrouvez vos logements enregistrés et le suivi de vos demandes de visite.',
      savedTab: 'Logements sauvegardés',
      inquiriesTab: 'Mes demandes envoyées',
      savedCount: 'Favoris',
      inquiriesCount: 'Demandes envoyées',
      noSavedTitle: 'Aucun logement enregistré',
      noSavedDesc: 'Parcourez les annonces à Errachidia et cliquez sur enregistrer pour les retrouver ici.',
      exploreBtn: 'Explorer les logements',
      noInquiriesTitle: 'Aucune demande envoyée',
      noInquiriesDesc: 'Ouvrez une fiche logement pour contacter directement un propriétaire.',
      statusPending: 'En attente',
      statusReplied: 'Consultée',
      moveInLabel: 'Entrée souhaitée',
      removeSaved: 'Retirer',
    },
    landlordDash: {
      title: 'Tableau de bord Propriétaire',
      subtitle: 'Publiez vos logements à Errachidia, gérez les médias, la carte et les demandes.',
      addBtn: 'Nouvelle annonce',
      myListingsTab: 'Mes annonces',
      inquiriesTab: 'Demandes reçues',
      totalListings: 'Total annonces',
      activeListings: 'Disponibles',
      totalInquiries: 'Demandes reçues',
      noListingsTitle: 'Aucune annonce publiée',
      noListingsDesc: 'Ajoutez votre premier logement à louer dans la ville d’Errachidia.',
      editBtn: 'Modifier',
      deleteBtn: 'Supprimer',
      confirmDeleteMsg: 'Confirmer la suppression de cette annonce ?',
      confirmYes: 'Supprimer',
      confirmNo: 'Annuler',
      toggleAvailable: 'Statut',
      markReplied: 'Marquer traitée',
      noInquiries: 'Aucune demande reçue pour le moment.',
      formTitleAdd: 'Publier un logement à Errachidia',
      formTitleEdit: 'Modifier l’annonce',
      cancelEdit: 'Annuler',
      fieldTitleAr: 'Titre de l’annonce (Arabe)',
      fieldTitleFr: 'Titre de l’annonce (Français - optionnel)',
      fieldDescAr: 'Description complète (Arabe)',
      fieldDescFr: 'Description en français (optionnel)',
      fieldPrice: 'Loyer mensuel (MAD)',
      fieldRooms: 'Nombre de pièces',
      fieldType: 'Type de logement',
      fieldCity: 'Ville',
      fieldCityLockedNote: 'La plateforme IFRI couvre exclusivement Errachidia.',
      fieldDistrict: 'Quartier / Zone à Errachidia',
      fieldAddressAr: 'Adresse ou repère de localisation',
      fieldAddressFr: 'Précision en français (optionnel)',
      fieldAmenities: 'Équipements disponibles',
      fieldMapTitle: 'Positionner le logement sur la carte d’Errachidia',
      fieldMapHint: 'Cliquez sur la carte pour placer le repère exact ou sélectionnez un quartier.',
      fieldMediaTitle: 'Photos et vidéos du logement',
      uploadPhotosBtn: 'Ajouter des photos',
      uploadVideosBtn: 'Ajouter une vidéo',
      addSamplePhoto: 'Photo exemple',
      addSampleVideo: 'Vidéo exemple',
      removeMedia: 'Retirer',
      fieldContactTitle: 'Coordonnées partagées sur l’annonce',
      fieldContactName: 'Nom du contact',
      fieldContactPhone: 'Téléphone',
      fieldContactWhatsapp: 'WhatsApp',
      fieldContactEmail: 'E-mail',
      fieldContactHours: 'Disponibilité horaire',
      shareToggleLabel: 'Afficher publiquement',
      submitAdd: 'Publier l’annonce',
      submitUpdate: 'Enregistrer les modifications',
      saveSuccess: 'Votre annonce est maintenant publiée pour Errachidia.',
      updateSuccess: 'Annonce mise à jour avec succès.',
      deleteSuccess: 'Annonce supprimée.',
      validationHeader: 'Veuillez corriger les champs requis suivants :',
    },
    map: {
      pinLabel: 'Position du bien',
      clickToPin: 'Cliquez sur la carte ou déplacez le repère',
      selectedCoords: 'Coordonnées sélectionnées',
      zoomIn: 'Zoomer',
      zoomOut: 'Dézoomer',
      resetView: 'Recentrer sur Errachidia',
      errachidiaBadge: 'Carte réelle d’Errachidia (Google Maps)',
      ouedZiz: 'Oued Ziz',
      landmarksLegend: 'Carte Google Maps centrée sur Errachidia',
      loadingMap: 'Chargement de la carte d’Errachidia...',
      unavailableTitle: 'Carte interactive momentanément indisponible',
      unavailableDesc:
        'Vérifiez la clé Google Maps API ou la connexion internet, ou consultez directement Errachidia sur Google Maps.',
      openGoogleMaps: 'Ouvrir Errachidia sur Google Maps',
      dragHint: 'Cliquez sur la carte ou déplacez le repère',
    },
    integration: {
      buttonLabel: 'Points d’intégration technique',
      title: 'Points de connexion aux services externes',
      subtitle:
        'L’application utilise actuellement des données de démonstration persistées localement (localStorage). Voici les points prêts pour la production :',
      closeBtn: 'Fermer',
      dbTitle: '1. Base de données & Vérification e-mail (Gmail SMTP)',
      dbDesc:
        'L’envoi et la vérification des codes à 6 chiffres passent par l’API serveur (/api/auth/*) avec Nodemailer et Gmail SMTP (GMAIL_USER et GMAIL_APP_PASSWORD). Les annonces utilisent src/services/integrationHooks.ts en attendant PostgreSQL ou Supabase.',
      mediaTitle: '2. Service d’upload Photos & Vidéos',
      mediaDesc:
        'L’upload local convertit les fichiers via Data/Object URLs. En production, connectez uploadMediaFiles() à Cloudinary, AWS S3 ou Firebase Storage.',
      mapsTitle: '3. Service de Cartographie (Google Maps Platform)',
      mapsDesc:
        'Le composant ErrachidiaMap utilise désormais Google Maps JavaScript API via @vis.gl/react-google-maps, calibré sur Errachidia (31.9314, -4.4266) avec marqueurs avancés et sélection de position.',
      demoNotice: 'Toutes vos modifications sont sauvegardées dans votre navigateur pour tester chaque parcours.',
    },
    propertyTypes: {
      studio: 'Studio',
      room: 'Chambre individuelle',
      apartment: 'Appartement',
      house: 'Maison entière',
      shared: 'Colocation étudiante',
    },
    amenities: {
      wifi: 'Wi-Fi / Fibre',
      ac: 'Climatisation',
      water_heater: 'Chauffe-eau',
      furnished: 'Meublé',
      kitchen: 'Cuisine équipée',
      washing_machine: 'Machine à laver',
      balcony: 'Balcon / Terrasse',
      parking: 'Parking',
      near_university: 'Proche Facultés',
    },
    footer: {
      tagline: 'IFRI relie étudiants, chercheurs de logement et propriétaires à Errachidia.',
      scope: 'Service dédié à Errachidia et ses quartiers — Maroc',
      rights: '© 2026 IFRI Errachidia. Tous droits réservés.',
      termsLink: 'Conditions d’utilisation & Confidentialité',
    },
    legal: {
      modalTitle: 'Conditions d’utilisation & Politique de confidentialité',
      lastUpdated: 'Dernière mise à jour : Novembre 2026 — Errachidia',
      introNotice:
        'La plateforme IFRI est strictement dédiée à la location de logements à Errachidia entre étudiants, familles et propriétaires, sans frais d’agence.',
      closeBtn: 'Fermer',
      section1Title: '1. Objet et périmètre d’IFRI',
      section1Body:
        'IFRI facilite la mise en relation directe entre chercheurs de logement et propriétaires situés exclusivement à Errachidia et ses quartiers. La plateforme n’intervient pas dans la signature des baux ni dans les paiements de loyer.',
      section2Title: '2. Pré-modération et règles de contenu',
      section2Body:
        'Toute nouvelle annonce ou modification (y compris les photos JPG/PNG/WEBP et vidéos MP4) est soumise à une validation manuelle préalable de l’administrateur avant toute mise en ligne. Tout contenu explicite, offensant, trompeur ou illégal est strictement interdit et entraîne la suppression immédiate des fichiers et le bannissement du compte.',
      section3Title: '3. Données personnelles et confidentialité',
      section3Body:
        'Seules les informations nécessaires au service (nom, e-mail, téléphone et préférences de contact choisies par le propriétaire) sont collectées. Elles ne sont jamais revendues à des tiers. Vous pouvez supprimer vos annonces ou demander la suppression de vos données auprès de l’administrateur.',
      section4Title: '4. Responsabilité des utilisateurs',
      section4Body:
        'Les propriétaires sont responsables de l’exactitude des prix, descriptions et médias publiés. Les étudiants et locataires sont invités à visiter physiquement le logement et à vérifier l’identité du bailleur avant tout versement.',
    },
    director: {
      roleBadge: 'Directeur',
      displayName: 'LAHCEN OUKHOUAOU',
      modalTitle: 'Informations du Directeur',
      bio: 'Étudiant universitaire en philosophie appliquée à la Faculté des Sciences Humaines et Sociales d’Errachidia',
      fullNameLabel: 'Nom complet',
      fullNameValue: 'لحسن وخواوو — LAHCEN OUKHOUAOU',
      birthDateLabel: 'Date de naissance',
      locationLabel: 'Localisation',
      whatsappLabel: 'WhatsApp',
      facebookLabel: 'Facebook',
      instagramLabel: 'Instagram',
      emailLabel: 'E-mail',
      closeBtn: 'Fermer',
      openAriaLabel: 'Afficher les informations du Directeur LAHCEN OUKHOUAOU',
    },
    moderation: {
      legalAgreementLabel:
        'Je confirme que toutes les photos, vidéos et descriptions respectent les règles de la plateforme et ne contiennent aucun contenu explicite, offensant ou illégal.',
      mediaFormatsHint:
        'Formats autorisés : images JPG / PNG / WEBP (max 5 Mo par image) et vidéos MP4 uniquement (max 25 Mo).',
      uploadingMedia: 'Envoi et vérification des fichiers...',
      statusPending: 'En attente de révision admin',
      statusApproved: 'Approuvé et publié',
      statusRejected: 'Refusé',
      rejectionReasonTitle: 'Motif du refus :',
      submittedPendingNotice:
        'Votre annonce a été soumise avec succès. Elle est en attente de validation par l’administrateur avant toute publication.',
      accountBlockedError:
        'Ce compte a été bloqué par l’administrateur et ne peut plus accéder ni publier.',
      reportBtn: 'Signaler l’annonce',
      reportModalTitle: 'Signaler une annonce',
      reportModalSubtitle:
        'Si cette annonce contient des éléments explicites, illégaux ou trompeurs, indiquez le motif pour déclencher une ré-inspection.',
      reportReasonPlaceholder: 'Décrivez la raison du signalement...',
      reportSubmitBtn: 'Envoyer le signalement',
      reportCancelBtn: 'Annuler',
      reportSuccess: 'Signalement enregistré. Merci pour votre vigilance.',
      reportRevertedNotice:
        'Cette annonce a reçu 3 signalements ou plus et a été automatiquement remise en attente de révision.',
      listingUnavailableNotice:
        'Cette annonce n’est pas accessible publiquement car elle est en cours de modération ou non approuvée.',
      adminNavLabel: 'Modération',
      adminTitle: 'Tableau de modération Admin (/admin)',
      adminSubtitle:
        'Inspectez chaque nouvelle annonce (photos, vidéos et descriptions) avant sa mise en ligne publique.',
      adminClaimTitle: 'Configurer le mot de passe Admin',
      adminClaimSubtitle:
        'Définissez un mot de passe administrateur pour sécuriser l’accès au tableau de modération.',
      adminClaimBtn: 'Créer le mot de passe Admin et entrer',
      adminLoginTitle: 'Connexion Administrateur',
      adminLoginSubtitle:
        'Espace protégé réservé à l’administrateur IFRI pour la pré-modération des annonces.',
      adminEmailLabel: 'E-mail Administrateur',
      adminPasswordLabel: 'Mot de passe Admin',
      adminLoginBtn: 'Accéder à la modération',
      adminLogoutBtn: 'Déconnexion Admin',
      adminBackToSite: 'Retour au site',
      adminTabPending: 'En attente',
      adminTabApproved: 'Approuvées',
      adminTabRejected: 'Refusées',
      adminTabBlocked: 'Comptes bloqués',
      adminEmptyQueue: 'Aucune annonce dans cette file pour le moment.',
      adminUploaderLabel: 'Informations du déposant',
      adminGalleryLabel: 'Galerie des photos envoyées',
      adminVideosLabel: 'Vidéos envoyées',
      adminNoPhotos: 'Aucune photo envoyée.',
      adminNoVideos: 'Aucune vidéo envoyée.',
      adminApproveBtn: 'Approuver',
      adminRejectBtn: 'Refuser',
      adminRejectReasonPlaceholder: 'Saisissez le motif du refus (visible uniquement par le propriétaire)...',
      adminRejectConfirmBtn: 'Confirmer le refus',
      adminDeleteBanBtn: 'Supprimer & Bannir',
      adminBlockUserCheckbox: 'Bloquer le compte utilisateur',
      adminDeleteBanConfirmBtn: 'Supprimer définitivement fichiers et annonce',
      adminUnblockBtn: 'Débloquer',
      adminReportsBadge: 'Signalements',
      adminBlockedUsersEmpty: 'Aucun compte bloqué pour le moment.',
      adminGoogleBtn: 'Connexion Admin avec Google',
      adminStarterSeedBtn: 'Créer 3 modèles d’annonces Errachidia (à réviser)',
      adminStarterSeedDone: '3 annonces modèles ajoutées en attente de révision.',
    },
    pwa: {
      installBtn: 'Installer l’app',
      iosInstallBtn: 'Installer sur iOS',
      iosTitle: 'Installer IFRI sur iPhone / iPad',
      iosStep1: '1. Touchez le bouton Partager dans la barre Safari.',
      iosStep2: '2. Faites défiler et touchez « Sur l’écran d’accueil ».',
      close: 'Fermer',
      offlineNotice: 'Hors ligne — données en cache affichées.',
    },
  },
};
