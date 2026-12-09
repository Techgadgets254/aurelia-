import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { and, asc, desc, eq, gte, ilike, inArray, lte, ne, notInArray, or, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  analyticsEvents,
  clientReviews,
  enquiries,
  properties,
  siteSettings,
  users,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';

dotenv.config();

const app = express();
const PORT = 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.set('trust proxy', 1);
app.use(express.json({ limit: '28mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

const ALLOWED_LEAD_STAGES = new Set([
  'New Lead',
  'Contacted',
  'Qualified',
  'Viewing Booked',
  'Viewed',
  'Negotiation',
  'Reserved',
  'Sold',
]);

const ALLOWED_PROPERTY_STATUSES = new Set([
  'Available',
  'Under Offer',
  'Reserved',
  'Sold',
  'Leased',
]);

const ALLOWED_LISTING_TYPES = new Set(['For Sale', 'For Rent']);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Public site settings (editable business placeholders & central WhatsApp number)
app.get('/api/settings', async (_req, res) => {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'default'))
      .limit(1);
    res.json({ settings: rows[0] ?? null });
  } catch (error) {
    console.error('Failed to fetch settings:', error);
    res.status(500).json({ error: 'Unable to load site configuration.' });
  }
});

// Public property catalog search (unlimited scale, multi-location, multi-category, sale/rent, features)
app.get('/api/properties', async (req, res) => {
  try {
    await ensureSeeded();

    const {
      location,
      propertyCategory,
      propertyType,
      listingType,
      bedrooms,
      bathrooms,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      features,
      availability,
      featured,
      newDevelopment,
      refs,
      q,
      sort = 'featured',
    } = req.query as Record<string, string | undefined>;

    const conditions = [eq(properties.isPublished, true)];

    const parsedRefs = refs
      ? refs
          .split(',')
          .map((r) => r.trim().toUpperCase())
          .filter(Boolean)
          .slice(0, 100)
      : [];

    if (parsedRefs.length > 0) {
      conditions.push(inArray(properties.refCode, parsedRefs));
    } else if (
      availability === 'Available' ||
      availability === 'Under Offer' ||
      availability === 'Reserved' ||
      availability === 'Sold' ||
      availability === 'Leased'
    ) {
      conditions.push(eq(properties.status, availability));
    } else if (availability !== 'all_including_closed') {
      conditions.push(notInArray(properties.status, ['Sold', 'Leased']));
    }

    if (location && location !== 'all' && location.trim()) {
      conditions.push(ilike(properties.location, `%${location.trim()}%`));
    }

    if (propertyCategory && propertyCategory !== 'all') {
      conditions.push(eq(properties.propertyCategory, propertyCategory));
    }

    if (propertyType && propertyType !== 'all') {
      conditions.push(eq(properties.propertyType, propertyType));
    }

    if (listingType && listingType !== 'all' && ALLOWED_LISTING_TYPES.has(listingType)) {
      conditions.push(eq(properties.listingType, listingType));
    }

    if (bedrooms && bedrooms !== 'all') {
      const beds = Number.parseInt(bedrooms, 10);
      if (bedrooms === '4+') {
        conditions.push(gte(properties.bedrooms, 4));
      } else if (!Number.isNaN(beds)) {
        conditions.push(eq(properties.bedrooms, beds));
      }
    }

    if (bathrooms && bathrooms !== 'all') {
      const cleanBath = bathrooms.replace('+', '');
      const baths = Number.parseInt(cleanBath, 10);
      if (!Number.isNaN(baths)) {
        conditions.push(gte(properties.bathrooms, baths));
      }
    }

    if (minPrice) {
      const minP = Number.parseInt(minPrice, 10);
      if (!Number.isNaN(minP)) conditions.push(gte(properties.priceKes, minP));
    }

    if (maxPrice) {
      const maxP = Number.parseInt(maxPrice, 10);
      if (!Number.isNaN(maxP)) conditions.push(lte(properties.priceKes, maxP));
    }

    if (minArea) {
      const minA = Number.parseInt(minArea, 10);
      if (!Number.isNaN(minA)) conditions.push(gte(properties.floorAreaSqm, minA));
    }

    if (maxArea) {
      const maxA = Number.parseInt(maxArea, 10);
      if (!Number.isNaN(maxA)) conditions.push(lte(properties.floorAreaSqm, maxA));
    }

    if (features && features.trim()) {
      const featureList = features
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean);
      for (const feat of featureList) {
        conditions.push(
          sql`${properties.amenities} @> ${JSON.stringify([feat])}::jsonb`
        );
      }
    }

    if (featured === 'true') {
      conditions.push(eq(properties.isFeatured, true));
    }

    if (newDevelopment === 'true') {
      conditions.push(
        or(
          eq(properties.isNewDevelopment, true),
          eq(properties.propertyCategory, 'New Developments')
        )!
      );
    }

    if (q && q.trim()) {
      const term = `%${q.trim()}%`;
      conditions.push(
        or(
          ilike(properties.refCode, term),
          ilike(properties.title, term),
          ilike(properties.location, term),
          ilike(properties.propertyCategory, term),
          ilike(properties.propertyType, term),
          ilike(properties.description, term)
        )!
      );
    }

    let orderByClause = [desc(properties.isFeatured), desc(properties.createdAt), asc(properties.refCode)];
    if (sort === 'price_asc') {
      orderByClause = [asc(properties.priceKes), asc(properties.refCode)];
    } else if (sort === 'price_desc') {
      orderByClause = [desc(properties.priceKes), asc(properties.refCode)];
    } else if (sort === 'area_desc') {
      orderByClause = [desc(properties.floorAreaSqm), asc(properties.refCode)];
    } else if (sort === 'newest') {
      orderByClause = [desc(properties.createdAt), desc(properties.id)];
    }

    const items = await db
      .select()
      .from(properties)
      .where(and(...conditions))
      .orderBy(...orderByClause);

    const summaryRows = await db
      .select({
        total: sql<number>`count(*)::int`,
        available: sql<number>`count(*) filter (where ${properties.status} = 'Available')::int`,
        forSale: sql<number>`count(*) filter (where ${properties.listingType} = 'For Sale' and ${properties.status} not in ('Sold', 'Leased'))::int`,
        forRent: sql<number>`count(*) filter (where ${properties.listingType} = 'For Rent' and ${properties.status} not in ('Sold', 'Leased'))::int`,
      })
      .from(properties)
      .where(eq(properties.isPublished, true));

    // Distinct active locations & categories for dynamic facet filters
    const facetRows = await db
      .selectDistinct({
        location: properties.location,
        propertyCategory: properties.propertyCategory,
      })
      .from(properties)
      .where(eq(properties.isPublished, true));

    const locations = Array.from(
      new Set(facetRows.map((r) => r.location).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    const categories = Array.from(
      new Set(facetRows.map((r) => r.propertyCategory).filter(Boolean))
    );

    res.json({
      properties: items,
      summary: summaryRows[0] ?? { total: 0, available: 0, forSale: 0, forRent: 0 },
      facets: { locations, categories },
    });
  } catch (error) {
    console.error('Failed to query properties:', error);
    res.status(500).json({ error: 'Unable to load properties.' });
  }
});

// Single public property profile (retains public URL even if Sold/Leased, displaying SOLD/LEASED notice)
app.get('/api/properties/:slugOrRef', async (req, res) => {
  try {
    await ensureSeeded();
    const raw = (req.params.slugOrRef || '').trim();
    const slugLower = raw.toLowerCase();
    const refUpper = raw.toUpperCase();

    const rows = await db
      .select()
      .from(properties)
      .where(
        and(
          eq(properties.isPublished, true),
          or(eq(properties.slug, slugLower), eq(properties.refCode, refUpper))
        )
      )
      .limit(1);

    const property = rows[0];
    if (!property) {
      res.status(404).json({ error: 'Property listing not found.' });
      return;
    }

    let similar = await db
      .select()
      .from(properties)
      .where(
        and(
          eq(properties.isPublished, true),
          eq(properties.status, 'Available'),
          ne(properties.id, property.id),
          eq(properties.propertyCategory, property.propertyCategory)
        )
      )
      .orderBy(desc(properties.isFeatured), asc(properties.priceKes))
      .limit(3);

    if (similar.length < 3) {
      const existingIds = new Set([property.id, ...similar.map((s) => s.id)]);
      const fallback = await db
        .select()
        .from(properties)
        .where(
          and(
            eq(properties.isPublished, true),
            eq(properties.status, 'Available'),
            eq(properties.listingType, property.listingType)
          )
        )
        .orderBy(desc(properties.isFeatured), desc(properties.createdAt))
        .limit(6);

      for (const candidate of fallback) {
        if (!existingIds.has(candidate.id) && similar.length < 3) {
          similar.push(candidate);
          existingIds.add(candidate.id);
        }
      }
    }

    res.json({ property, similar });
  } catch (error) {
    console.error('Failed to fetch property detail:', error);
    res.status(500).json({ error: 'Unable to load property profile.' });
  }
});

// Public Google Client Reviews (curated via Admin portal)
app.get('/api/reviews', async (_req, res) => {
  try {
    await ensureSeeded();
    const published = await db
      .select()
      .from(clientReviews)
      .where(eq(clientReviews.isPublished, true))
      .orderBy(asc(clientReviews.sortOrder), desc(clientReviews.createdAt));

    const featured = published.filter((r) => r.isFeatured);
    const reviewsToReturn = featured.length > 0 ? featured : published;
    const totalCount = published.length;
    const avg =
      totalCount > 0
        ? Number(
            (
              published.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / totalCount
            ).toFixed(1)
          )
        : 5.0;

    res.json({
      reviews: reviewsToReturn,
      summary: {
        averageRating: avg,
        totalCount,
      },
    });
  } catch (error) {
    console.error('Failed to fetch client reviews:', error);
    res.status(500).json({ error: 'Unable to load client reviews.' });
  }
});

// Public analytics tracking (separates whatsapp_click from confirmed enquiries)
app.post('/api/analytics', async (req, res) => {
  try {
    const { eventType, propertyRef, utmSource, utmMedium, utmCampaign } = req.body ?? {};
    const validTypes = new Set([
      'property_view',
      'enquiry_submit',
      'viewing_request',
      'whatsapp_click',
    ]);
    if (typeof eventType !== 'string' || !validTypes.has(eventType)) {
      res.status(400).json({ error: 'Invalid analytics event type.' });
      return;
    }

    const safeRef = typeof propertyRef === 'string' ? propertyRef.slice(0, 40) : '';

    await db.insert(analyticsEvents).values({
      eventType,
      propertyRef: safeRef,
      utmSource: typeof utmSource === 'string' ? utmSource.slice(0, 120) : '',
      utmMedium: typeof utmMedium === 'string' ? utmMedium.slice(0, 120) : '',
      utmCampaign: typeof utmCampaign === 'string' ? utmCampaign.slice(0, 120) : '',
    });

    if (eventType === 'property_view' && safeRef) {
      await db
        .update(properties)
        .set({ viewCount: sql`${properties.viewCount} + 1` })
        .where(eq(properties.refCode, safeRef.toUpperCase()));
    }

    res.json({ recorded: true });
  } catch (error) {
    console.error('Analytics log error:', error);
    res.status(500).json({ error: 'Failed to record event.' });
  }
});

// Public customer enquiry / viewing appointment submission
app.post('/api/enquiries', async (req, res) => {
  try {
    await ensureSeeded();
    const {
      customerName,
      phone,
      email,
      propertyRef,
      budgetRange,
      preferredViewingDate,
      message,
      leadSource,
      utmSource,
      utmMedium,
      utmCampaign,
    } = req.body ?? {};

    if (typeof customerName !== 'string' || customerName.trim().length < 2) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (typeof phone !== 'string' || phone.trim().length < 7) {
      res.status(400).json({ error: 'Please provide a valid telephone or WhatsApp number.' });
      return;
    }

    const safeRef = typeof propertyRef === 'string' ? propertyRef.trim().slice(0, 40) : '';
    const safeSource =
      typeof leadSource === 'string' && leadSource.trim()
        ? leadSource.trim().slice(0, 60)
        : 'Website Enquiry';

    const inserted = await db
      .insert(enquiries)
      .values({
        customerName: customerName.trim().slice(0, 120),
        phone: phone.trim().slice(0, 40),
        email: typeof email === 'string' ? email.trim().slice(0, 140) : '',
        propertyRef: safeRef,
        budgetRange: typeof budgetRange === 'string' ? budgetRange.trim().slice(0, 80) : '',
        preferredViewingDate:
          typeof preferredViewingDate === 'string'
            ? preferredViewingDate.trim().slice(0, 40)
            : '',
        message: typeof message === 'string' ? message.trim().slice(0, 2000) : '',
        leadSource: safeSource,
        utmSource: typeof utmSource === 'string' ? utmSource.slice(0, 120) : '',
        utmMedium: typeof utmMedium === 'string' ? utmMedium.slice(0, 120) : '',
        utmCampaign: typeof utmCampaign === 'string' ? utmCampaign.slice(0, 120) : '',
        stage: preferredViewingDate ? 'Viewing Booked' : 'New Lead',
      })
      .returning();

    await db.insert(analyticsEvents).values({
      eventType: preferredViewingDate ? 'viewing_request' : 'enquiry_submit',
      propertyRef: safeRef,
      utmSource: typeof utmSource === 'string' ? utmSource.slice(0, 120) : '',
      utmMedium: typeof utmMedium === 'string' ? utmMedium.slice(0, 120) : '',
      utmCampaign: typeof utmCampaign === 'string' ? utmCampaign.slice(0, 120) : '',
    });

    res.status(201).json({ enquiry: inserted[0] });
  } catch (error) {
    console.error('Enquiry creation error:', error);
    res.status(500).json({ error: 'Failed to submit enquiry. Please try again.' });
  }
});

// ==================== PROTECTED ADMIN ROUTES ====================

app.get('/api/admin/me', requireAuth, requireAdmin, (req: AuthRequest, res) => {
  res.json({
    uid: req.user?.uid,
    email: req.user?.email,
    name: req.user?.name ?? '',
    role: req.userRole ?? 'admin',
  });
});

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();

    const propCounts = await db
      .select({
        totalProperties: sql<number>`count(*)::int`,
        availableProperties: sql<number>`count(*) filter (where ${properties.status} = 'Available')::int`,
        reservedProperties: sql<number>`count(*) filter (where ${properties.status} in ('Reserved', 'Under Offer'))::int`,
        soldProperties: sql<number>`count(*) filter (where ${properties.status} in ('Sold', 'Leased'))::int`,
      })
      .from(properties);

    const leadCounts = await db
      .select({
        totalEnquiries: sql<number>`count(*)::int`,
        newEnquiries: sql<number>`count(*) filter (where ${enquiries.stage} = 'New Lead')::int`,
        viewingAppointments: sql<number>`count(*) filter (where ${enquiries.stage} in ('Viewing Booked', 'Viewed') or ${enquiries.preferredViewingDate} <> '')::int`,
        qualifiedLeads: sql<number>`count(*) filter (where ${enquiries.stage} in ('Qualified', 'Viewing Booked', 'Viewed', 'Negotiation', 'Reserved'))::int`,
        completedSales: sql<number>`count(*) filter (where ${enquiries.stage} = 'Sold')::int`,
      })
      .from(enquiries);

    const eventCounts = await db
      .select({
        whatsappClicks: sql<number>`count(*) filter (where ${analyticsEvents.eventType} = 'whatsapp_click')::int`,
        propertyViews: sql<number>`count(*) filter (where ${analyticsEvents.eventType} = 'property_view')::int`,
        enquirySubmits: sql<number>`count(*) filter (where ${analyticsEvents.eventType} in ('enquiry_submit', 'viewing_request'))::int`,
      })
      .from(analyticsEvents);

    res.json({
      stats: {
        ...(propCounts[0] ?? {
          totalProperties: 0,
          availableProperties: 0,
          reservedProperties: 0,
          soldProperties: 0,
        }),
        ...(leadCounts[0] ?? {
          totalEnquiries: 0,
          newEnquiries: 0,
          viewingAppointments: 0,
          qualifiedLeads: 0,
          completedSales: 0,
        }),
        ...(eventCounts[0] ?? {
          whatsappClicks: 0,
          propertyViews: 0,
          enquirySubmits: 0,
        }),
      },
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load dashboard overview.' });
  }
});

app.get('/api/admin/properties', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();
    const items = await db
      .select()
      .from(properties)
      .orderBy(desc(properties.createdAt), asc(properties.refCode));
    res.json({ properties: items });
  } catch (error) {
    console.error('Admin properties fetch failed:', error);
    res.status(500).json({ error: 'Unable to load property portfolio.' });
  }
});

