import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { useSite } from '../context/SiteContext.tsx';
import { usePageTitle } from '../lib/animations.ts';
import type { ClientReviewRecord, EnquiryRecord, PropertyRecord } from '../db/schema.ts';
import {
  AVAILABILITY_STATUSES,
  LISTING_TYPES,
  PORTFOLIO_IMAGES,
  PROPERTY_CATEGORIES,
} from '../config/siteConfig.ts';

interface OverviewStats {
  totalProperties: number;
  availableProperties: number;
  reservedProperties: number;
  soldProperties: number;
  totalEnquiries: number;
  newEnquiries: number;
  viewingAppointments: number;
  qualifiedLeads: number;
  completedSales: number;
  whatsappClicks: number;
  propertyViews: number;
  enquirySubmits: number;
}

const LEAD_STAGES = [
  'New Lead',
  'Contacted',
  'Qualified',
  'Viewing Booked',
  'Viewed',
  'Negotiation',
  'Reserved',
  'Sold',
] as const;

const PROPERTY_TYPES = [
  'Apartment',
  'Villa',
  'Townhouse',
  'Penthouse',
  'Commercial Building',
  'Office Suite',
  'Retail Showroom',
  'Serviced Land Parcel',
  'New Development',
  'Investment Asset',
] as const;

interface PropertyFormState {
  id?: number;
  refCode: string;
  title: string;
  propertyCategory: string;
  propertyType: string;
  listingType: 'For Sale' | 'For Rent';
  location: string;
  bedrooms: number;
  bathrooms: number;
  floorAreaSqm: number;
  areaDisplay: string;
  floorNumber: number;
  wing: string;
  priceKes: number;
  pricePeriod: string;
  description: string;
  mainImage: string;
  galleryImages: string[];
  videoUrls: string[];
  floorPlanUrl: string;
  amenitiesText: string;
  status: 'Available' | 'Under Offer' | 'Reserved' | 'Sold' | 'Leased';
  isFeatured: boolean;
  isNewDevelopment: boolean;
  isPublished: boolean;
}

const EMPTY_FORM: PropertyFormState = {
  refCode: '',
  title: '',
  propertyCategory: 'Apartments',
  propertyType: 'Apartment',
  listingType: 'For Sale',
  location: 'Westlands, Nairobi',
  bedrooms: 2,
  bathrooms: 2,
  floorAreaSqm: 125,
  areaDisplay: '125 m²',
  floorNumber: 0,
  wing: '',
  priceKes: 18500000,
  pricePeriod: '',
  description: '',
  mainImage: PORTFOLIO_IMAGES.living,
  galleryImages: [
    PORTFOLIO_IMAGES.living,
    PORTFOLIO_IMAGES.kitchen,
    PORTFOLIO_IMAGES.bedroom,
  ],
  videoUrls: [],
  floorPlanUrl: '',
  amenitiesText:
    'Fitted Kitchen, Dedicated Parking, Backup Power & Solar, 24/7 Security & CCTV',
  status: 'Available',
  isFeatured: false,
  isNewDevelopment: false,
  isPublished: true,
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file payload.'));
      }
    };
    reader.onerror = () => reject(new Error('File read error.'));
    reader.readAsDataURL(file);
  });
}

