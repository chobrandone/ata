/** Main navigation: ten menu items, each with a dropdown (except Home). Labels come from messages `nav.items.*`. */
export interface NavLeaf { key: string; href: string; icon: string }
export interface NavGroup { key: string; href: string; items: NavLeaf[] }

export const MAIN_NAV: NavGroup[] = [
  { key: "home", href: "/", items: [] },
  {
    key: "marketplace", href: "/marketplace", items: [
      { key: "browseProducts", href: "/marketplace", icon: "Boxes" },
      { key: "categories", href: "/marketplace#categories", icon: "LayoutGrid" },
      { key: "directory", href: "/suppliers", icon: "Building2" },
      { key: "services", href: "/trade-services", icon: "Truck" },
    ],
  },
  {
    key: "forBuyers", href: "/for-buyers", items: [
      { key: "buyerBenefits", href: "/for-buyers", icon: "Sparkles" },
      { key: "findSuppliers", href: "/suppliers", icon: "Search" },
      { key: "submitRfq", href: "/dashboard/buyer?tab=rfqs", icon: "FileText" },
      { key: "chatSuppliers", href: "/messages", icon: "MessagesSquare" },
      { key: "buyerMembership", href: "/membership?audience=buyer", icon: "BadgeCheck" },
    ],
  },
  {
    key: "forSuppliers", href: "/for-suppliers", items: [
      { key: "supplierBenefits", href: "/for-suppliers", icon: "Sparkles" },
      { key: "listProducts", href: "/dashboard/supplier?tab=products", icon: "PackagePlus" },
      { key: "findBuyers", href: "/dashboard/supplier?tab=rfqs", icon: "Search" },
      { key: "chatBuyers", href: "/messages", icon: "MessagesSquare" },
      { key: "exportOpportunities", href: "/resources#tools", icon: "Globe2" },
      { key: "supplierRegistration", href: "/verification", icon: "ShieldCheck" },
    ],
  },
  {
    key: "academy", href: "/academy", items: [
      { key: "aboutAta", href: "/academy#about", icon: "Info" },
      { key: "programme", href: "/academy#curriculum", icon: "BookOpen" },
      { key: "cohorts", href: "/academy#cohorts", icon: "CalendarDays" },
      { key: "certified", href: "/academy#certified", icon: "Award" },
    ],
  },
  {
    key: "financiers", href: "/for-financiers", items: [
      { key: "financierBenefits", href: "/for-financiers", icon: "Landmark" },
      { key: "tradeFinance", href: "/for-financiers#instruments", icon: "Banknote" },
      { key: "funding", href: "/deal-room#funding", icon: "TrendingUp" },
      { key: "registerFinancier", href: "/signup?role=financier", icon: "UserPlus" },
    ],
  },
  {
    key: "logistics", href: "/for-logistics", items: [
      { key: "providerBenefits", href: "/for-logistics", icon: "Sparkles" },
      { key: "freight", href: "/trade-services#freight", icon: "Ship" },
      { key: "inspection", href: "/trade-services#inspection", icon: "ClipboardCheck" },
      { key: "registerProvider", href: "/signup?role=service_provider", icon: "UserPlus" },
    ],
  },
  {
    key: "dealRoom", href: "/deal-room", items: [
      { key: "investment", href: "/deal-room#investment", icon: "Gem" },
      { key: "businessFunding", href: "/deal-room#funding", icon: "Banknote" },
    ],
  },
  {
    key: "resources", href: "/resources", items: [
      { key: "agoa", href: "/resources#agoa", icon: "Flag" },
      { key: "afcfta", href: "/resources#afcfta", icon: "Globe2" },
      { key: "tools", href: "/resources#tools", icon: "Wrench" },
      { key: "news", href: "/resources#news", icon: "Newspaper" },
      { key: "events", href: "/resources#events", icon: "CalendarDays" },
      { key: "webinars", href: "/resources#webinars", icon: "Video" },
    ],
  },
  {
    key: "contact", href: "/contact", items: [
      { key: "contactInfo", href: "/contact", icon: "MapPin" },
      { key: "enquiries", href: "/contact#enquiry", icon: "Mail" },
    ],
  },
];