app.post('/api/admin/properties', requireAuth, requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const refCode = String(body.refCode || '').trim().toUpperCase();
    if (!refCode) {
      res.status(400).json({ error: 'Unique reference number is required.' });
      return;
    }

    const slug = refCode.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const status = ALLOWED_PROPERTY_STATUSES.has(body.status) ? body.status : 'Available';
    const listingType = ALLOWED_LISTING_TYPES.has(body.listingType)
      ? body.listingType
      : 'For Sale';

    const inserted = await db
      .insert(properties)
      .values({
        refCode,
        slug,
        title: String(body.title || `${refCode} · Real Estate Listing`).trim(),
        propertyCategory: String(body.propertyCategory || 'Apartments').trim(),
        propertyType: String(body.propertyType || 'Apartment').trim(),
        listingType,
        location: String(body.location || 'Westlands, Nairobi').trim(),
        bedrooms: Math.max(0, Number.parseInt(String(body.bedrooms ?? 0), 10) || 0),
        bathrooms: Math.max(0, Number.parseInt(String(body.bathrooms ?? 0), 10) || 0),
        floorAreaSqm: Math.max(0, Number.parseInt(String(body.floorAreaSqm ?? 100), 10) || 0),
        areaDisplay: String(body.areaDisplay || '').trim(),
        floorNumber: Math.max(0, Number.parseInt(String(body.floorNumber ?? 0), 10) || 0),
        wing: String(body.wing || '').trim(),
        priceKes: Math.max(0, Number.parseInt(String(body.priceKes ?? 0), 10) || 0),
        pricePeriod: String(
          body.pricePeriod ?? (listingType === 'For Rent' ? 'per month' : '')
        ).trim(),
        description: String(body.description || '').trim(),
        mainImage: String(
          body.mainImage || '/src/assets/images/interior_penthouse_living_1796828453495.jpg'
        ).trim(),
        galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : [],
        videoUrls: Array.isArray(body.videoUrls) ? body.videoUrls : [],
        floorPlanUrl: String(body.floorPlanUrl || '').trim(),
        amenities: Array.isArray(body.amenities) ? body.amenities : [],
        status,
        isFeatured: Boolean(body.isFeatured),
        isNewDevelopment:
          typeof body.isNewDevelopment === 'boolean'
            ? body.isNewDevelopment
            : String(body.propertyCategory || '').trim() === 'New Developments',
        isPublished: body.isPublished !== false,
      })
      .returning();

    res.status(201).json({ property: inserted[0] });
  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({ error: 'Failed to create property listing.' });
  }
});

