import React, { useState } from 'react';
import { SchoolDatabase, TimetableSlot } from '../types';
import { Clock, Edit, PlusCircle, Printer, X } from 'lucide-react';

interface TimetableViewProps {
  db: SchoolDatabase;
  onUpdateTimetable: (slots: TimetableSlot[]) => void;
}

const DAYS: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday')[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

const PERIOD_TIMES = [
  { period: 1, time: '08:30 - 09:15' },
  { period: 2, time: '09:15 - 10:00' },
  { period: 3, time: '10:15 - 11:00' },
  { period: 4, time: '11:00 - 11:45' },
  { period: 5, time: '12:30 - 01:15' },
  { period: 6, time: '01:15 - 02:00' },
];

export const TimetableView: React.FC<TimetableViewProps> = ({
  db,
  onUpdateTimetable,
}) => {
  const { timetable, settings } = db;

  const classesList = React.useMemo(() => {
    if (db.classes && db.classes.length > 0) {
      return db.classes.map((c) => c.name);
    }
    return ['Grade 10', 'Grade 9', 'Grade 8', 'Grade 5'];
  }, [db.classes]);

  const [selectedClass, setSelectedClass] = useState('Grade 10');

  const sectionsList = React.useMemo(() => {
    if (db.classes && db.classes.length > 0) {
      const cls = db.classes.find((c) => c.name === selectedClass);
      if (cls && cls.sections.length > 0) return cls.sections;
    }
    return ['A', 'B', 'C'];
  }, [db.classes, selectedClass]);

  const [selectedSection, setSelectedSection] = useState('A');
  const [editingSlot, setEditingSlot] = useState<Partial<TimetableSlot> | null>(null);

  // Filter slots for chosen class
  const classSlots = timetable.filter(
    (t) => t.classGrade === selectedClass && t.section === selectedSection
  );

  const getSlot = (day: string, period: number) => {
    return classSlots.find((s) => s.day === day && s.period === period);
  };

  const handleOpenEditSlot = (day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday', period: number) => {
    const existing = getSlot(day, period);
    const time = PERIOD_TIMES.find((p) => p.period === period)?.time || '08:30 - 09:15';

    if (existing) {
      setEditingSlot({ ...existing });
    } else {
      setEditingSlot({
        id: `tt-${Date.now()}`,
        classGrade: selectedClass,
        section: selectedSection,
        day,
        period,
        time,
        subject: 'Mathematics',
        teacherName: 'Prof. Jonathan Reed',
        room: 'Room 301',
      });
    }
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot || !editingSlot.subject) return;

    let updated = [...timetable];
    const existingIdx = updated.findIndex(
      (t) =>
        t.classGrade === selectedClass &&
        t.section === selectedSection &&
        t.day === editingSlot.day &&
        t.period === editingSlot.period
    );

    const slotToSave: TimetableSlot = {
      id: editingSlot.id || `tt-${Date.now()}`,
      classGrade: selectedClass,
      section: selectedSection,
      day: editingSlot.day as any,
      period: Number(editingSlot.period),
      time: editingSlot.time || '08:30 - 09:15',
      subject: editingSlot.subject || '',
      teacherName: editingSlot.teacherName || '',
      room: editingSlot.room || 'Room 101',
    };

    if (existingIdx >= 0) {
      updated[existingIdx] = slotToSave;
    } else {
      updated.push(slotToSave);
    }

    onUpdateTimetable(updated);
    setEditingSlot(null);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-400" />
            Class Schedule & Timetable
          </h2>
          <p className="text-xs text-slate-400">
            Weekly academic schedule and period allotments
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Class Select */}
          <div className="flex items-center gap-2 bg-slate-850 border border-slate-800 p-1.5 rounded-lg">
            <span className="text-xs text-slate-400 font-medium">Class:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-white rounded px-2 py-1 text-xs focus:outline-none"
            >
              {classesList.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <span className="text-xs text-slate-400 font-medium ml-2">Sec:</span>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-white rounded px-2 py-1 text-xs focus:outline-none"
            >
              {sectionsList.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Timetable</span>
          </button>
        </div>
      </div>

      {/* Timetable Weekly Matrix */}
      <div className="bg-slate-850 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-3 w-28 border-r border-slate-800">Day / Period</th>
                {PERIOD_TIMES.map((p) => (
                  <th key={p.period} className="py-3 px-3 border-r border-slate-800 text-center">
                    <div>Period {p.period}</div>
                    <div className="text-[10px] text-slate-500 font-mono font-normal">
                      {p.time}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {DAYS.map((day) => (
                <tr key={day} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-3 font-bold text-white bg-slate-900/60 border-r border-slate-800">
                    {day}
                  </td>
                  {PERIOD_TIMES.map((p) => {
                    const slot = getSlot(day, p.period);
                    return (
                      <td
                        key={p.period}
                        onClick={() => handleOpenEditSlot(day, p.period)}
                        className="py-2.5 px-2.5 border-r border-slate-800/60 align-top cursor-pointer hover:bg-blue-600/10 transition group relative"
                      >
                        {slot ? (
                          <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 group-hover:border-blue-500/40 transition">
                            <div className="font-bold text-slate-200 text-xs truncate">
                              {slot.subject}
                            </div>
                            <div className="text-[10px] text-indigo-400 truncate mt-0.5">
                              {slot.teacherName}
                            </div>
                            <div className="text-[9px] text-slate-500 mt-0.5 font-mono">
                              📍 {slot.room}
                            </div>
                          </div>
                        ) : (
                          <div className="h-14 rounded-lg border border-dashed border-slate-800 flex items-center justify-center text-slate-600 group-hover:text-blue-400 text-[10px]">
                            + Assign
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Slot Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm">
                Edit Schedule: {editingSlot.day} (Period {editingSlot.period})
              </h3>
              <button
                onClick={() => setEditingSlot(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Subject Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mathematics, Physics, English"
                  value={editingSlot.subject || ''}
                  onChange={(e) => setEditingSlot({ ...editingSlot, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Instructor / Teacher *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prof. Jonathan Reed"
                  value={editingSlot.teacherName || ''}
                  onChange={(e) => setEditingSlot({ ...editingSlot, teacherName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Classroom / Lab</label>
                  <input
                    type="text"
                    placeholder="e.g. Room 301, Lab 2"
                    value={editingSlot.room || ''}
                    onChange={(e) => setEditingSlot({ ...editingSlot, room: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Time Interval</label>
                  <input
                    type="text"
                    value={editingSlot.time || ''}
                    onChange={(e) => setEditingSlot({ ...editingSlot, time: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-900/30"
                >
                  Save Schedule Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
