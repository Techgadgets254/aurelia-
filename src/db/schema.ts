import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default(''),
  role: text('role').notNull().default('viewer'), // 'admin' | 'agent' | 'viewer'
  savedRefs: jsonb('saved_refs').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const properties = pgTable('properties', {
  id: serial('id').primaryKey(),
  refCode: text('ref_code').notNull().unique(), // e.g. ARE-101, COM-204, LND-305
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  propertyCategory: text('property_category').notNull().default('Apartments'),
  propertyType: text('property_type').notNull().default('Apartment'),
  listingType: text('listing_type').notNull().default('For Sale'), // 'For Sale' | 'For Rent'
  location: text('location').notNull().default('Westlands, Nairobi'),
  bedrooms: integer('bedrooms').notNull().default(0),
  bathrooms: integer('bathrooms').notNull().default(0),
  floorAreaSqm: integer('floor_area_sqm').notNull().default(0),
  areaDisplay: text('area_display').notNull().default(''),
  floorNumber: integer('floor_number').notNull().default(0),
  wing: text('wing').notNull().default(''),
  priceKes: integer('price_kes').notNull().default(0),
  pricePeriod: text('price_period').notNull().default(''),
  description: text('description').notNull(),
  mainImage: text('main_image').notNull(),
  galleryImages: jsonb('gallery_images').$type<string[]>().notNull().default([]),
  videoUrls: jsonb('video_urls').$type<string[]>().notNull().default([]),
  floorPlanUrl: text('floor_plan_url').default(''),
  amenities: jsonb('amenities').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('Available'), // 'Available' | 'Under Offer' | 'Reserved' | 'Sold' | 'Leased'
  isFeatured: boolean('is_featured').notNull().default(false),
  isNewDevelopment: boolean('is_new_development').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(true),
  viewCount: integer('view_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const clientReviews = pgTable('client_reviews', {
  id: serial('id').primaryKey(),
  reviewerName: text('reviewer_name').notNull(),
  reviewerRole: text('reviewer_role').notNull().default('Verified Google Review'),
  rating: integer('rating').notNull().default(5),
  reviewText: text('review_text').notNull(),
  reviewDateLabel: text('review_date_label').notNull().default('Recent'),
  propertyContext: text('property_context').notNull().default(''),
  source: text('source').notNull().default('Google'),
  isFeatured: boolean('is_featured').notNull().default(true),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const enquiries = pgTable('enquiries', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').default(''),
  propertyRef: text('property_ref').default(''),
  budgetRange: text('budget_range').default(''),
  preferredViewingDate: text('preferred_viewing_date').default(''),
  message: text('message').default(''),
  leadSource: text('lead_source').notNull().default('Website Enquiry'),
  utmSource: text('utm_source').default(''),
  utmMedium: text('utm_medium').default(''),
  utmCampaign: text('utm_campaign').default(''),
  stage: text('stage').notNull().default('New Lead'),
  assignedAgent: text('assigned_agent').default(''),
  internalNotes: text('internal_notes').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const analyticsEvents = pgTable('analytics_events', {
  id: serial('id').primaryKey(),
  eventType: text('event_type').notNull(), // 'property_view' | 'enquiry_submit' | 'viewing_request' | 'whatsapp_click'
  propertyRef: text('property_ref').default(''),
  utmSource: text('utm_source').default(''),
  utmMedium: text('utm_medium').default(''),
  utmCampaign: text('utm_campaign').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  businessName: text('business_name').notNull(),
  logoUrl: text('logo_url').notNull().default(''),
  tagline: text('tagline').notNull(),
  companyDescription: text('company_description').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  telephone: text('telephone').notNull(),
  email: text('email').notNull(),
  officeAddress: text('office_address').notNull(),
  domainName: text('domain_name').notNull(),
  ga4Id: text('ga4_id').default(''),
  metaPixelId: text('meta_pixel_id').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type PropertyRecord = typeof properties.$inferSelect;
export type NewPropertyRecord = typeof properties.$inferInsert;
export type ClientReviewRecord = typeof clientReviews.$inferSelect;
export type NewClientReviewRecord = typeof clientReviews.$inferInsert;
export type EnquiryRecord = typeof enquiries.$inferSelect;
export type SiteSettingsRecord = typeof siteSettings.$inferSelect;