app.patch('/api/admin/properties/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ error: 'Invalid property ID.' });
      return;
    }

    const body = req.body ?? {};
    const updateData: Record<string, unknown> = { updatedAt: new Date() };

    if (typeof body.title === 'string') updateData.title = body.title.trim();
    if (typeof body.propertyCategory === 'string') updateData.propertyCategory = body.propertyCategory.trim();
    if (typeof body.propertyType === 'string') updateData.propertyType = body.propertyType.trim();
    if (typeof body.listingType === 'string' && ALLOWED_LISTING_TYPES.has(body.listingType)) {
      updateData.listingType = body.listingType;
    }
    if (typeof body.location === 'string') updateData.location = body.location.trim();
    if (body.bedrooms !== undefined) updateData.bedrooms = Math.max(0, Number.parseInt(String(body.bedrooms), 10) || 0);
    if (body.bathrooms !== undefined) updateData.bathrooms = Math.max(0, Number.parseInt(String(body.bathrooms), 10) || 0);
    if (body.floorAreaSqm !== undefined) updateData.floorAreaSqm = Math.max(0, Number.parseInt(String(body.floorAreaSqm), 10) || 0);
    if (typeof body.areaDisplay === 'string') updateData.areaDisplay = body.areaDisplay.trim();
    if (body.floorNumber !== undefined) updateData.floorNumber = Math.max(0, Number.parseInt(String(body.floorNumber), 10) || 0);
    if (typeof body.wing === 'string') updateData.wing = body.wing.trim();
    if (body.priceKes !== undefined) updateData.priceKes = Math.max(0, Number.parseInt(String(body.priceKes), 10) || 0);
    if (typeof body.pricePeriod === 'string') updateData.pricePeriod = body.pricePeriod.trim();
    if (typeof body.description === 'string') updateData.description = body.description.trim();
    if (typeof body.mainImage === 'string') updateData.mainImage = body.mainImage.trim();
    if (Array.isArray(body.galleryImages)) updateData.galleryImages = body.galleryImages;
    if (Array.isArray(body.videoUrls)) updateData.videoUrls = body.videoUrls;
    if (typeof body.floorPlanUrl === 'string') updateData.floorPlanUrl = body.floorPlanUrl.trim();
    if (Array.isArray(body.amenities)) updateData.amenities = body.amenities;
    if (typeof body.status === 'string' && ALLOWED_PROPERTY_STATUSES.has(body.status)) {
      updateData.status = body.status;
    }
    if (typeof body.isFeatured === 'boolean') updateData.isFeatured = body.isFeatured;
    if (typeof body.isNewDevelopment === 'boolean') updateData.isNewDevelopment = body.isNewDevelopment;
    if (typeof body.isPublished === 'boolean') updateData.isPublished = body.isPublished;

    const updated = await db
      .update(properties)
      .set(updateData)
      .where(eq(properties.id, id))
      .returning();

    if (!updated[0]) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }

    res.json({ property: updated[0] });
  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({ error: 'Failed to update property.' });
  }
});

