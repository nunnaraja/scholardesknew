import React, { useState } from 'react';
import { SchoolDatabase, StaffMember } from '../types';
import { Edit, Mail, Phone, PlusCircle, Search, Trash2, Users, X } from 'lucide-react';

interface StaffViewProps {
  db: SchoolDatabase;
  onSaveStaff: (member: StaffMember) => void;
  onDeleteStaff: (id: string) => void;
}

export const StaffView: React.FC<StaffViewProps> = ({
  db,
  onSaveStaff,
  onDeleteStaff,
}) => {
  const { staff, settings } = db;
  const [searchTerm, setSearchTerm] = useState('');
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [formData, setFormData] = useState<Partial<StaffMember>>({
    name: '',
    employeeId: '',
    role: 'Teacher',
    assignedClass: 'Grade 10-A',
    subjects: ['Mathematics'],
    phone: '',
    email: '',
    qualification: '',
    joinDate: new Date().toISOString().split('T')[0],
    salary: 4500,
    status: 'Active',
  });

  const filteredStaff = staff.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.subjects.some((sub) => sub.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleOpenCreate = () => {
    setFormData({
      id: `stf-${Date.now()}`,
      employeeId: `EMP-T-${String(staff.length + 1).padStart(2, '0')}`,
      name: '',
      role: 'Senior Subject Teacher',
      assignedClass: 'Grade 10-A',
      subjects: ['General Science'],
      phone: '+91 98765 ',
      email: '@vidyabharati.edu.in',
      qualification: 'B.Sc., B.Ed.',
      joinDate: new Date().toISOString().split('T')[0],
      salary: 50000,
      status: 'Active',
    });
    setModalMode('create');
  };

  const handleOpenEdit = (member: StaffMember) => {
    setFormData({ ...member });
    setModalMode('edit');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.role) return;

    const toSave: StaffMember = {
      id: formData.id || `stf-${Date.now()}`,
      employeeId: formData.employeeId || `EMP-${Date.now()}`,
      name: formData.name || '',
      role: formData.role || '',
      assignedClass: formData.assignedClass || undefined,
      subjects: Array.isArray(formData.subjects) ? formData.subjects : ['General'],
      phone: formData.phone || '',
      email: formData.email || '',
      qualification: formData.qualification || '',
      joinDate: formData.joinDate || new Date().toISOString().split('T')[0],
      salary: Number(formData.salary) || 4000,
      status: (formData.status as 'Active' | 'On Leave') || 'Active',
    };

    onSaveStaff(toSave);
    setModalMode(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            Faculty & School Staff Directory
          </h2>
          <p className="text-xs text-slate-400">
            {staff.length} staff members on record in local database
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/30 transition active:scale-95"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Faculty Member</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-3.5 rounded-xl bg-slate-850 border border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search faculty by name, department, role, or subject taught..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Staff Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStaff.map((member) => (
          <div
            key={member.id}
            className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-bold text-sm">
                    {member.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">{member.name}</h4>
                    <span className="text-[11px] text-indigo-400 font-medium">{member.role}</span>
                  </div>
                </div>

                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                    member.status === 'Active'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  }`}
                >
                  {member.status}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800 space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Employee ID:</span>
                  <span className="font-mono text-slate-300 font-semibold">{member.employeeId}</span>
                </div>
                {member.assignedClass && (
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Class In-Charge:</span>
                    <span className="font-semibold text-blue-400">{member.assignedClass}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Qualification:</span>
                  <span className="text-slate-300">{member.qualification}</span>
                </div>
                <div className="pt-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">
                    Subjects Taught:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {member.subjects.map((sub, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-medium"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
              <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-500" />
                <span>{member.phone}</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenEdit(member)}
                  className="p-1 rounded hover:bg-slate-750 text-slate-400 hover:text-white"
                  title="Edit Teacher"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Remove ${member.name} from staff list?`)) {
                      onDeleteStaff(member.id);
                    }
                  }}
                  className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Add or Edit Faculty */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-400" />
                {modalMode === 'create' ? 'Add Faculty Member' : 'Edit Staff Member'}
              </h3>
              <button
                onClick={() => setModalMode(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Employee ID *</label>
                  <input
                    type="text"
                    required
                    value={formData.employeeId || ''}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Jane Smith"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Role / Designation *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mathematics Teacher"
                    value={formData.role || ''}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Assigned Class Teacher</label>
                  <input
                    type="text"
                    placeholder="e.g. Grade 10-A (Optional)"
                    value={formData.assignedClass || ''}
                    onChange={(e) => setFormData({ ...formData, assignedClass: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98765 00000"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Email Address</label>
                  <input
                    type="email"
                    placeholder="teacher@school.edu"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Qualification</label>
                <input
                  type="text"
                  placeholder="e.g. M.Sc. Physics, B.Ed."
                  value={formData.qualification || ''}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Subjects (Comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mathematics, Algebra, Geometry"
                  value={formData.subjects?.join(', ') || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      subjects: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-900/30"
                >
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
