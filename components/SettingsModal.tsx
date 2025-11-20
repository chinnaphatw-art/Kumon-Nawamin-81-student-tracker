import React, { useState, useEffect } from 'react';
import { GAS_SCRIPT_TEMPLATE } from '../services/sheets';
import { SheetIcon } from './Icons';
import { Student, Teacher } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUrl: string;
  students: Student[];
  teachers: Teacher[];
  onSave: (url: string, students: Student[], teachers: Teacher[]) => void;
}

type Tab = 'general' | 'students' | 'teachers';

const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, onClose, currentUrl, students, teachers, onSave 
}) => {
  const [activeTab, setActiveTab] = useState<Tab>('general');
  const [url, setUrl] = useState(currentUrl);
  const [studentText, setStudentText] = useState('');
  const [teacherText, setTeacherText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setUrl(currentUrl);
      // Convert objects to CSV string for editing
      setStudentText(students.map(s => `${s.id}, ${s.name}`).join('\n'));
      setTeacherText(teachers.map(t => t.name).join('\n'));
    }
  }, [isOpen, currentUrl, students, teachers]);

  const handleSave = () => {
    // Parse Students
    const parsedStudents: Student[] = studentText
      .split('\n')
      .map(line => {
        const [id, name] = line.split(',').map(s => s.trim());
        return (id && name) ? { id, name } : null;
      })
      .filter((s): s is Student => s !== null);

    // Parse Teachers
    const parsedTeachers: Teacher[] = teacherText
      .split('\n')
      .map(line => {
        const name = line.trim();
        return name ? { id: crypto.randomUUID(), name } as Teacher : null;
      })
      .filter((t): t is Teacher => t !== null);

    onSave(url, parsedStudents, parsedTeachers);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-lg">
                <SheetIcon className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-800">ตั้งค่าระบบ</h2>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-gray-50">
          <button 
            onClick={() => setActiveTab('general')}
            className={`px-6 py-3 text-sm font-medium transition-colors ${activeTab === 'general' ? 'bg-white border-t-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            เชื่อมต่อ Sheets
          </button>
          <button 
             onClick={() => setActiveTab('students')}
             className={`px-6 py-3 text-sm font-medium transition-colors ${activeTab === 'students' ? 'bg-white border-t-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            รายชื่อนักเรียน
          </button>
          <button 
             onClick={() => setActiveTab('teachers')}
             className={`px-6 py-3 text-sm font-medium transition-colors ${activeTab === 'teachers' ? 'bg-white border-t-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            รายชื่อครู
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Google Apps Script URL
                </label>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">วิธีติดตั้ง (Copy Code ด้านล่าง)</h3>
                <pre className="bg-gray-800 text-gray-100 p-3 rounded-md text-xs overflow-x-auto whitespace-pre-wrap font-mono h-40">
                  {GAS_SCRIPT_TEMPLATE}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'students' && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                รายชื่อนักเรียน (รูปแบบ: รหัส, ชื่อ-นามสกุล)
              </label>
              <p className="text-xs text-gray-500">1 บรรทัด ต่อ 1 คน</p>
              <textarea
                value={studentText}
                onChange={(e) => setStudentText(e.target.value)}
                placeholder="101, ด.ช. รักเรียน ขยันยิ่ง&#10;102, ด.ญ. มานี มีตา"
                className="w-full h-64 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
              />
            </div>
          )}

          {activeTab === 'teachers' && (
             <div className="space-y-2">
             <label className="block text-sm font-medium text-gray-700">
               รายชื่อครูผู้สอน
             </label>
             <p className="text-xs text-gray-500">1 บรรทัด ต่อ 1 คน</p>
             <textarea
               value={teacherText}
               onChange={(e) => setTeacherText(e.target.value)}
               placeholder="ครูสมศรี&#10;ครูสมชาย"
               className="w-full h-64 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
             />
           </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg font-medium transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            บันทึกการตั้งค่า
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;