app.delete('/api/admin/properties/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ error: 'Invalid property ID.' });
      return;
    }

    const deleted = await db
      .delete(properties)
      .where(eq(properties.id, id))
      .returning();

    if (!deleted[0]) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }

    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({ error: 'Failed to delete property.' });
  }
});

app.post('/api/admin/upload', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { dataUrl, filename } = req.body ?? {};
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
      res.status(400).json({ error: 'Valid file payload required.' });
      return;
    }

    const match =
      /^data:(image\/(?:jpeg|png|webp|svg\+xml)|application\/pdf|video\/(?:mp4|webm|quicktime));base64,([A-Za-z0-9+/=]+)$/.exec(
        dataUrl
      );
    if (!match) {
      res.status(400).json({
        error: 'Unsupported file format. Use JPG, PNG, WebP, SVG, PDF, MP4, or WebM.',
      });
      return;
    }

    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    const maxBytes = mime.startsWith('video/') ? 20 * 1024 * 1024 : 5 * 1024 * 1024;
    if (buffer.length > maxBytes) {
      res.status(400).json({
        error: mime.startsWith('video/')
          ? 'Video file exceeds 20MB upload limit. For larger films, paste a YouTube or Vimeo link.'
          : 'File exceeds 5MB limit.',
      });
      return;
    }

    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/svg+xml': '.svg',
      'application/pdf': '.pdf',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'video/quicktime': '.mov',
    };
    const ext = extMap[mime] || '.bin';
    const baseName = String(filename || 'asset')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 32);
    const outName = `${baseName || 'asset'}-${crypto.randomUUID()}${ext}`;
    const resolved = path.resolve(UPLOADS_DIR, outName);

    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(resolved, buffer);
    res.status(201).json({ url: `/uploads/${outName}` });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload asset.' });
  }
});

