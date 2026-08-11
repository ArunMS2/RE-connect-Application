// Max 5 items per checklist by design principle: a BDM on the road will not
// work through more than five things at a counter.
export const CHECKLISTS = {
  'Premium Reseller': [
    'Product Availability',
    'Display Standards',
    'Demo Units Working',
    'Promotions Communicated',
    'Next Order Discussed',
  ],
  'General Trade': [
    'Stock Availability',
    'Competitor Activity',
    'Scheme Awareness',
    'Payment Collection',
    'Next Order Discussed',
  ],
  'Mobile Specialist': [
    'Stock Availability',
    'Display Standards',
    'Competitor Pricing Check',
    'Demo Units Working',
    'Next Order Discussed',
  ],
  'Multi-Yard': [
    'Stock Availability',
    'Scheme Awareness',
    'Payment Collection',
    'Credit / Finance Status',
    'Next Order Discussed',
  ],
};

export const CHALLENGE_TAGS = [
  'High Competition',
  'Pricing Pressure',
  'Low Footfall',
  'Stock Availability',
  'Credit Issues',
  'Other',
];

export const SUPPORT_TAGS = [
  'Better Pricing',
  'Marketing Support',
  'Product Demo',
  'Display Support',
  'Credit Support',
  'Other',
];

// "Any issues in last order?" — Step 1 (Review Previous Orders). Kept as a
// short fixed list rather than free text so it stays fast to fill on the
// road; "Other" plus the notes field covers anything unusual.
export const ORDER_ISSUE_OPTIONS = [
  'Partial Quantity Delivered',
  'Delayed Delivery',
  'Damaged Goods',
  'Wrong Item Sent',
  'Other',
];

// "Follow-up topic" — Step 6 (Additional Notes / Follow-up).
export const FOLLOW_UP_TOPICS = [
  'Scheme Details',
  'Stock Availability',
  'Pricing Discussion',
  'Marketing Support',
  'Delivery Confirmation',
  'Payment Follow-up',
  'Other',
];

export const OUTCOME_TAGS = [
  { key: 'order_placed', label: 'Order Placed' },
  { key: 'collection_received', label: 'Collection Received' },
  { key: 'followup_required', label: 'Follow up Required' },
  { key: 'owner_not_available', label: 'Owner Not Available' },
  { key: 'no_action', label: 'No Action / Other' },
  { key: 'escalation_required', label: 'Escalation Required' },
];

// Products the business actually distributes — lets the BDM pick from a
// list on the road instead of typing, per the brief's "use selection
// controls instead of requiring typing" principle. "Other" covers the rest.
export const PRODUCT_OPTIONS = [
  'iPhone 16',
  'iPhone 16 Pro',
  'iPhone 15',
  'iPhone 14',
  'AirPods',
  'Accessories',
  'Other',
];

// Reference unit prices, used to auto-calculate order value as the BDM
// picks a product and quantity — still fully editable/overridable, since
// real deals vary, but removes the need to type an amount from scratch
// for the common case.
export const PRODUCT_PRICES = {
  'iPhone 16': 72500,
  'iPhone 16 Pro': 119900,
  'iPhone 15': 62500,
  'iPhone 14': 52000,
  AirPods: 12900,
  Accessories: 2500,
  Other: 0,
};

export function checklistFor(outletType) {
  return CHECKLISTS[outletType] || CHECKLISTS['General Trade'];
}
