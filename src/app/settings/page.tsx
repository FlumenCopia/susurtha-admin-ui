'use client';

import React, { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api-client';
import {
  Settings,
  Save,
  Globe,
  Share2,
  Search,
  CheckCircle2,
  Loader2,
  Image as ImageIcon,
  Sparkles,
  Eye,
} from 'lucide-react';
import { MediaInput } from '@/components/MediaInput';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'hero' | 'general' | 'social' | 'seo'>('hero');

  // Hero CMS Settings State (matches frontend HeroBanner)
  const [heroHeadline, setHeroHeadline] = useState('Susrutha Ayurveda');
  const [heroSubtitle, setHeroSubtitle] = useState(
    'Step into your personal sanctuary—where expert care meets serene ambience, guiding you toward both inner calm and outer radiance.'
  );
  const [heroBgImageUrl, setHeroBgImageUrl] = useState('/images/hero-courtyard-ayurveda-v2.webp');

  // General Hospital Info Settings (matches frontend Navbar & Footer)
  const [brandTitle, setBrandTitle] = useState('Susrutha Ayurveda');
  const [phone, setPhone] = useState('+91 96566 56736');
  const [email, setEmail] = useState('info@susruthaayurveda.com');

  // Social Media Links (matches frontend Footer active social channels)
  const [facebook, setFacebook] = useState('https://www.facebook.com/susruthaayurvedatvm');
  const [instagram, setInstagram] = useState('https://www.instagram.com/susruthaayurvedatvm/');
  const [youtube, setYoutube] = useState('https://youtube.com');

  // Global SEO Settings (matches RootLayout metadata)
  const [metaTitle, setMetaTitle] = useState('Susrutha Ayurveda | Panchakarma Hospital in Thiruvananthapuram');
  const [metaDescription, setMetaDescription] = useState(
    'Premium Ayurveda hospital care, Panchakarma treatments, specialist doctors, and wellness services in Kattakada and Kowdiar.'
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get('/settings');
      if (response.data?.data) {
        const data = response.data.data;
        if (data.HERO) {
          setHeroHeadline(data.HERO.headline || data.HERO.title || data.HERO.giantTitle || heroHeadline);
          setHeroSubtitle(data.HERO.subtitle || heroSubtitle);
          setHeroBgImageUrl(data.HERO.bgImageUrl || heroBgImageUrl);
        }
        if (data.GENERAL || data.GENERAL_SETTINGS) {
          const gen = data.GENERAL || data.GENERAL_SETTINGS;
          setBrandTitle(gen.brandTitle || gen.hospitalName || brandTitle);
          setPhone(gen.phone || gen.emergencyHotline || phone);
          setEmail(gen.email || gen.mainEmail || email);
        }
        if (data.SOCIAL) {
          setFacebook(data.SOCIAL.facebook || facebook);
          setInstagram(data.SOCIAL.instagram || instagram);
          setYoutube(data.SOCIAL.youtube || youtube);
        }
        if (data.SEO) {
          setMetaTitle(data.SEO.metaTitle || metaTitle);
          setMetaDescription(data.SEO.metaDescription || metaDescription);
        }
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);
    try {
      await apiClient.post('/settings', {
        HERO: {
          headline: heroHeadline,
          title: heroHeadline,
          giantTitle: heroHeadline,
          subtitle: heroSubtitle,
          bgImageUrl: heroBgImageUrl,
        },
        GENERAL: {
          brandTitle,
          hospitalName: brandTitle,
          phone,
          emergencyHotline: phone,
          email,
          mainEmail: email,
        },
        SOCIAL: { facebook, instagram, youtube },
        SEO: { metaTitle, metaDescription },
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err) {
      console.error('Error saving settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <Settings className="h-6 w-6 text-susrutha-brand" />
            Website CMS & Settings
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage Website Hero Banner, Hospital Contact Info, Active Social Channels, and Global SEO.
          </p>
        </div>
        <button
          type="submit"
          disabled={isSaving || isLoading}
          className="flex items-center justify-center gap-2 rounded-lg bg-susrutha-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-susrutha-brand-dark transition-all shadow-md disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{isSaving ? 'Saving Changes...' : 'Save Settings'}</span>
        </button>
      </div>

      {savedSuccess && (
        <div className="flex items-center space-x-2.5 rounded-lg bg-emerald-50 p-4 text-xs font-bold text-emerald-800 border border-emerald-200 shadow-sm">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0" />
          <span>Website content and settings successfully saved & synced across backend & patient platform!</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-700 space-x-6 text-sm font-medium overflow-x-auto bg-white dark:bg-slate-800 px-6 pt-3 rounded-xl border">
        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'hero' ? 'border-susrutha-brand text-susrutha-brand font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Hero Banner
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'general' ? 'border-susrutha-brand text-susrutha-brand font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Globe className="h-4 w-4" />
          Hospital Info & Contact
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('social')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'social' ? 'border-susrutha-brand text-susrutha-brand font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Share2 className="h-4 w-4" />
          Social Media Links
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('seo')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'seo' ? 'border-susrutha-brand text-susrutha-brand font-bold' : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Search className="h-4 w-4" />
          Global SEO
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
          <Loader2 className="h-8 w-8 text-susrutha-brand animate-spin mb-3" />
          <p className="text-sm font-medium text-slate-600">Loading settings from server...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: HERO SECTION CMS */}
          {activeTab === 'hero' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form Input Column */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-5">
                <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-susrutha-brand" />
                    Homepage Hero Banner Settings
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Customize the main giant title, subtitle tagline, and background image used on the website homepage.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Hero Giant Title</label>
                  <input
                    type="text"
                    value={heroHeadline}
                    onChange={(e) => setHeroHeadline(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900 font-semibold"
                    placeholder="e.g. Susrutha Ayurveda"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Displayed as the primary serif brand headline at the bottom of the hero banner.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subtitle / Sanctuary Tagline</label>
                  <textarea
                    rows={4}
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900"
                    placeholder="Describe sanctuary & hospital care..."
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Displayed in the subtitle text box in the hero section.</p>
                </div>

                {/* Background Image Upload & URL */}
                <MediaInput
                  label="Hero Cover Background Image"
                  value={heroBgImageUrl}
                  onChange={(url) => setHeroBgImageUrl(url)}
                  acceptType="image"
                />
              </div>

              {/* Live Preview Column (Ayora Hero Style) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-[#0d120f] text-white rounded-xl p-6 shadow-xl border border-slate-800 relative overflow-hidden min-h-[360px] flex flex-col justify-between">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 relative z-10">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Eye className="h-4 w-4" /> Live Website Hero Preview
                    </span>
                    <span className="text-[10px] bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded font-mono">Real UI Layout</span>
                  </div>

                  {heroBgImageUrl && (
                    <div
                      className="absolute inset-0 bg-cover bg-center opacity-40 z-0"
                      style={{ backgroundImage: `url(${heroBgImageUrl})` }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/40 to-black/85 z-[1]" />

                  {/* Top / Mid Subtitle */}
                  <div className="relative z-10 pt-6 max-w-sm">
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-light drop-shadow-md">
                      {heroSubtitle}
                    </p>
                  </div>

                  {/* Giant Serif Title at Bottom */}
                  <div className="relative z-10 pt-8 pb-2">
                    <h2 className="text-2xl sm:text-3xl font-serif tracking-wider uppercase text-white font-medium drop-shadow-lg">
                      {heroHeadline}
                    </h2>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HOSPITAL INFO & CONTACT */}
          {activeTab === 'general' && (
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-5 max-w-3xl">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Globe className="h-5 w-5 text-susrutha-brand" />
                  Hospital Contact Details
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Manage official hospital brand name, helpline phone, and email shown in the website header and footer.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Official Brand Title</label>
                  <input
                    type="text"
                    value={brandTitle}
                    onChange={(e) => setBrandTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Helpline Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Displayed in website header hotline link and footer contact row.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Official Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Displayed in website header and footer mailto link.</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SOCIAL MEDIA LINKS */}
          {activeTab === 'social' && (
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-5 max-w-3xl">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Share2 className="h-5 w-5 text-susrutha-brand" />
                  Social Media Links
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Manage official social channels linked in the website footer.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Facebook Page URL</label>
                  <input
                    type="text"
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900"
                    placeholder="https://www.facebook.com/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Instagram Profile URL</label>
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900"
                    placeholder="https://www.instagram.com/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">YouTube Channel URL</label>
                  <input
                    type="text"
                    value={youtube}
                    onChange={(e) => setYoutube(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900"
                    placeholder="https://youtube.com/..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GLOBAL SEO */}
          {activeTab === 'seo' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-5">
                <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Search className="h-5 w-5 text-susrutha-brand" />
                    Global Search Engine Optimization (SEO)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Manage the default website meta title and description indexed by search engines.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Default Meta Title</label>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Default Meta Description</label>
                  <textarea
                    rows={4}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-sm bg-slate-50 dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Google Snippet Live Preview */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Eye className="h-4 w-4 text-susrutha-brand" /> Google Search Preview
                    </span>
                  </div>

                  <div className="space-y-1 font-sans">
                    <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 truncate">
                      <span className="w-4 h-4 rounded-full bg-susrutha-brand/20 text-susrutha-brand font-bold text-[10px] flex items-center justify-center">
                        S
                      </span>
                      <span>https://susruthaayurveda.com</span>
                    </div>

                    <h4 className="text-base text-blue-800 dark:text-blue-400 hover:underline font-medium cursor-pointer leading-snug">
                      {metaTitle || 'Susrutha Ayurveda | Panchakarma Hospital in Thiruvananthapuram'}
                    </h4>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-normal line-clamp-3">
                      {metaDescription || 'Premium Ayurveda hospital care, Panchakarma treatments, specialist doctors, and wellness services in Kattakada and Kowdiar.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </form>
  );
}