app.get('/api/admin/enquiries', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(enquiries)
      .orderBy(desc(enquiries.createdAt));
    res.json({ enquiries: rows });
  } catch (error) {
    console.error('Admin enquiries fetch failed:', error);
    res.status(500).json({ error: 'Unable to load customer enquiries.' });
  }
});

app.patch('/api/admin/enquiries/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ error: 'Invalid enquiry ID.' });
      return;
    }

    const body = req.body ?? {};
    const updateData: Record<string, unknown> = { updatedAt: new Date() };

    if (typeof body.stage === 'string' && ALLOWED_LEAD_STAGES.has(body.stage)) {
      updateData.stage = body.stage;
    }
    if (typeof body.assignedAgent === 'string') {
      updateData.assignedAgent = body.assignedAgent.trim().slice(0, 100);
    }
    if (typeof body.internalNotes === 'string') {
      updateData.internalNotes = body.internalNotes.trim().slice(0, 4000);
    }

    const updated = await db
      .update(enquiries)
      .set(updateData)
      .where(eq(enquiries.id, id))
      .returning();

    if (!updated[0]) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }

    res.json({ enquiry: updated[0] });
  } catch (error) {
    console.error('Update enquiry error:', error);
    res.status(500).json({ error: 'Failed to update lead.' });
  }
});

