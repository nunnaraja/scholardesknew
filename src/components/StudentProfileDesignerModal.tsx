import React, { useState } from 'react';
import {
  StudentCustomFieldDefinition,
  StudentProfileFieldCategory,
  StudentProfileFieldType,
} from '../types';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Edit,
  Eye,
  FileText,
  IdCard,
  Info,
  Layers,
  ListPlus,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Table,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_STUDENT_PROFILE_FIELDS } from '../services/storage';

interface StudentProfileDesignerModalProps {
  isOpen: boolean;
  onClose: () => void;
  fields: StudentCustomFieldDefinition[];
  onSaveFields: (updatedFields: StudentCustomFieldDefinition[]) => void;
  currency?: string;
}

// Preset field suggestions for schools
const PRESET_TEMPLATES: Omit<StudentCustomFieldDefinition, 'id' | 'order'>[] = [
  {
    label: 'Aadhaar / National ID No',
    type: 'text',
    placeholder: 'e.g. 9845 1209 4432',
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
  },
  {
    label: 'Bus Route / Transport Stop',
    type: 'text',
    placeholder: 'e.g. Route 4 (Knowledge Park Stop)',
    category: 'Transport',
    required: false,
    enabled: true,
    showOnIdCard: true,
    showInTable: true,
  },
  {
    label: 'House / Sports Group',
    type: 'select',
    placeholder: 'Select House',
    options: ['Red Hawks', 'Blue Whales', 'Green Tigers', 'Gold Eagles'],
    category: 'Academic',
    required: false,
    enabled: true,
    showOnIdCard: true,
    showInTable: false,
  },
  {
    label: 'Mother Tongue',
    type: 'text',
    placeholder: 'e.g. Hindi, Telugu, Tamil, Marathi, English',
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
  },
  {
    label: 'Previous School Attended',
    type: 'text',
    placeholder: "e.g. St. Xavier's Convent School",
    category: 'Academic',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
  },
  {
    label: "Father's Occupation",
    type: 'text',
    placeholder: 'e.g. Civil Engineer, Govt Service, Business',
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
  },
  {
    label: 'Family Annual Income',
    type: 'text',
    placeholder: 'e.g. ₹5,00,000 - ₹8,00,000',
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
  },
  {
    label: 'Emergency Alternate Contact',
    type: 'text',
    placeholder: 'e.g. Uncle / +91 98765 00000',
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: true,
    showInTable: false,
  },
  {
    label: 'Medical Notes & Allergies',
    type: 'textarea',
    placeholder: 'e.g. Asthma inhaler required, peanut allergy',
    category: 'Health',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
  },
  {
    label: 'Caste / Social Category',
    type: 'select',
    placeholder: 'Select Category',
    options: ['General', 'OBC', 'SC', 'ST', 'EWS'],
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
  },
  {
    label: 'Transfer Certificate (TC) No',
    type: 'text',
    placeholder: 'e.g. TC-2025-9921',
    category: 'Academic',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
  },
];