export default function AdminDashboardPage() {
  const { settings, refreshSettings } = useSite();
  usePageTitle(
    `Portfolio & Lead Command | ${settings.businessName}`,
    'Manage property listings across locations and categories, buyer/tenant enquiries, and company contact settings.'
  );

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminAuthorized, setAdminAuthorized] = useState(false);
  const [adminRole, setAdminRole] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<
    'inventory' | 'developments' | 'leads' | 'reviews' | 'settings'
  >('inventory');
  const [loadingData, setLoadingData] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [inventory, setInventory] = useState<PropertyRecord[]>([]);
  const [leads, setLeads] = useState<EnquiryRecord[]>([]);
  const [reviews, setReviews] = useState<ClientReviewRecord[]>([]);

  // Google Reviews editor state
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [reviewName, setReviewName] = useState('');
  const [reviewRole, setReviewRole] = useState('Verified Google Review');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewDateLabel, setReviewDateLabel] = useState('Recent');
  const [reviewContext, setReviewContext] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewFeatured, setReviewFeatured] = useState(true);
  const [savingReview, setSavingReview] = useState(false);

  // Inventory filters & editing
  const [invSearch, setInvSearch] = useState('');
  const [invStatusFilter, setInvStatusFilter] = useState('All');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formState, setFormState] = useState<PropertyFormState>(EMPTY_FORM);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [savingProperty, setSavingProperty] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  // Leads CRM state
  const [leadStageFilter, setLeadStageFilter] = useState('All');
  const [leadSearch, setLeadSearch] = useState('');
  const [selectedLead, setSelectedLead] = useState<EnquiryRecord | null>(null);
  const [leadDraftStage, setLeadDraftStage] = useState('New Lead');
  const [leadDraftAgent, setLeadDraftAgent] = useState('');
  const [leadDraftNotes, setLeadDraftNotes] = useState('');
  const [savingLead, setSavingLead] = useState(false);

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setBannerMessage({ type, text });
    setTimeout(() => {
      setBannerMessage((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [overviewRes, propsRes, leadsRes, reviewsRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/properties'),
        authFetch('/api/admin/enquiries'),
        authFetch('/api/admin/reviews'),
      ]);

      if (overviewRes.ok) {
        const d = await overviewRes.json();
        setStats(d.stats ?? null);
      }
      if (propsRes.ok) {
        const d = await propsRes.json();
        setInventory(Array.isArray(d.properties) ? d.properties : []);
      }
      if (leadsRes.ok) {
        const d = await leadsRes.json();
        setLeads(Array.isArray(d.enquiries) ? d.enquiries : []);
      }
      if (reviewsRes.ok) {
        const d = await reviewsRes.json();
        setReviews(Array.isArray(d.reviews) ? d.reviews : []);
      }
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to refresh dashboard records.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [showNotice]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError('');
      if (!user) {
        setAdminAuthorized(false);
        setAdminRole('');
        setAuthReady(true);
        return;
      }

      try {
        const res = await authFetch('/api/admin/me');
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setAdminAuthorized(false);
          setAuthError(
            data.error ||
              'Signed-in account does not hold administrator or sales agent permissions.'
          );
        } else {
          const data = await res.json();
          setAdminRole(data.role || 'admin');
          setAdminAuthorized(true);
          void loadDashboardData();
        }
      } catch (err) {
        setAdminAuthorized(false);
        setAuthError(
          err instanceof Error ? err.message : 'Could not verify administrator session.'
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [loadDashboardData]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in popup was cancelled or failed.'
      );
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setAdminAuthorized(false);
    setStats(null);
    setInventory([]);
    setLeads([]);
  };

  // Filtered Inventory
  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return inventory.filter((item) => {
      if (invStatusFilter !== 'All' && item.status !== invStatusFilter) return false;
      if (!q) return true;
      return (
        item.refCode.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.propertyCategory.toLowerCase().includes(q) ||
        item.listingType.toLowerCase().includes(q) ||
        item.propertyType.toLowerCase().includes(q)
      );
    });
  }, [inventory, invSearch, invStatusFilter]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter((lead) => {
      if (leadStageFilter !== 'All' && lead.stage !== leadStageFilter) return false;
      if (!q) return true;
      return (
        lead.customerName.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        (lead.email || '').toLowerCase().includes(q) ||
        (lead.propertyRef || '').toLowerCase().includes(q)
      );
    });
  }, [leads, leadStageFilter, leadSearch]);

  // Inline property quick updates
  const handleQuickPatchProperty = async (
    id: number,
    patch: Partial<{
      status: 'Available' | 'Under Offer' | 'Reserved' | 'Sold' | 'Leased';
      isFeatured: boolean;
      isNewDevelopment: boolean;
      isPublished: boolean;
    }>
  ) => {
    try {
      const res = await authFetch(`/api/admin/properties/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update unit.');
      }
      const data = await res.json();
      setInventory((prev) => prev.map((p) => (p.id === id ? data.property : p)));
      void loadDashboardData();
      showNotice('success', `Updated ${data.property.refCode}.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteProperty = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/properties/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Unable to delete unit.');
      }
      setInventory((prev) => prev.filter((p) => p.id !== id));
      setPendingDeleteId(null);
      void loadDashboardData();
      showNotice('success', 'Property unit removed from inventory.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const openCreateProperty = () => {
    const nextNum = 101 + inventory.length;
    const suggestedRef = `ARE-${String(nextNum).padStart(3, '0')}`;
    setFormState({
      ...EMPTY_FORM,
      refCode: suggestedRef,
      title: '',
    });
    setNewVideoUrl('');
    setFormModalOpen(true);
  };

  const openCreateNewDevelopment = () => {
    const nextNum = 101 + inventory.length;
    const suggestedRef = `ARE-${String(nextNum).padStart(3, '0')}`;
    setFormState({
      ...EMPTY_FORM,
      refCode: suggestedRef,
      title: '',
      propertyCategory: 'New Developments',
      propertyType: 'New Development',
      isNewDevelopment: true,
      isFeatured: true,
      isPublished: true,
    });
    setNewVideoUrl('');
    setFormModalOpen(true);
  };

  const handleUploadNewDevPhoto = async (
    prop: PropertyRecord,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setUploadingAsset(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await readFileAsDataUrl(file);
        const res = await authFetch('/api/admin/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl, filename: file.name }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Failed to upload ${file.name}`);
        uploadedUrls.push(data.url);
      }

      const existingGallery = Array.isArray(prop.galleryImages)
        ? prop.galleryImages
        : [];
      const nextMain = uploadedUrls[0] || prop.mainImage;
      const nextGallery = Array.from(
        new Set([...uploadedUrls, ...existingGallery])
      ).filter(Boolean);

      const patchRes = await authFetch(`/api/admin/properties/${prop.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          mainImage: nextMain,
          galleryImages: nextGallery,
        }),
      });
      const patchData = await patchRes.json();
      if (!patchRes.ok) {
        throw new Error(patchData.error || 'Could not save uploaded photography.');
      }

      setInventory((prev) =>
        prev.map((item) => (item.id === prop.id ? patchData.property : item))
      );
      showNotice(
        'success',
        `Updated custom photography for ${patchData.property.refCode}.`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingAsset(false);
    }
  };

  const openEditProperty = (prop: PropertyRecord) => {
    const gallery = Array.isArray(prop.galleryImages) && prop.galleryImages.length
      ? prop.galleryImages
      : [prop.mainImage];
    setFormState({
      id: prop.id,
      refCode: prop.refCode,
      title: prop.title,
      propertyCategory: prop.propertyCategory || 'Apartments',
      propertyType: prop.propertyType,
      listingType: (prop.listingType as 'For Sale' | 'For Rent') || 'For Sale',
      location: prop.location || 'Westlands, Nairobi',
      bedrooms: prop.bedrooms,
      bathrooms: prop.bathrooms,
      floorAreaSqm: prop.floorAreaSqm,
      areaDisplay: prop.areaDisplay || (prop.floorAreaSqm ? `${prop.floorAreaSqm} m²` : ''),
      floorNumber: prop.floorNumber,
      wing: prop.wing,
      priceKes: prop.priceKes,
      pricePeriod: prop.pricePeriod || '',
      description: prop.description,
      mainImage: prop.mainImage,
      galleryImages: gallery,
      videoUrls: Array.isArray(prop.videoUrls) ? prop.videoUrls : [],
      floorPlanUrl: prop.floorPlanUrl || '',
      amenitiesText: Array.isArray(prop.amenities) ? prop.amenities.join(', ') : '',
      status:
        (prop.status as 'Available' | 'Under Offer' | 'Reserved' | 'Sold' | 'Leased') ||
        'Available',
      isFeatured: prop.isFeatured,
      isNewDevelopment: prop.isNewDevelopment,
      isPublished: prop.isPublished,
    });
    setNewVideoUrl('');
    setFormModalOpen(true);
  };

  const uploadFiles = async (
    files: FileList | null,
    target: 'gallery' | 'floorplan' | 'video' | 'logo'
  ) => {
    if (!files || files.length === 0) return;
    setUploadingAsset(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await readFileAsDataUrl(file);
        const res = await authFetch('/api/admin/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl, filename: file.name }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Failed to upload ${file.name}`);
        }
        uploadedUrls.push(data.url);
      }

      if (target === 'logo') {
        setSettingsDraft((prev) => ({
          ...prev,
          logoUrl: uploadedUrls[0] || prev.logoUrl,
        }));
        showNotice('success', 'Company logo uploaded. Click Save Configuration to publish.');
      } else if (target === 'floorplan') {
        setFormState((prev) => ({
          ...prev,
          floorPlanUrl: uploadedUrls[0] || prev.floorPlanUrl,
        }));
        showNotice('success', 'Floor plan uploaded.');
      } else if (target === 'video') {
        setFormState((prev) => ({
          ...prev,
          videoUrls: [...prev.videoUrls, ...uploadedUrls],
        }));
        showNotice('success', `Uploaded ${uploadedUrls.length} property video(s).`);
      } else {
        setFormState((prev) => {
          const nextGallery = [...prev.galleryImages, ...uploadedUrls];
          return {
            ...prev,
            galleryImages: nextGallery,
            mainImage: prev.mainImage || nextGallery[0] || '',
          };
        });
        showNotice('success', `Uploaded ${uploadedUrls.length} gallery image(s).`);
      }
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Asset upload failed.');
    } finally {
      setUploadingAsset(false);
    }
  };

  const moveGalleryImage = (index: number, direction: -1 | 1) => {
    setFormState((prev) => {
      const next = [...prev.galleryImages];
      const swapIdx = index + direction;
      if (swapIdx < 0 || swapIdx >= next.length) return prev;
      [next[index], next[swapIdx]] = [next[swapIdx], next[index]];
      return {
        ...prev,
        galleryImages: next,
        mainImage: next[0] || prev.mainImage,
      };
    });
  };

  const setPrimaryGalleryImage = (url: string) => {
    setFormState((prev) => {
      const reordered = [url, ...prev.galleryImages.filter((u) => u !== url)];
      return {
        ...prev,
        mainImage: url,
        galleryImages: reordered,
      };
    });
  };

  const removeGalleryImage = (url: string) => {
    setFormState((prev) => {
      const filtered = prev.galleryImages.filter((u) => u !== url);
      return {
        ...prev,
        galleryImages: filtered,
        mainImage: prev.mainImage === url ? filtered[0] || PORTFOLIO_IMAGES.living : prev.mainImage,
      };
    });
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProperty(true);
    try {
      const amenities = formState.amenitiesText
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

      const payload = {
        refCode: formState.refCode.trim().toUpperCase(),
        title: formState.title.trim(),
        propertyCategory: formState.propertyCategory,
        propertyType: formState.propertyType,
        listingType: formState.listingType,
        location: formState.location.trim(),
        bedrooms: Number(formState.bedrooms) || 0,
        bathrooms: Number(formState.bathrooms) || 0,
        floorAreaSqm: Number(formState.floorAreaSqm) || 0,
        areaDisplay: formState.areaDisplay.trim(),
        floorNumber: Number(formState.floorNumber) || 0,
        wing: formState.wing.trim(),
        priceKes: Number(formState.priceKes) || 0,
        pricePeriod: formState.pricePeriod.trim(),
        description: formState.description.trim(),
        mainImage: formState.mainImage || formState.galleryImages[0] || PORTFOLIO_IMAGES.living,
        galleryImages: formState.galleryImages.length
          ? formState.galleryImages
          : [formState.mainImage || PORTFOLIO_IMAGES.living],
        videoUrls: formState.videoUrls,
        floorPlanUrl: formState.floorPlanUrl.trim(),
        amenities,
        status: formState.status,
        isFeatured: formState.isFeatured,
        isNewDevelopment: formState.isNewDevelopment,
        isPublished: formState.isPublished,
      };

      const isEdit = Boolean(formState.id);
      const url = isEdit ? `/api/admin/properties/${formState.id}` : '/api/admin/properties';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save residence.');
      }

      setFormModalOpen(false);
      await loadDashboardData();
      showNotice(
        'success',
        isEdit
          ? `Saved changes to ${data.property.refCode}.`
          : `Created unit ${data.property.refCode}.`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSavingProperty(false);
    }
  };

  // CRM Lead selection & save
  const openLeadEditor = (lead: EnquiryRecord) => {
    setSelectedLead(lead);
    setLeadDraftStage(lead.stage);
    setLeadDraftAgent(lead.assignedAgent || '');
    setLeadDraftNotes(lead.internalNotes || '');
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setSavingLead(true);
    try {
      const res = await authFetch(`/api/admin/enquiries/${selectedLead.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          stage: leadDraftStage,
          assignedAgent: leadDraftAgent,
          internalNotes: leadDraftNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to update lead.');
      }
      setLeads((prev) => prev.map((l) => (l.id === selectedLead.id ? data.enquiry : l)));
      setSelectedLead(data.enquiry);
      void loadDashboardData();
      showNotice('success', `Updated lead for ${data.enquiry.customerName}.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Lead update failed.');
    } finally {
      setSavingLead(false);
    }
  };

  // Save Site & WhatsApp Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(settingsDraft),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save site configuration.');
      }
      await refreshSettings();
      showNotice('success', 'Brand, contact, and WhatsApp configuration saved.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Settings save failed.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Google Reviews Admin CRUD Handlers
  const resetReviewForm = () => {
    setEditingReviewId(null);
    setReviewName('');
    setReviewRole('Verified Google Review');
    setReviewRating(5);
    setReviewDateLabel('Recent');
    setReviewContext('');
    setReviewText('');
    setReviewFeatured(true);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      const payload = {
        reviewerName: reviewName,
        reviewerRole: reviewRole,
        rating: reviewRating,
        reviewDateLabel,
        propertyContext: reviewContext,
        reviewText,
        isFeatured: reviewFeatured,
        isPublished: true,
      };
      const isEdit = editingReviewId !== null;
      const url = isEdit
        ? `/api/admin/reviews/${editingReviewId}`
        : '/api/admin/reviews';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save review.');

      if (isEdit) {
        setReviews((prev) =>
          prev.map((r) => (r.id === editingReviewId ? data.review : r))
        );
        showNotice('success', `Updated Google review by ${data.review.reviewerName}.`);
      } else {
        setReviews((prev) => [data.review, ...prev]);
        showNotice('success', `Published Google review by ${data.review.reviewerName}.`);
      }
      resetReviewForm();
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleQuickPatchReview = async (
    id: number,
    patch: Partial<{ isFeatured: boolean; isPublished: boolean }>
  ) => {
    try {
      const res = await authFetch(`/api/admin/reviews/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');
      setReviews((prev) => prev.map((r) => (r.id === id ? data.review : r)));
      showNotice('success', `Updated review visibility for ${data.review.reviewerName}.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Review update failed.');
    }
  };

  const handleDeleteReview = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      setReviews((prev) => prev.filter((r) => r.id !== id));
      if (editingReviewId === id) resetReviewForm();
      showNotice('success', 'Google client review removed.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Could not delete review.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f7f5f1] pt-32 pb-24 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 mx-auto rounded-full border-2 border-[#b8936a] border-t-transparent animate-spin" />
          <p className="text-sm text-[#5f5a52] font-display tracking-[0.08em] uppercase">
            Verifying Management Session
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !adminAuthorized) {
    return (
      <div className="min-h-screen bg-[#f7f5f1] pt-32 pb-24 px-5 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-[22px] border border-black/10 p-8 md:p-10 shadow-sm space-y-6">
          <div className="w-12 h-12 rounded-2xl bg-[#f1e8da] flex items-center justify-center text-[#8f6a43]">
            <ShieldCheck className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <p className="eyebrow-label">Portfolio &amp; Lead Administration</p>
            <h1 className="font-display font-light text-3xl text-[#161616]">
              Executive <strong className="font-medium">Admin Access</strong>
            </h1>
            <p className="text-sm text-[#5f5a52] leading-relaxed">
              Sign in with your authorized brokerage or advisory Google account to
              manage unlimited property listings, client enquiries, and central WhatsApp
              configuration.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
              {authError}
            </div>
          )}

          {firebaseUser ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#f7f5f1] text-xs text-[#5f5a52]">
                Signed in as <strong className="text-[#161616]">{firebaseUser.email}</strong>
              </div>
              <button type="button" onClick={handleSignOut} className="btn-t w-full">
                <LogOut className="w-4 h-4" />
                Switch Google Account
              </button>
            </div>
          ) : (
            <button type="button" onClick={handleGoogleSignIn} className="btn-p w-full">
              Sign In with Google
            </button>
          )}

          <div className="pt-2 border-t border-black/10 flex items-center justify-between text-xs text-[#5f5a52]">
            <Link to="/" className="hv-l text-[#161616]">
              Return to Public Website
            </Link>
            <Link to="/properties" className="hv-l text-[#8f6a43]">
              Browse Properties
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f5f1] pt-24 pb-20">
      <div className="wrap-editorial space-y-8">
        {/* Dashboard Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-black/10">
          <div className="space-y-2">
            <p className="eyebrow-label">Portfolio &amp; Lead Administration</p>
            <h1 className="font-display font-light text-3xl md:text-4xl text-[#161616]">
              Portfolio &amp; Inventory <strong className="font-medium">Command</strong>
            </h1>
            <p className="text-sm text-[#5f5a52]">
              Signed in as <strong className="text-[#161616]">{firebaseUser.email}</strong> (
              {adminRole})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openCreateProperty}
              className="btn-p sm"
            >
              <Plus className="w-4 h-4" />
              Add Property Listing
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="btn-t sm"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Transient Action Notice */}
        {bannerMessage && (
          <div
            className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between ${
              bannerMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{bannerMessage.text}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Executive KPI Grid */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl border border-black/10 p-4 sm:p-5">
              <p className="text-[11px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52]">
                Total Listings
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-light text-[#161616] tabular-nums">
                {stats.totalProperties}
              </p>
              <p className="mt-1 text-xs text-[#5f5a52] tabular-nums">
                {stats.availableProperties} Available · {stats.reservedProperties} Reserved
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-black/10 p-4 sm:p-5">
              <p className="text-[11px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52]">
                Sold / Leased
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-light text-[#161616] tabular-nums">
                {stats.soldProperties}
              </p>
              <p className="mt-1 text-xs text-[#5f5a52] tabular-nums">
                CRM Completed: {stats.completedSales}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-black/10 p-4 sm:p-5">
              <p className="text-[11px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52]">
                Confirmed Enquiries
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-light text-[#161616] tabular-nums">
                {stats.totalEnquiries}
              </p>
              <p className="mt-1 text-xs text-[#8f6a43] tabular-nums">
                {stats.newEnquiries} New · {stats.qualifiedLeads} Qualified
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-black/10 p-4 sm:p-5">
              <p className="text-[11px] font-display font-semibold uppercase tracking-[0.12em] text-[#5f5a52]">
                Viewing Requests
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-light text-[#161616] tabular-nums">
                {stats.viewingAppointments}
              </p>
              <p className="mt-1 text-xs text-[#5f5a52] tabular-nums">
                Property Views: {stats.propertyViews}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-4 lg:col-span-1 bg-[#161616] text-white rounded-2xl p-4 sm:p-5">
              <p className="text-[11px] font-display font-semibold uppercase tracking-[0.12em] text-[#e6cfb4]">
                WhatsApp Clicks
              </p>
              <p className="mt-2 font-display text-2xl sm:text-3xl font-light tabular-nums">
                {stats.whatsappClicks}
              </p>
              <p className="mt-1 text-xs text-[#a9a39a]">
                Tracked separately from form enquiries
              </p>
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-black/10 pb-4">
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl font-display text-xs font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'inventory'
                ? 'bg-[#161616] text-white'
                : 'bg-white text-[#5f5a52] hover:text-[#161616] border border-black/10'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Inventory ({inventory.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('developments')}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl font-display text-xs font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'developments'
                ? 'bg-[#161616] text-white'
                : 'bg-white text-[#5f5a52] hover:text-[#161616] border border-black/10'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            New Developments ({inventory.filter((p) => p.isNewDevelopment).length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leads')}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl font-display text-xs font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'leads'
                ? 'bg-[#161616] text-white'
                : 'bg-white text-[#5f5a52] hover:text-[#161616] border border-black/10'
            }`}
          >
            <Users className="w-4 h-4" />
            Customer Lead CRM ({leads.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl font-display text-xs font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'reviews'
                ? 'bg-[#161616] text-white'
                : 'bg-white text-[#5f5a52] hover:text-[#161616] border border-black/10'
            }`}
          >
            <Star className="w-4 h-4" />
            Google Reviews ({reviews.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl font-display text-xs font-semibold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#161616] text-white'
                : 'bg-white text-[#5f5a52] hover:text-[#161616] border border-black/10'
            }`}
          >
            <Settings className="w-4 h-4" />
            Brand, WhatsApp &amp; SEO
          </button>
        </div>

        {/* TAB 1: INVENTORY MANAGEMENT */}
        {activeTab === 'inventory' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-black/10 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#5f5a52] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Search by ref, location, category, For Sale/Rent, or title..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['All', ...AVAILABILITY_STATUSES] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setInvStatusFilter(status)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-display font-semibold uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                      invStatusFilter === status
                        ? 'bg-[#efe5d4] text-[#5a3f23]'
                        : 'bg-[#f7f5f1] text-[#5f5a52] hover:text-[#161616]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-black/10 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/10 bg-[#f7f5f1] text-[11px] font-display font-semibold uppercase tracking-[0.14em] text-[#5f5a52]">
                      <th className="py-3.5 px-4">Property</th>
                      <th className="py-3.5 px-4">Category &amp; Location</th>
                      <th className="py-3.5 px-4">Guide Price (KES)</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-center">Featured</th>
                      <th className="py-3.5 px-4 text-center">New Dev</th>
                      <th className="py-3.5 px-4 text-center">Visible</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10 text-sm">
                    {loadingData && inventory.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-[#5f5a52]">
                          Loading property portfolio...
                        </td>
                      </tr>
                    ) : filteredInventory.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-[#5f5a52]">
                          No listings match your filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredInventory.map((prop) => (
                        <tr key={prop.id} className="hover:bg-[#f7f5f1]/50 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={prop.mainImage}
                                alt={prop.refCode}
                                className="w-14 h-11 rounded-lg object-cover bg-[#ebe5da] shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-display font-semibold text-xs tracking-[0.12em] uppercase text-[#8f6a43]">
                                    {prop.refCode}
                                  </span>
                                  <span className="text-[11px] text-[#5f5a52]">
                                    · {prop.listingType}
                                  </span>
                                  <Link
                                    to={`/properties/${prop.slug}`}
                                    target="_blank"
                                    className="text-xs text-[#5f5a52] hover:text-[#161616] underline"
                                  >
                                    Profile
                                  </Link>
                                </div>
                                <p className="font-medium text-[#161616] truncate max-w-[260px]">
                                  {prop.title}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#5f5a52] whitespace-nowrap tabular-nums">
                            <span className="block font-medium text-[#161616]">
                              {prop.propertyCategory}
                            </span>
                            <span>
                              {prop.location} · {prop.areaDisplay || `${prop.floorAreaSqm} m²`}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-display font-medium text-[#161616] whitespace-nowrap tabular-nums">
                            KES {prop.priceKes.toLocaleString('en-US')}
                            {prop.pricePeriod ? (
                              <span className="block text-[11px] font-normal text-[#5f5a52]">
                                {prop.pricePeriod}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              aria-label={`Status for ${prop.refCode}`}
                              value={prop.status}
                              onChange={(e) =>
                                handleQuickPatchProperty(prop.id, {
                                  status: e.target.value as
                                    | 'Available'
                                    | 'Under Offer'
                                    | 'Reserved'
                                    | 'Sold'
                                    | 'Leased',
                                })
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-display font-semibold border focus:outline-none cursor-pointer ${
                                prop.status === 'Sold' || prop.status === 'Leased'
                                  ? 'bg-red-50 border-red-200 text-red-900'
                                  : prop.status === 'Reserved' || prop.status === 'Under Offer'
                                    ? 'bg-[#efe5d4] border-[#d2b392] text-[#5a3f23]'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              }`}
                            >
                              {AVAILABILITY_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickPatchProperty(prop.id, {
                                  isFeatured: !prop.isFeatured,
                                })
                              }
                              title="Toggle Featured Residence"
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                prop.isFeatured
                                  ? 'text-[#8f6a43] bg-[#f1e8da]'
                                  : 'text-[#5f5a52]/40 hover:text-[#5f5a52]'
                              }`}
                            >
                              <Star
                                className="w-4 h-4"
                                fill={prop.isFeatured ? 'currentColor' : 'none'}
                              />
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickPatchProperty(prop.id, {
                                  isNewDevelopment: !prop.isNewDevelopment,
                                })
                              }
                              title="Mark as New Development"
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                prop.isNewDevelopment
                                  ? 'text-[#161616] bg-[#e6cfb4]'
                                  : 'text-[#5f5a52]/40 hover:text-[#5f5a52]'
                              }`}
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickPatchProperty(prop.id, {
                                  isPublished: !prop.isPublished,
                                })
                              }
                              title={
                                prop.isPublished ? 'Published on public site' : 'Hidden draft'
                              }
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                prop.isPublished
                                  ? 'text-[#161616] bg-[#f7f5f1]'
                                  : 'text-red-600 bg-red-50'
                              }`}
                            >
                              {prop.isPublished ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditProperty(prop)}
                                className="p-2 rounded-lg bg-[#f7f5f1] hover:bg-[#ebe5da] text-[#161616] transition-colors cursor-pointer"
                                title="Edit unit details & gallery"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {pendingDeleteId === prop.id ? (
                                <div className="inline-flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProperty(prop.id)}
                                    className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(null)}
                                    className="text-xs text-[#5f5a52] hover:underline cursor-pointer ml-1"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(prop.id)}
                                  className="p-2 rounded-lg bg-[#f7f5f1] hover:bg-red-50 text-[#5f5a52] hover:text-red-700 transition-colors cursor-pointer"
                                  title="Delete property unit"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1B: DEDICATED NEW DEVELOPMENTS SHOWCASE MANAGER */}
        {activeTab === 'developments' && (() => {
          const newDevs = inventory.filter((p) => p.isNewDevelopment);
          const otherListings = inventory.filter((p) => !p.isNewDevelopment);

          return (
            <div className="space-y-6">
              {/* Showcase Header & Create Trigger */}
              <div className="rounded-[22px] bg-[#161616] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <p className="eyebrow-label !text-[#e6cfb4]">
                    Homepage &amp; Portfolio Showcase
                  </p>
                  <h2 className="font-display font-light text-2xl sm:text-3xl text-white">
                    New Developments <strong className="font-medium">Curator</strong>
                  </h2>
                  <p className="text-sm text-[#a9a39a] leading-relaxed">
                    Add new development releases, upload custom architectural photography,
                    and mark featured flags to spotlight developments on the homepage.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openCreateNewDevelopment}
                  className="btn-p shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Add New Development
                </button>
              </div>

              {/* Active New Developments Grid (Internest-matching dark showcase cards) */}
              {newDevs.length === 0 ? (
                <div className="bg-white rounded-2xl border border-black/10 p-12 text-center space-y-4">
                  <Sparkles className="w-8 h-8 text-[#8f6a43] mx-auto" />
                  <h3 className="font-display text-xl text-[#161616]">
                    No New Developments Marked Yet
                  </h3>
                  <p className="text-sm text-[#5f5a52] max-w-md mx-auto">
                    Add a dedicated new development release or promote any existing listing
                    below to feature it on the public showcase.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateNewDevelopment}
                    className="btn-p sm"
                  >
                    Create First Development
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {newDevs.map((dev, idx) => {
                    const photoCount = Array.isArray(dev.galleryImages)
                      ? dev.galleryImages.length
                      : 1;
                    return (
                      <article
                        key={dev.id}
                        className="rounded-[22px] bg-[#161616] text-white border border-white/10 overflow-hidden flex flex-col justify-between shadow-lg"
                      >
                        <div className="relative aspect-[16/10] bg-[#242422] overflow-hidden">
                          <img
                            src={dev.mainImage}
                            alt={dev.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                          <div className="absolute top-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[11px] font-display uppercase tracking-[0.12em]">
                            <span className="text-[#e6cfb4] font-semibold">
                              {idx === 0 ? 'Flagship Slot · ' : ''}
                              {dev.refCode}
                            </span>
                            <span className="text-white/85 tabular-nums">
                              {photoCount} photo{photoCount === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
                            <span className="text-xs font-display text-white/90 truncate">
                              {dev.location}
                            </span>
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-[#161616] text-[11px] font-display font-semibold uppercase tracking-[0.06em] cursor-pointer shrink-0 transition-colors">
                              <ImagePlus className="w-3.5 h-3.5 text-[#8f6a43]" />
                              <span>{uploadingAsset ? 'Uploading...' : 'Custom Photo'}</span>
                              <input
                                type="file"
                                multiple
                                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                                className="hidden"
                                disabled={uploadingAsset}
                                onChange={(e) =>
                                  void handleUploadNewDevPhoto(dev, e.target.files)
                                }
                              />
                            </label>
                          </div>
                        </div>

                        <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <h3 className="font-display font-normal text-lg text-white leading-snug">
                              {dev.title}
                            </h3>
                            <p className="text-xs text-[#a9a39a] line-clamp-2 leading-relaxed">
                              {dev.description}
                            </p>
                            <p className="text-sm font-display font-medium text-[#e6cfb4] tabular-nums pt-1">
                              KES {dev.priceKes.toLocaleString('en-US')}
                              {dev.pricePeriod ? ` ${dev.pricePeriod}` : ''}
                            </p>
                          </div>

                          <div className="space-y-3 pt-3 border-t border-white/10">
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleQuickPatchProperty(dev.id, {
                                    isFeatured: !dev.isFeatured,
                                  })
                                }
                                className={`min-h-[38px] px-3 rounded-lg text-xs font-display font-semibold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                                  dev.isFeatured
                                    ? 'bg-[#e6cfb4] text-[#161616]'
                                    : 'bg-white/10 text-white/80 hover:bg-white/15'
                                }`}
                              >
                                <Star
                                  className="w-3.5 h-3.5"
                                  fill={dev.isFeatured ? 'currentColor' : 'none'}
                                />
                                <span>{dev.isFeatured ? 'Featured' : 'Mark Featured'}</span>
                              </button>

                              <select
                                aria-label={`Status for ${dev.refCode}`}
                                value={dev.status}
                                onChange={(e) =>
                                  void handleQuickPatchProperty(dev.id, {
                                    status: e.target.value as
                                      | 'Available'
                                      | 'Under Offer'
                                      | 'Reserved'
                                      | 'Sold'
                                      | 'Leased',
                                  })
                                }
                                className="min-h-[38px] px-2.5 rounded-lg bg-white/10 text-white text-xs font-display font-semibold border border-white/15 focus:outline-none cursor-pointer"
                              >
                                {AVAILABILITY_STATUSES.map((st) => (
                                  <option key={st} value={st} className="text-[#161616]">
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditProperty(dev)}
                                  className="px-3 py-2 rounded-lg bg-white text-[#161616] hover:bg-[#f1e8da] text-xs font-display font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  Edit &amp; Gallery
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleQuickPatchProperty(dev.id, {
                                      isPublished: !dev.isPublished,
                                    })
                                  }
                                  title={dev.isPublished ? 'Published' : 'Hidden'}
                                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                    dev.isPublished
                                      ? 'bg-white/10 text-white hover:bg-white/20'
                                      : 'bg-red-500/20 text-red-200'
                                  }`}
                                >
                                  {dev.isPublished ? (
                                    <Eye className="w-4 h-4" />
                                  ) : (
                                    <EyeOff className="w-4 h-4" />
                                  )}
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleQuickPatchProperty(dev.id, {
                                    isNewDevelopment: false,
                                  })
                                }
                                className="text-[11px] font-display uppercase tracking-[0.08em] text-[#a9a39a] hover:text-white cursor-pointer"
                              >
                                Unmark Dev
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Promote Existing Portfolio Listings to New Developments */}
              {otherListings.length > 0 && (
                <div className="bg-white rounded-2xl border border-black/10 p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-black/10">
                    <div>
                      <p className="eyebrow-label">Quick Promotion</p>
                      <h3 className="font-display font-medium text-lg text-[#161616]">
                        Mark Existing Properties as New Developments
                      </h3>
                    </div>
                    <span className="text-xs text-[#5f5a52] tabular-nums">
                      {otherListings.length} portfolio listings available
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {otherListings.map((prop) => (
                      <div
                        key={prop.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#f7f5f1] border border-black/10"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={prop.mainImage}
                            alt={prop.refCode}
                            className="w-12 h-10 rounded-lg object-cover shrink-0 bg-[#ebe5da]"
                          />
                          <div className="min-w-0">
                            <span className="block text-[10px] font-display font-semibold tracking-[0.1em] uppercase text-[#8f6a43]">
                              {prop.refCode} · {prop.location}
                            </span>
                            <p className="text-xs font-medium text-[#161616] truncate">
                              {prop.title}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickPatchProperty(prop.id, {
                              isNewDevelopment: true,
                              isFeatured: true,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#161616] text-white hover:bg-[#8f6a43] text-[11px] font-display font-semibold uppercase tracking-[0.06em] shrink-0 transition-colors cursor-pointer"
                        >
                          Mark New Dev
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB 2: CUSTOMER LEAD CRM */}
        {activeTab === 'leads' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-2xl border border-black/10 p-4 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#5f5a52] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Search leads by buyer name, phone, email, or unit ref..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', ...LEAD_STAGES] as const).map((stage) => (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => setLeadStageFilter(stage)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-display font-semibold uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                        leadStageFilter === stage
                          ? 'bg-[#161616] text-white'
                          : 'bg-[#f7f5f1] text-[#5f5a52] hover:text-[#161616]'
                      }`}
                    >
                      {stage}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-black/10 divide-y divide-black/10 overflow-hidden">
                {filteredLeads.length === 0 ? (
                  <div className="p-12 text-center text-sm text-[#5f5a52]">
                    No enquiries recorded matching the selected pipeline stage.
                  </div>
                ) : (
                  filteredLeads.map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => openLeadEditor(lead)}
                      className={`w-full text-left p-5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
                        selectedLead?.id === lead.id ? 'bg-[#f1e8da]/60' : 'hover:bg-[#f7f5f1]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-medium text-base text-[#161616]">
                            {lead.customerName}
                          </span>
                          {lead.propertyRef && (
                            <span className="px-2 py-0.5 rounded-md bg-[#ebe5da] text-[#5a3f23] text-[11px] font-display font-semibold uppercase tracking-[0.08em]">
                              {lead.propertyRef}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5f5a52]">
                          {lead.phone} {lead.email ? `· ${lead.email}` : ''}
                        </p>
                        <p className="text-xs text-[#5f5a52]">
                          Source: {lead.leadSource}
                          {lead.utmSource ? ` · UTM: ${lead.utmSource}` : ''}
                          {lead.preferredViewingDate
                            ? ` · Viewing: ${lead.preferredViewingDate}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-end gap-1 shrink-0">
                        <span className="px-2.5 py-1 rounded-lg bg-[#161616] text-white text-[11px] font-display font-semibold uppercase tracking-[0.08em]">
                          {lead.stage}
                        </span>
                        <span className="text-[11px] text-[#5f5a52] tabular-nums">
                          {new Date(lead.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Lead Inspector / CRM Editor */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-black/10 p-6 sticky top-24">
              {selectedLead ? (
                <form onSubmit={handleSaveLead} className="space-y-5">
                  <div className="flex items-start justify-between gap-3 pb-4 border-b border-black/10">
                    <div>
                      <p className="eyebrow-label">Buyer Record</p>
                      <h2 className="font-display text-2xl font-normal text-[#161616]">
                        {selectedLead.customerName}
                      </h2>
                      <p className="text-xs text-[#5f5a52] mt-1">
                        Submitted {new Date(selectedLead.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedLead(null)}
                      className="p-2 rounded-full hover:bg-[#f7f5f1] cursor-pointer"
                      aria-label="Close lead inspector"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs bg-[#f7f5f1] p-4 rounded-xl">
                    <div>
                      <span className="block text-[#5f5a52] uppercase tracking-[0.08em]">
                        Phone
                      </span>
                      <span className="font-medium text-[#161616]">{selectedLead.phone}</span>
                    </div>
                    <div>
                      <span className="block text-[#5f5a52] uppercase tracking-[0.08em]">
                        Email
                      </span>
                      <span className="font-medium text-[#161616]">
                        {selectedLead.email || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#5f5a52] uppercase tracking-[0.08em]">
                        Unit Ref
                      </span>
                      <span className="font-medium text-[#8f6a43]">
                        {selectedLead.propertyRef || 'General'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#5f5a52] uppercase tracking-[0.08em]">
                        Budget
                      </span>
                      <span className="font-medium text-[#161616]">
                        {selectedLead.budgetRange || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#5f5a52] uppercase tracking-[0.08em]">
                        Preferred Viewing
                      </span>
                      <span className="font-medium text-[#161616]">
                        {selectedLead.preferredViewingDate || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#5f5a52] uppercase tracking-[0.08em]">
                        Attribution
                      </span>
                      <span className="font-medium text-[#161616]">
                        {[selectedLead.leadSource, selectedLead.utmSource, selectedLead.utmCampaign]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                  </div>

                  {selectedLead.message && (
                    <div className="text-sm text-[#1f1e1c] bg-[#f7f5f1]/60 p-4 rounded-xl border border-black/10">
                      <span className="block text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1">
                        Customer Message
                      </span>
                      {selectedLead.message}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                      Pipeline Stage
                    </label>
                    <select
                      value={leadDraftStage}
                      onChange={(e) => setLeadDraftStage(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                    >
                      {LEAD_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                      Assigned Sales Advisor
                    </label>
                    <input
                      type="text"
                      value={leadDraftAgent}
                      onChange={(e) => setLeadDraftAgent(e.target.value)}
                      placeholder="Advisor name..."
                      className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                      Internal CRM Notes
                    </label>
                    <textarea
                      rows={4}
                      value={leadDraftNotes}
                      onChange={(e) => setLeadDraftNotes(e.target.value)}
                      placeholder="Record follow-up calls, viewing feedback, or offer terms..."
                      className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <a
                      href={`https://wa.me/${selectedLead.phone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-s sm"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp Buyer
                    </a>
                    <button type="submit" disabled={savingLead} className="btn-p sm">
                      <Check className="w-4 h-4" />
                      {savingLead ? 'Saving...' : 'Update Lead'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="py-16 text-center space-y-2 text-[#5f5a52]">
                  <Users className="w-8 h-8 mx-auto opacity-40" />
                  <p className="text-sm">
                    Select any customer enquiry on the left to update sales pipeline stage,
                    assign an advisor, or record internal notes.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: GOOGLE CLIENT REVIEWS MANAGEMENT */}
        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Add / Edit Review Form */}
            <form
              onSubmit={handleSaveReview}
              className="lg:col-span-5 bg-white rounded-2xl border border-black/10 p-6 space-y-4 lg:sticky lg:top-24"
            >
              <div className="pb-3 border-b border-black/10 flex items-center justify-between gap-2">
                <div>
                  <p className="eyebrow-label">
                    {editingReviewId !== null ? 'Editing Review' : 'Add Google Review'}
                  </p>
                  <h2 className="font-display font-light text-xl text-[#161616]">
                    Client Review <strong className="font-medium">Curator</strong>
                  </h2>
                </div>
                {editingReviewId !== null && (
                  <button
                    type="button"
                    onClick={resetReviewForm}
                    className="text-xs font-display uppercase tracking-[0.08em] text-[#5f5a52] hover:text-[#161616] cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="e.g. Sarah Muthoni"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1">
                    Google Rating
                  </label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Star{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1">
                    Role / Attribution
                  </label>
                  <input
                    type="text"
                    value={reviewRole}
                    onChange={(e) => setReviewRole(e.target.value)}
                    placeholder="Verified Google Review · Buyer"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1">
                    Date Label
                  </label>
                  <input
                    type="text"
                    value={reviewDateLabel}
                    onChange={(e) => setReviewDateLabel(e.target.value)}
                    placeholder="e.g. 2 weeks ago"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1">
                  Transaction / Property Context (Optional)
                </label>
                <input
                  type="text"
                  value={reviewContext}
                  onChange={(e) => setReviewContext(e.target.value)}
                  placeholder="e.g. Residential Acquisition · Westlands"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1">
                  Review Text *
                </label>
                <textarea
                  rows={4}
                  required
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Paste verified Google client testimonial..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[#161616] cursor-pointer">
                <input
                  type="checkbox"
                  checked={reviewFeatured}
                  onChange={(e) => setReviewFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#8f6a43]"
                />
                <span>Mark Featured on Homepage</span>
              </label>

              <button type="submit" disabled={savingReview} className="btn-p w-full">
                {savingReview
                  ? 'Saving Review...'
                  : editingReviewId !== null
                    ? 'Save Review Updates'
                    : 'Publish Google Review'}
              </button>
            </form>

            {/* Saved Reviews List */}
            <div className="lg:col-span-7 space-y-3">
              {reviews.length === 0 ? (
                <div className="bg-white rounded-2xl border border-black/10 p-12 text-center text-sm text-[#5f5a52]">
                  No client reviews recorded yet. Add your first Google review on the left.
                </div>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white rounded-2xl border border-black/10 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-medium text-base text-[#161616]">
                          {rev.reviewerName}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[#8f6a43]">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </span>
                        <span className="text-xs text-[#5f5a52]">
                          · {rev.reviewDateLabel}
                        </span>
                      </div>

                      <p className="text-xs text-[#5f5a52]">
                        {rev.reviewerRole}
                        {rev.propertyContext ? ` · ${rev.propertyContext}` : ''}
                      </p>

                      <p className="text-sm text-[#1f1e1c] leading-relaxed">
                        “{rev.reviewText}”
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handleQuickPatchReview(rev.id, {
                            isFeatured: !rev.isFeatured,
                          })
                        }
                        title={
                          rev.isFeatured
                            ? 'Marked for homepage display'
                            : 'Click to mark featured on homepage'
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-display font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          rev.isFeatured
                            ? 'bg-[#efe5d4] text-[#5a3f23]'
                            : 'bg-[#f7f5f1] text-[#5f5a52] hover:text-[#161616]'
                        }`}
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          fill={rev.isFeatured ? 'currentColor' : 'none'}
                        />
                        {rev.isFeatured ? 'Featured' : 'Unmarked'}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickPatchReview(rev.id, {
                              isPublished: !rev.isPublished,
                            })
                          }
                          title={rev.isPublished ? 'Published' : 'Hidden'}
                          className={`p-2 rounded-lg cursor-pointer ${
                            rev.isPublished
                              ? 'bg-[#f7f5f1] text-[#161616]'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {rev.isPublished ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingReviewId(rev.id);
                            setReviewName(rev.reviewerName);
                            setReviewRole(rev.reviewerRole);
                            setReviewRating(rev.rating);
                            setReviewDateLabel(rev.reviewDateLabel);
                            setReviewContext(rev.propertyContext);
                            setReviewText(rev.reviewText);
                            setReviewFeatured(rev.isFeatured);
                          }}
                          title="Edit review"
                          className="p-2 rounded-lg bg-[#f7f5f1] hover:bg-[#ebe5da] text-[#161616] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDeleteReview(rev.id)}
                          title="Delete review"
                          className="p-2 rounded-lg bg-[#f7f5f1] hover:bg-red-50 text-[#5f5a52] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SITE, WHATSAPP & SEO CONFIGURATION */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-2xl border border-black/10 p-6 md:p-8 max-w-4xl space-y-6"
          >
            <div className="space-y-1 border-b border-black/10 pb-4">
              <p className="eyebrow-label">Central Editable Placeholders</p>
              <h2 className="font-display font-light text-2xl text-[#161616]">
                Brand Identity, <strong className="font-medium">WhatsApp &amp; Analytics</strong>
              </h2>
              <p className="text-xs text-[#5f5a52]">
                Updating the WhatsApp number or business details below immediately updates every
                header, footer, property page, and floating contact button across the website.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Business Name
                </label>
                <input
                  type="text"
                  required
                  value={settingsDraft.businessName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, businessName: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Tagline
                </label>
                <input
                  type="text"
                  value={settingsDraft.tagline}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, tagline: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Company Logo Image / SVG URL (Displayed Above Business Name)
                </label>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input
                    type="text"
                    placeholder="Leave empty for built-in crest, or upload/paste logo URL..."
                    value={settingsDraft.logoUrl}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value })
                    }
                    className="flex-1 px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                  <label className="btn-s sm cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    {uploadingAsset ? 'Uploading...' : 'Upload Logo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={(e) => uploadFiles(e.target.files, 'logo')}
                    />
                  </label>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Company Description
                </label>
                <textarea
                  rows={3}
                  value={settingsDraft.companyDescription}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, companyDescription: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#8f6a43] mb-1.5">
                  Central WhatsApp Number (digits only, e.g. 254700000000)
                </label>
                <input
                  type="text"
                  required
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-[#b8936a] bg-[#f1e8da]/40 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Telephone Number
                </label>
                <input
                  type="text"
                  value={settingsDraft.telephone}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, telephone: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Sales Email Address
                </label>
                <input
                  type="email"
                  value={settingsDraft.email}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, email: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Domain Name
                </label>
                <input
                  type="text"
                  value={settingsDraft.domainName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, domainName: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Head Office Address
                </label>
                <input
                  type="text"
                  value={settingsDraft.officeAddress}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, officeAddress: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  GA4 Measurement ID (Optional)
                </label>
                <input
                  type="text"
                  placeholder="G-XXXXXXXXXX"
                  value={settingsDraft.ga4Id}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, ga4Id: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Meta Pixel ID (Optional)
                </label>
                <input
                  type="text"
                  placeholder="123456789012345"
                  value={settingsDraft.metaPixelId}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, metaPixelId: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button type="submit" disabled={savingSettings} className="btn-p">
                {savingSettings ? 'Saving Configuration...' : 'Save Configuration'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ADD / EDIT PROPERTY MODAL */}
      {formModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setFormModalOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl bg-white rounded-[22px] p-6 md:p-8 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-4 border-b border-black/10 mb-6">
              <div>
                <p className="eyebrow-label">
                  {formState.id ? `Editing ${formState.refCode}` : 'New Property Listing'}
                </p>
                <h2 className="font-display font-light text-2xl text-[#161616]">
                  {formState.id ? 'Update Property Profile' : 'Publish Property Listing'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="w-9 h-9 rounded-full bg-[#f7f5f1] hover:bg-[#ebe5da] flex items-center justify-center cursor-pointer"
                aria-label="Close property editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProperty} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Property Ref *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(formState.id)}
                    value={formState.refCode}
                    onChange={(e) =>
                      setFormState({ ...formState, refCode: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Category
                  </label>
                  <select
                    value={formState.propertyCategory}
                    onChange={(e) =>
                      setFormState({ ...formState, propertyCategory: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  >
                    {PROPERTY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Sale or Rent
                  </label>
                  <select
                    value={formState.listingType}
                    onChange={(e) => {
                      const val = e.target.value as 'For Sale' | 'For Rent';
                      setFormState({
                        ...formState,
                        listingType: val,
                        pricePeriod: val === 'For Rent' && !formState.pricePeriod ? 'per month' : val === 'For Sale' ? '' : formState.pricePeriod,
                      });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  >
                    {LISTING_TYPES.map((lt) => (
                      <option key={lt} value={lt}>
                        {lt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Availability
                  </label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        status: e.target.value as
                          | 'Available'
                          | 'Under Offer'
                          | 'Reserved'
                          | 'Sold'
                          | 'Leased',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  >
                    {AVAILABILITY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Property Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                    placeholder="e.g. Contemporary Five-Bedroom Villa with Pool"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.location}
                    onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                    placeholder="e.g. Karen, Nairobi or Nyali, Mombasa"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Sub-Type
                  </label>
                  <select
                    value={formState.propertyType}
                    onChange={(e) =>
                      setFormState({ ...formState, propertyType: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  >
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Bedrooms (0 N/A)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={formState.bedrooms}
                    onChange={(e) =>
                      setFormState({ ...formState, bedrooms: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Bathrooms (0 N/A)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={formState.bathrooms}
                    onChange={(e) =>
                      setFormState({ ...formState, bathrooms: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Size (m² numeric)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formState.floorAreaSqm}
                    onChange={(e) =>
                      setFormState({ ...formState, floorAreaSqm: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Size Label
                  </label>
                  <input
                    type="text"
                    value={formState.areaDisplay}
                    onChange={(e) =>
                      setFormState({ ...formState, areaDisplay: e.target.value })
                    }
                    placeholder="e.g. 0.5 Acres"
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Price / Rent (KES) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    required
                    value={formState.priceKes}
                    onChange={(e) =>
                      setFormState({ ...formState, priceKes: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Price Period (for Rentals)
                  </label>
                  <input
                    type="text"
                    value={formState.pricePeriod}
                    onChange={(e) =>
                      setFormState({ ...formState, pricePeriod: e.target.value })
                    }
                    placeholder="e.g. per month (leave blank for Sale)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Precinct / Building (Optional)
                  </label>
                  <input
                    type="text"
                    value={formState.wing}
                    onChange={(e) => setFormState({ ...formState, wing: e.target.value })}
                    placeholder="e.g. Riverside Drive"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Property Description
                </label>
                <textarea
                  rows={3}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState({ ...formState, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Property Features (comma-separated)
                </label>
                <input
                  type="text"
                  value={formState.amenitiesText}
                  onChange={(e) =>
                    setFormState({ ...formState, amenitiesText: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm"
                />
              </div>

              {/* Gallery Upload & Reorder */}
              <div className="space-y-3 p-4 rounded-2xl bg-[#f7f5f1] border border-black/10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#161616]">
                      Property Photography Gallery
                    </p>
                    <p className="text-[11px] text-[#5f5a52]">
                      Upload multiple photos and reorder; first image acts as primary cover.
                    </p>
                  </div>
                  <label className="btn-s sm cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    <span>{uploadingAsset ? 'Uploading...' : 'Upload Images'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/svg+xml"
                      className="hidden"
                      disabled={uploadingAsset}
                      onChange={(e) => void uploadFiles(e.target.files, 'gallery')}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {formState.galleryImages.map((imgUrl, idx) => {
                    const isPrimary = formState.mainImage === imgUrl;
                    return (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className="flex items-center gap-3 p-2 rounded-xl bg-white border border-black/10"
                      >
                        <img
                          src={imgUrl}
                          alt={`Gallery ${idx + 1}`}
                          className="w-16 h-12 rounded-lg object-cover shrink-0 bg-[#ebe5da]"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="block text-[11px] font-display font-semibold uppercase tracking-[0.08em] text-[#8f6a43]">
                            {isPrimary ? 'Primary Cover' : `Photo ${idx + 1}`}
                          </span>
                          <span className="block text-[11px] text-[#5f5a52] truncate">
                            {imgUrl}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveGalleryImage(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded hover:bg-[#f7f5f1] disabled:opacity-30 cursor-pointer"
                            title="Move earlier"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveGalleryImage(idx, 1)}
                            disabled={idx === formState.galleryImages.length - 1}
                            className="p-1.5 rounded hover:bg-[#f7f5f1] disabled:opacity-30 cursor-pointer"
                            title="Move later"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          {!isPrimary && (
                            <button
                              type="button"
                              onClick={() => setPrimaryGalleryImage(imgUrl)}
                              className="p-1.5 rounded hover:bg-[#f1e8da] text-[#8f6a43] cursor-pointer"
                              title="Set as primary cover"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(imgUrl)}
                            className="p-1.5 rounded hover:bg-red-50 text-red-700 cursor-pointer"
                            title="Remove image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Property Videos (YouTube, Vimeo, or MP4 upload) */}
              <div className="space-y-3 p-4 rounded-2xl bg-[#f7f5f1] border border-black/10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#161616]">
                      Property Videos (Walkthroughs)
                    </p>
                    <p className="text-[11px] text-[#5f5a52]">
                      Paste a YouTube/Vimeo link or upload an MP4/WebM clip (up to 20MB).
                    </p>
                  </div>
                  <label className="btn-s sm cursor-pointer">
                    <span>Upload Video</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      disabled={uploadingAsset}
                      onChange={(e) => void uploadFiles(e.target.files, 'video')}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={newVideoUrl}
                    onChange={(e) => setNewVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or Vimeo / MP4 URL"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-black/15 bg-white text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newVideoUrl.trim();
                      if (!trimmed) return;
                      setFormState((prev) => ({
                        ...prev,
                        videoUrls: [...prev.videoUrls, trimmed],
                      }));
                      setNewVideoUrl('');
                    }}
                    className="btn-t sm"
                  >
                    Add Link
                  </button>
                </div>

                {formState.videoUrls.length > 0 && (
                  <ul className="space-y-1.5">
                    {formState.videoUrls.map((vUrl, idx) => (
                      <li
                        key={`${vUrl}-${idx}`}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white border border-black/10 text-xs"
                      >
                        <span className="truncate text-[#161616]">{vUrl}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setFormState((prev) => ({
                              ...prev,
                              videoUrls: prev.videoUrls.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-red-700 hover:underline shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Floor Plan Upload */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#f7f5f1] border border-black/10">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#161616]">
                    Floor Plan or Site Layout (Image or PDF)
                  </p>
                  <p className="text-[11px] text-[#5f5a52] truncate">
                    {formState.floorPlanUrl || 'Optional architectural layout asset'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {formState.floorPlanUrl && (
                    <button
                      type="button"
                      onClick={() => setFormState({ ...formState, floorPlanUrl: '' })}
                      className="btn-t sm"
                    >
                      Clear
                    </button>
                  )}
                  <label className="btn-s sm cursor-pointer">
                    <FileText className="w-4 h-4" />
                    <span>Upload Floor Plan</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/svg+xml,application/pdf"
                      className="hidden"
                      disabled={uploadingAsset}
                      onChange={(e) => void uploadFiles(e.target.files, 'floorplan')}
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-[#161616] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isFeatured}
                    onChange={(e) =>
                      setFormState({ ...formState, isFeatured: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#8f6a43]"
                  />
                  <span>Featured on Homepage</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-[#161616] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isNewDevelopment}
                    onChange={(e) =>
                      setFormState({ ...formState, isNewDevelopment: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#8f6a43]"
                  />
                  <span>Mark as New Development</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-[#161616] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isPublished}
                    onChange={(e) =>
                      setFormState({ ...formState, isPublished: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#8f6a43]"
                  />
                  <span>Published Publicly</span>
                </label>
              </div>

              <div className="pt-3 border-t border-black/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="btn-t sm"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingProperty} className="btn-p">
                  {savingProperty
                    ? 'Saving Listing...'
                    : formState.id
                      ? 'Save Property Updates'
                      : 'Publish Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