// Authenticated User Profile Wishlist (syncs saved property references to Cloud SQL profile)
app.get('/api/wishlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = (req.user!.email ?? '').toLowerCase().trim();
    const displayName = typeof req.user!.name === 'string' ? req.user!.name : '';

    const existing = await db
      .select({ savedRefs: users.savedRefs })
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (!existing[0]) {
      await db
        .insert(users)
        .values({ uid, email, displayName, role: 'viewer', savedRefs: [] })
        .onConflictDoNothing();
      res.json({ savedRefs: [] });
      return;
    }

    res.json({ savedRefs: existing[0].savedRefs || [] });
  } catch (error) {
    console.error('Wishlist fetch error:', error);
    res.status(500).json({ error: 'Unable to load saved wishlist.' });
  }
});

app.put('/api/wishlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = (req.user!.email ?? '').toLowerCase().trim();
    const displayName = typeof req.user!.name === 'string' ? req.user!.name : '';
    const rawRefs: unknown[] = Array.isArray(req.body?.savedRefs) ? req.body.savedRefs : [];
    const cleanRefs: string[] = Array.from(
      new Set<string>(
        rawRefs
          .filter((r: unknown): r is string => typeof r === 'string')
          .map((r: string) => r.trim().toUpperCase())
          .filter(Boolean)
      )
    ).slice(0, 100);

    await db
      .insert(users)
      .values({ uid, email, displayName, role: 'viewer', savedRefs: cleanRefs })
      .onConflictDoUpdate({
        target: users.uid,
        set: { savedRefs: cleanRefs },
      });

    res.json({ savedRefs: cleanRefs });
  } catch (error) {
    console.error('Wishlist save error:', error);
    res.status(500).json({ error: 'Unable to save wishlist.' });
  }
});