export const StudentProfileDesignerModal: React.FC<StudentProfileDesignerModalProps> = ({
  isOpen,
  onClose,
  fields,
  onSaveFields,
}) => {
  const [fieldList, setFieldList] = useState<StudentCustomFieldDefinition[]>(() =>
    fields && fields.length > 0 ? fields : DEFAULT_STUDENT_PROFILE_FIELDS
  );

  const [activeTab, setActiveTab] = useState<'designer' | 'preview'>('designer');
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);

  // Form state for creating / editing field
  const [formLabel, setFormLabel] = useState('');
  const [formType, setFormType] = useState<StudentProfileFieldType>('text');
  const [formPlaceholder, setFormPlaceholder] = useState('');
  const [formOptionsInput, setFormOptionsInput] = useState('');
  const [formCategory, setFormCategory] = useState<StudentProfileFieldCategory>('Personal');
  const [formRequired, setFormRequired] = useState(false);
  const [formShowOnIdCard, setFormShowOnIdCard] = useState(false);
  const [formShowInTable, setFormShowInTable] = useState(false);
  const [formEnabled, setFormEnabled] = useState(true);

  // Status feedback toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  if (!isOpen) return null;

  // Reset form
  const resetForm = () => {
    setEditingFieldId(null);
    setFormLabel('');
    setFormType('text');
    setFormPlaceholder('');
    setFormOptionsInput('');
    setFormCategory('Personal');
    setFormRequired(false);
    setFormShowOnIdCard(false);
    setFormShowInTable(false);
    setFormEnabled(true);
  };

  // Start editing a field
  const handleStartEdit = (field: StudentCustomFieldDefinition) => {
    setEditingFieldId(field.id);
    setFormLabel(field.label);
    setFormType(field.type);
    setFormPlaceholder(field.placeholder || '');
    setFormOptionsInput((field.options || []).join(', '));
    setFormCategory(field.category || 'Personal');
    setFormRequired(Boolean(field.required));
    setFormShowOnIdCard(Boolean(field.showOnIdCard));
    setFormShowInTable(Boolean(field.showInTable));
    setFormEnabled(field.enabled);
  };

  // Add or Update field
  const handleSaveFieldForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLabel = formLabel.trim();
    if (!trimmedLabel) return;

    const parsedOptions =
      formType === 'select'
        ? formOptionsInput
            .split(',')
            .map((opt) => opt.trim())
            .filter(Boolean)
        : undefined;

    let updatedList: StudentCustomFieldDefinition[];

    if (editingFieldId) {
      // Update existing
      updatedList = fieldList.map((f) => {
        if (f.id === editingFieldId) {
          return {
            ...f,
            label: trimmedLabel,
            type: formType,
            placeholder: formPlaceholder.trim(),
            options: parsedOptions,
            category: formCategory,
            required: formRequired,
            showOnIdCard: formShowOnIdCard,
            showInTable: formShowInTable,
            enabled: formEnabled,
          };
        }
        return f;
      });
      showToast(`Updated "${trimmedLabel}" profile field`);
    } else {
      // Create new
      const idSlug = `field_${trimmedLabel
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')
        .slice(0, 20)}_${Date.now().toString().slice(-4)}`;

      const newField: StudentCustomFieldDefinition = {
        id: idSlug,
        label: trimmedLabel,
        type: formType,
        placeholder: formPlaceholder.trim(),
        options: parsedOptions,
        category: formCategory,
        required: formRequired,
        showOnIdCard: formShowOnIdCard,
        showInTable: formShowInTable,
        enabled: formEnabled,
        order: fieldList.length + 1,
      };

      updatedList = [...fieldList, newField];
      showToast(`Added new field "${trimmedLabel}"`);
    }

    setFieldList(updatedList);
    onSaveFields(updatedList);
    resetForm();
  };

  // Toggle field enabled/disabled
  const handleToggleEnabled = (id: string) => {
    const updated = fieldList.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f));
    setFieldList(updated);
    onSaveFields(updated);
  };

  // Delete field
  const handleDeleteField = (field: StudentCustomFieldDefinition) => {
    if (confirm(`Remove the field "${field.label}" from student profiles?\nExisting student records will preserve their data, but this field will no longer appear on admission forms.`)) {
      const updated = fieldList.filter((f) => f.id !== field.id);
      setFieldList(updated);
      onSaveFields(updated);
      if (editingFieldId === field.id) resetForm();
      showToast(`Removed field "${field.label}"`);
    }
  };

  // Reorder field
  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= fieldList.length) return;

    const copy = [...fieldList];
    const item = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = item;

    // reassign order
    const ordered = copy.map((f, i) => ({ ...f, order: i + 1 }));
    setFieldList(ordered);
    onSaveFields(ordered);
  };

  // Quick-Add preset
  const handleAddPreset = (preset: typeof PRESET_TEMPLATES[0]) => {
    const existing = fieldList.find(
      (f) => f.label.toLowerCase() === preset.label.toLowerCase()
    );
    if (existing) {
      if (!existing.enabled) {
        handleToggleEnabled(existing.id);
        showToast(`Re-enabled existing field "${preset.label}"`);
      } else {
        showToast(`"${preset.label}" is already active`);
      }
      return;
    }

    const idSlug = `field_${preset.label
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 20)}_${Date.now().toString().slice(-4)}`;

    const newField: StudentCustomFieldDefinition = {
      ...preset,
      id: idSlug,
      order: fieldList.length + 1,
    };

    const updated = [...fieldList, newField];
    setFieldList(updated);
    onSaveFields(updated);
    showToast(`Added preset "${preset.label}"`);
  };

  // Reset to default institutional fields
  const handleResetDefaults = () => {
    if (confirm('Reset custom fields to default recommended school profile attributes?')) {
      setFieldList(DEFAULT_STUDENT_PROFILE_FIELDS);
      onSaveFields(DEFAULT_STUDENT_PROFILE_FIELDS);
      resetForm();
      showToast('Reset to default school profile fields');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-850/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30 shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base tracking-tight truncate">
                  Student Profile Design & Field Customizer
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {fieldList.filter((f) => f.enabled).length} Active Fields
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Design custom text, number, date, and dropdown fields to match your school's admission requirements
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Tab Toggle */}
            <div className="flex items-center p-1 bg-slate-950 border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('designer')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === 'designer'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Field Builder</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === 'preview'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Live Form Preview</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition"
              title="Close designer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toast Banner */}
        {toastMessage && (
          <div className="bg-emerald-600 text-white px-6 py-2 text-xs font-medium flex items-center justify-between animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>{toastMessage}</span>
            </div>
            <button onClick={() => setToastMessage(null)} className="text-emerald-200 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {activeTab === 'designer' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form to Add / Edit Field (5 cols) */}
              <div className="lg:col-span-5 bg-slate-850/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    {editingFieldId ? (
                      <>
                        <Edit className="w-4 h-4 text-amber-400" />
                        <span>Edit Profile Field</span>
                      </>
                    ) : (
                      <>
                        <ListPlus className="w-4 h-4 text-indigo-400" />
                        <span>Add New Profile Field</span>
                      </>
                    )}
                  </h4>
                  {editingFieldId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveFieldForm} className="space-y-3.5">
                  {/* Field Label */}
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Field Label / Title *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Previous School, Bus Route, Aadhaar No"
                      value={formLabel}
                      onChange={(e) => setFormLabel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      The prompt text that appears on student admission and profile screens
                    </p>
                  </div>

                  {/* Field Type & Category */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">
                        Input Type *
                      </label>
                      <select
                        value={formType}
                        onChange={(e) => setFormType(e.target.value as StudentProfileFieldType)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="text">Single-line Text</option>
                        <option value="number">Numeric Number</option>
                        <option value="date">Date Picker</option>
                        <option value="select">Dropdown Menu</option>
                        <option value="textarea">Multiline Paragraph</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">
                        Category Section
                      </label>
                      <select
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value as StudentProfileFieldCategory)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="Personal">Personal Details</option>
                        <option value="Academic">Academic History</option>
                        <option value="Transport">Transport & Route</option>
                        <option value="Health">Health & Medical</option>
                        <option value="Custom">Institutional Custom</option>
                      </select>
                    </div>
                  </div>

                  {/* Dropdown Options (when type === 'select') */}
                  {formType === 'select' && (
                    <div className="p-3 rounded-xl bg-slate-900/90 border border-indigo-900/40 space-y-1 animate-in fade-in">
                      <label className="block text-indigo-300 font-semibold text-[11px]">
                        Dropdown Menu Options (Comma-separated) *
                      </label>
                      <input
                        type="text"
                        placeholder="Red House, Blue House, Green House, Gold House"
                        value={formOptionsInput}
                        onChange={(e) => setFormOptionsInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none text-xs"
                      />
                      <p className="text-[10px] text-slate-400">
                        Enter choices separated by commas. Users will select one during student admission.
                      </p>
                    </div>
                  )}

                  {/* Placeholder hint */}
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Input Placeholder / Hint (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Enter 12-digit UID or Route name"
                      value={formPlaceholder}
                      onChange={(e) => setFormPlaceholder(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Checkbox Options */}
                  <div className="pt-2 space-y-2 border-t border-slate-800">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formRequired}
                        onChange={(e) => setFormRequired(e.target.checked)}
                        className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-slate-300 font-medium">Mandatory field (Required to admit student)</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formShowOnIdCard}
                        onChange={(e) => setFormShowOnIdCard(e.target.checked)}
                        className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-slate-300 font-medium">Show on Printable Student ID Card</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formShowInTable}
                        onChange={(e) => setFormShowInTable(e.target.checked)}
                        className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-slate-300 font-medium">Display column in Students Directory table</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formEnabled}
                        onChange={(e) => setFormEnabled(e.target.checked)}
                        className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-slate-300 font-medium">Field is Active & Visible</span>
                    </label>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-950/50 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                    >
                      {editingFieldId ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Save Changes to Field</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Add Field to Student Profile</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Quick Add Presets Section */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-300 text-[11px] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>One-Click Common Presets</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleResetDefaults}
                      title="Reset to default template"
                      className="text-[10px] text-slate-500 hover:text-slate-300 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Defaults</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_TEMPLATES.map((preset) => {
                      const isAdded = fieldList.some(
                        (f) => f.label.toLowerCase() === preset.label.toLowerCase()
                      );
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleAddPreset(preset)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border transition cursor-pointer flex items-center gap-1 ${
                            isAdded
                              ? 'bg-indigo-950/60 text-indigo-300 border-indigo-800/60'
                              : 'bg-slate-900 text-slate-400 border-slate-700/80 hover:text-white hover:border-slate-600 hover:bg-slate-800'
                          }`}
                        >
                          <span>{preset.label}</span>
                          {isAdded ? (
                            <Check className="w-2.5 h-2.5 text-indigo-400" />
                          ) : (
                            <Plus className="w-2.5 h-2.5 text-slate-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Existing Fields List with Ordering & Controls (7 cols) */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm flex items-center gap-2">
                      <Layers className="w-4 h-4 text-purple-400" />
                      <span>Configured Profile Fields ({fieldList.length})</span>
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Reorder, toggle, or edit how these fields appear on student records
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Drag/Move arrows to reorder
                  </span>
                </div>

                {fieldList.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-850/60 border border-slate-800 text-center space-y-2">
                    <p className="text-slate-400 text-xs">No custom profile fields defined yet.</p>
                    <button
                      type="button"
                      onClick={handleResetDefaults}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold text-xs"
                    >
                      Load Recommended Default Fields
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
                    {fieldList.map((field, idx) => {
                      const isEditing = editingFieldId === field.id;
                      return (
                        <div
                          key={field.id}
                          className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                            isEditing
                              ? 'bg-indigo-950/40 border-indigo-500 shadow-lg shadow-indigo-950/40'
                              : field.enabled
                              ? 'bg-slate-850 border-slate-800 hover:border-slate-700'
                              : 'bg-slate-900/40 border-slate-800/60 opacity-60'
                          }`}
                        >
                          {/* Order controls */}
                          <div className="flex flex-col items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMove(idx, 'up')}
                              className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400 hover:bg-slate-800"
                              title="Move up"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-[9px] font-mono text-slate-500 font-bold">
                              {idx + 1}
                            </span>
                            <button
                              type="button"
                              disabled={idx === fieldList.length - 1}
                              onClick={() => handleMove(idx, 'down')}
                              className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400 hover:bg-slate-800"
                              title="Move down"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Field details */}
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white text-xs truncate">
                                {field.label}
                              </span>

                              {/* Type badge */}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-semibold uppercase ${
                                  field.type === 'text'
                                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                    : field.type === 'number'
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                    : field.type === 'date'
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                    : field.type === 'select'
                                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                    : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                }`}
                              >
                                {field.type}
                              </span>

                              {/* Category badge */}
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[9px]">
                                {field.category || 'General'}
                              </span>

                              {field.required && (
                                <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 text-[9px] font-semibold border border-rose-500/30">
                                  Required
                                </span>
                              )}

                              {field.showOnIdCard && (
                                <span className="flex items-center gap-1 px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] border border-amber-500/30">
                                  <IdCard className="w-2.5 h-2.5" />
                                  <span>ID Card</span>
                                </span>
                              )}

                              {field.showInTable && (
                                <span className="flex items-center gap-1 px-1.5 py-0.2 rounded bg-teal-500/20 text-teal-300 text-[9px] border border-teal-500/30">
                                  <Table className="w-2.5 h-2.5" />
                                  <span>Table</span>
                                </span>
                              )}
                            </div>

                            {/* Placeholder / Options hint */}
                            <div className="text-[11px] text-slate-400 truncate">
                              {field.placeholder && (
                                <span className="italic">Hint: "{field.placeholder}"</span>
                              )}
                              {field.type === 'select' && field.options && (
                                <span className="ml-2 text-indigo-300">
                                  Choices: {field.options.join(', ')}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Enable/Disable toggle */}
                            <button
                              type="button"
                              onClick={() => handleToggleEnabled(field.id)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                                field.enabled
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                              }`}
                              title={field.enabled ? 'Disable field' : 'Enable field'}
                            >
                              {field.enabled ? 'Active' : 'Disabled'}
                            </button>

                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => handleStartEdit(field)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                              title="Edit field settings"
                            >
                              <Edit className="w-3.5 h-3.5 text-amber-400" />
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => handleDeleteField(field)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                              title="Delete field"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Live Form Preview Tab */
            <div className="space-y-4 max-w-2xl mx-auto">
              <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-800/40 flex items-start gap-3">
                <Info className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                <div className="text-xs text-indigo-200">
                  <strong>Live Student Admission Form Preview:</strong> This preview renders all active custom fields exactly as staff and administrators see them when admitting or updating a student. You can test filling them below.
                </div>
              </div>

              {/* Mock Student Admission Form Preview */}
              <div className="p-6 rounded-3xl bg-slate-850 border border-slate-800 space-y-5 shadow-xl">
                <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
                  <div>
                    <h5 className="font-bold text-white text-sm">Admit New Student (Preview)</h5>
                    <p className="text-[11px] text-slate-400">Section 2: Custom Profile Requirements</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600/20 text-blue-300 font-mono">
                    Interactive Test
                  </span>
                </div>

                {/* Render All Enabled Fields */}
                <div className="space-y-4">
                  {fieldList.filter((f) => f.enabled).length === 0 ? (
                    <div className="text-center py-6 text-slate-500 text-xs">
                      No custom fields are currently enabled. Switch back to Field Builder to add or enable fields.
                    </div>
                  ) : (
                    fieldList
                      .filter((f) => f.enabled)
                      .map((field) => (
                        <div key={field.id} className="space-y-1">
                          <label className="block text-slate-300 font-semibold text-xs flex items-center justify-between">
                            <span>
                              {field.label} {field.required && <span className="text-rose-400">*</span>}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {field.category} • {field.type}
                            </span>
                          </label>

                          {field.type === 'text' && (
                            <input
                              type="text"
                              placeholder={field.placeholder || `Enter ${field.label}`}
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-600 focus:border-indigo-500 focus:outline-none text-xs"
                            />
                          )}

                          {field.type === 'number' && (
                            <input
                              type="number"
                              placeholder={field.placeholder || `Enter ${field.label}`}
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-600 focus:border-indigo-500 focus:outline-none text-xs"
                            />
                          )}

                          {field.type === 'date' && (
                            <input
                              type="date"
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-indigo-500 focus:outline-none text-xs"
                            />
                          )}

                          {field.type === 'select' && (
                            <select className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-indigo-500 focus:outline-none text-xs">
                              <option value="">{field.placeholder || `-- Select ${field.label} --`}</option>
                              {(field.options || []).map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          )}

                          {field.type === 'textarea' && (
                            <textarea
                              rows={2}
                              placeholder={field.placeholder || `Enter ${field.label}`}
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-600 focus:border-indigo-500 focus:outline-none text-xs"
                            />
                          )}
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-850/80 flex items-center justify-between">
          <p className="text-[11px] text-slate-400">
            Changes are saved instantly to local browser database. All custom fields are exportable to CSV and printable on ID cards.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer"
          >
            Done & Return to Students
          </button>
        </div>
      </div>
    </div>
  );
};
