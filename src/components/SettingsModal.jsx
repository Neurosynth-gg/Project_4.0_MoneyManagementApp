import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  Trash2,
  User,
  Sun,
  Moon,
  Sparkles,
  Check,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { CURRENCIES } from '../constants/finance';
import { compressProfileImage } from '../services/storage';
import { ModalShell, SpringButton } from './MotionPrimitives';

function getInitials(name) {
  const parts = String(name || 'M')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function SettingsForm({
  settings,
  onUpdateSettings,
  onResetDemo,
  onClearAllToZero,
  onClose,
  onSaved,
}) {
  const [displayName, setDisplayName] = useState(settings.displayName || 'Personal Account');
  const [profileTitle, setProfileTitle] = useState(
    settings.profileTitle || 'Minimalist Personal Finance'
  );
  const [profilePhoto, setProfilePhoto] = useState(settings.profilePhoto || '');
  const [photoError, setPhotoError] = useState('');
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [confirmClearZero, setConfirmClearZero] = useState(false);
  const fileInputRef = useRef(null);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setProcessingPhoto(true);
    try {
      const dataUrl = await compressProfileImage(file);
      setProfilePhoto(dataUrl);
      onUpdateSettings({
        ...settings,
        displayName: displayName.trim() || 'Personal Account',
        profileTitle: profileTitle.trim() || 'Minimalist Personal Finance',
        profilePhoto: dataUrl,
      });
    } catch (err) {
      setPhotoError(err.message || 'Failed to load profile photo.');
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = () => {
    setProfilePhoto('');
    setPhotoError('');
    onUpdateSettings({ ...settings, profilePhoto: '' });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    onUpdateSettings({
      ...settings,
      displayName: displayName.trim() || 'Personal Account',
      profileTitle: profileTitle.trim() || 'Minimalist Personal Finance',
      profilePhoto,
    });
    if (onSaved) onSaved('Profile & preferences saved.');
    onClose();
  };

  return (
    <form onSubmit={handleSaveProfile} className="space-y-6">
      {/* Profile Photo & Identity */}
      <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-gray-50 dark:bg-[#111111] border border-gray-200/80 dark:border-neutral-800">
        <div className="relative shrink-0">
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="w-20 h-20 rounded-full overflow-hidden bg-gray-900 dark:bg-white text-white dark:text-black flex items-center justify-center text-xl font-bold border-2 border-white dark:border-neutral-800 shadow-sm"
          >
            {profilePhoto ? (
              <img
                src={profilePhoto}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getInitials(displayName)}</span>
            )}
          </motion.div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => fileInputRef.current?.click()}
            disabled={processingPhoto}
            title="Upload profile photo"
            className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-gray-900 dark:bg-white text-white dark:text-black border-2 border-white dark:border-[#111111] flex items-center justify-center shadow-md cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
          </motion.button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
        </div>

        <div className="flex-1 w-full text-center sm:text-left space-y-2">
          <div>
            <h4 className="text-xs font-semibold text-gray-900 dark:text-neutral-100 uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1.5">
              <User className="w-3.5 h-3.5" />
              Profile Photo
            </h4>
            <p className="text-[11px] text-gray-500 dark:text-neutral-400 mt-0.5">
              Upload a square or portrait photo (PNG, JPG, WEBP). Automatically optimized locally.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <SpringButton
              variant="secondary"
              className="px-3 py-1.5 text-xs"
              disabled={processingPhoto}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="w-3.5 h-3.5" />
              {processingPhoto ? 'Processing...' : profilePhoto ? 'Change Photo' : 'Upload Photo'}
            </SpringButton>

            {profilePhoto && (
              <SpringButton
                variant="danger"
                className="px-3 py-1.5 text-xs"
                onClick={handleRemovePhoto}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </SpringButton>
            )}
          </div>

          {photoError && (
            <div className="flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{photoError}</span>
            </div>
          )}
        </div>
      </div>

      {/* Name & Subtitle Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            Display Name
          </label>
          <input
            type="text"
            maxLength={40}
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g., Reno Febriansyah"
            className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-neutral-300 mb-1.5">
            Subtitle / Workspace Label
          </label>
          <input
            type="text"
            maxLength={50}
            value={profileTitle}
            onChange={(e) => setProfileTitle(e.target.value)}
            placeholder="e.g., Personal Finance"
            className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-neutral-800 rounded-xl text-gray-900 dark:text-neutral-100 focus:outline-none focus:bg-white dark:focus:bg-[#0A0A0A] focus:border-gray-900 dark:focus:border-white transition-colors"
          />
        </div>
      </div>

      {/* Theme & Currency */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-gray-100 dark:border-neutral-800">
        <div>
          <label className="block text-xs font-semibold text-gray-800 dark:text-neutral-200 uppercase tracking-wider mb-2">
            Appearance Theme
          </label>
          <div className="flex gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-xl border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                settings.theme !== 'dark'
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-[#111111] text-neutral-300 border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Minimalist Light
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-xl border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                settings.theme === 'dark'
                  ? 'bg-white text-black border-white'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Pure Black (#000)
            </motion.button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-800 dark:text-neutral-200 uppercase tracking-wider mb-2">
            Display Currency
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CURRENCIES.map((cur) => (
              <motion.button
                key={cur.code}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => onUpdateSettings({ ...settings, currency: cur.code })}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                  settings.currency === cur.code
                    ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-black dark:border-white'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-[#111111] dark:text-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700'
                }`}
              >
                {cur.label}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#111111] border border-gray-200/80 dark:border-neutral-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-gray-900 dark:text-neutral-100">
              Data &amp; Reset Options
            </div>
            <p className="text-[11px] text-gray-500 dark:text-neutral-400">
              Clear all records to start from 0, or load sample demo transactions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!confirmClearZero && (
              <SpringButton
                variant="danger"
                className="px-3 py-1.5 text-xs"
                onClick={() => setConfirmClearZero(true)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear All Data (Set to 0)
              </SpringButton>
            )}

            <SpringButton variant="ghost" className="px-3 py-1.5 text-xs" onClick={onResetDemo}>
              <Sparkles className="w-3.5 h-3.5" />
              Load Demo Data
            </SpringButton>
          </div>
        </div>

        {confirmClearZero && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-rose-800 dark:text-rose-200">
              Erase all transactions &amp; monthly needs and set all balances to 0?
            </span>
            <div className="flex items-center gap-2">
              <SpringButton
                variant="secondary"
                className="px-3 py-1.5 text-xs"
                onClick={() => setConfirmClearZero(false)}
              >
                Cancel
              </SpringButton>
              <button
                type="button"
                onClick={() => {
                  setConfirmClearZero(false);
                  onUpdateSettings({
                    ...settings,
                    displayName: displayName.trim() || 'Personal Account',
                    profileTitle: profileTitle.trim() || 'Minimalist Personal Finance',
                    profilePhoto,
                  });
                  onClearAllToZero();
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
              >
                Yes, Clear &amp; Reset to 0
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-neutral-800">
        <SpringButton variant="secondary" className="px-4 py-2 text-xs" onClick={onClose}>
          Cancel
        </SpringButton>
        <SpringButton type="submit" variant="primary" className="px-4 py-2 text-xs">
          <Check className="w-3.5 h-3.5" />
          Save Profile
        </SpringButton>
      </div>
    </form>
  );
}

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onResetDemo,
  onClearAllToZero,
  onSaved,
}) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Profile & Preferences"
      subtitle="Customize your name, profile photo, theme (#000000 dark mode), and currency"
      maxWidth="max-w-xl"
    >
      <SettingsForm
        key={`${open}-${settings.displayName}-${settings.profilePhoto?.length || 0}`}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
        onResetDemo={onResetDemo}
        onClearAllToZero={onClearAllToZero}
        onClose={onClose}
        onSaved={onSaved}
      />
    </ModalShell>
  );
}