app.patch('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    await ensureSeeded();
    const body = req.body ?? {};
    const updateData: Record<string, unknown> = { updatedAt: new Date() };

    const fields = [
      'businessName',
      'logoUrl',
      'tagline',
      'companyDescription',
      'whatsappNumber',
      'telephone',
      'email',
      'officeAddress',
      'domainName',
      'ga4Id',
      'metaPixelId',
    ] as const;

    for (const f of fields) {
      if (typeof body[f] === 'string') {
        updateData[f] = body[f].trim();
      }
    }

    const updated = await db
      .update(siteSettings)
      .set(updateData)
      .where(eq(siteSettings.key, 'default'))
      .returning();

    res.json({ settings: updated[0] });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update configuration.' });
  }
});

// Admin Google Client Reviews Management
app.get('/api/admin/reviews', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(clientReviews)
      .orderBy(asc(clientReviews.sortOrder), desc(clientReviews.createdAt));
    res.json({ reviews: rows });
  } catch (error) {
    console.error('Admin reviews fetch failed:', error);
    res.status(500).json({ error: 'Unable to load client reviews.' });
  }
});

app.post('/api/admin/reviews', requireAuth, requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const reviewerName = String(body.reviewerName || '').trim();
    const reviewText = String(body.reviewText || '').trim();
    if (!reviewerName || !reviewText) {
      res.status(400).json({ error: 'Reviewer name and review quote are required.' });
      return;
    }

    const ratingNum = Math.min(5, Math.max(1, Number.parseInt(String(body.rating ?? 5), 10) || 5));

    const inserted = await db
      .insert(clientReviews)
      .values({
        reviewerName: reviewerName.slice(0, 120),
        reviewerRole: String(body.reviewerRole || 'Verified Google Review').trim().slice(0, 120),
        rating: ratingNum,
        reviewText: reviewText.slice(0, 1500),
        reviewDateLabel: String(body.reviewDateLabel || 'Recent').trim().slice(0, 60),
        propertyContext: String(body.propertyContext || '').trim().slice(0, 120),
        source: String(body.source || 'Google').trim().slice(0, 40),
        isFeatured: body.isFeatured !== false,
        isPublished: body.isPublished !== false,
        sortOrder: Number.parseInt(String(body.sortOrder ?? 0), 10) || 0,
      })
      .returning();

    res.status(201).json({ review: inserted[0] });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Failed to save client review.' });
  }
});

app.patch('/api/admin/reviews/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ error: 'Invalid review ID.' });
      return;
    }

    const body = req.body ?? {};
    const updateData: Record<string, unknown> = {};

    if (typeof body.reviewerName === 'string') {
      updateData.reviewerName = body.reviewerName.trim().slice(0, 120);
    }
    if (typeof body.reviewerRole === 'string') {
      updateData.reviewerRole = body.reviewerRole.trim().slice(0, 120);
    }
    if (body.rating !== undefined) {
      updateData.rating = Math.min(
        5,
        Math.max(1, Number.parseInt(String(body.rating), 10) || 5)
      );
    }
    if (typeof body.reviewText === 'string') {
      updateData.reviewText = body.reviewText.trim().slice(0, 1500);
    }
    if (typeof body.reviewDateLabel === 'string') {
      updateData.reviewDateLabel = body.reviewDateLabel.trim().slice(0, 60);
    }
    if (typeof body.propertyContext === 'string') {
      updateData.propertyContext = body.propertyContext.trim().slice(0, 120);
    }
    if (typeof body.source === 'string') {
      updateData.source = body.source.trim().slice(0, 40);
    }
    if (typeof body.isFeatured === 'boolean') updateData.isFeatured = body.isFeatured;
    if (typeof body.isPublished === 'boolean') updateData.isPublished = body.isPublished;
    if (body.sortOrder !== undefined) {
      updateData.sortOrder = Number.parseInt(String(body.sortOrder), 10) || 0;
    }

    const updated = await db
      .update(clientReviews)
      .set(updateData)
      .where(eq(clientReviews.id, id))
      .returning();

    if (!updated[0]) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    res.json({ review: updated[0] });
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({ error: 'Failed to update client review.' });
  }
});

app.delete('/api/admin/reviews/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ error: 'Invalid review ID.' });
      return;
    }

    const deleted = await db
      .delete(clientReviews)
      .where(eq(clientReviews.id, id))
      .returning();

    if (!deleted[0]) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Failed to delete client review.' });
  }
});

// ==================== SEO: SITEMAP.XML & ROBOTS.TXT ====================

app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    await ensureSeeded();
    const baseUrl = (process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`).replace(
      /\/$/,
      ''
    );
    const items = await db
      .select({ slug: properties.slug, updatedAt: properties.updatedAt })
      .from(properties)
      .where(eq(properties.isPublished, true))
      .orderBy(asc(properties.refCode));

    const staticRoutes = ['', '/properties', '/services', '/about', '/location', '/contact'];
    const urls = [
      ...staticRoutes.map(
        (route) =>
          `  <url>\n    <loc>${baseUrl}${route || '/'}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${route === '' ? '1.0' : '0.8'}</priority>\n  </url>`
      ),
      ...items.map(
        (p) =>
          `  <url>\n    <loc>${baseUrl}/properties/${p.slug}</loc>\n    <lastmod>${new Date(p.updatedAt).toISOString().split('T')[0]}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.7</priority>\n  </url>`
      ),
    ];

    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  } catch (error) {
    console.error('Sitemap generation error:', error);
    res.status(500).send('Error generating sitemap');
  }
});

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
