import React, { useState, useEffect } from 'react';
import { BrainIcon, CheckCircleIcon, SettingsIcon, TrashIcon, SparklesIcon, SheetIcon } from './components/Icons';
import SettingsModal from './components/SettingsModal';
import { analyzeStudentNote } from './services/ai';
import { sendToGoogleSheet } from './services/sheets';
import { StudentEntry, DevelopmentCategory, EvaluationLevel, Student, Teacher } from './types';

// Default dummy data to start with
const DEFAULT_STUDENTS: Student[] = [
  { id: "001", name: "ด.ช. ต้นกล้า พัฒนาดี" },
  { id: "002", name: "ด.ญ. ใบเฟิร์น รักเรียน" },
  { id: "003", name: "ด.ช. ภูผา แข็งแรง" }
];

const DEFAULT_TEACHERS: Teacher[] = [
  { id: "t1", name: "ครูวิชาการ" },
  { id: "t2", name: "ครูประจำชั้น" }
];

const App: React.FC = () => {
  // Settings State
  const [scriptUrl, setScriptUrl] = useState(() => localStorage.getItem('sheet_script_url') || '');
  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('students_list');
    return saved ? JSON.parse(saved) : DEFAULT_STUDENTS;
  });
  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    const saved = localStorage.getItem('teachers_list');
    return saved ? JSON.parse(saved) : DEFAULT_TEACHERS;
  });

  // Form State
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedTeacherName, setSelectedTeacherName] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<DevelopmentCategory>(DevelopmentCategory.DAILY_OBSERVATION);
  const [inputNote, setInputNote] = useState('');
  
  // App State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [entries, setEntries] = useState<StudentEntry[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Load entries
  useEffect(() => {
    const saved = localStorage.getItem('student_entries');
    if (saved) setEntries(JSON.parse(saved));
  }, []);

  // Save entries
  useEffect(() => {
    localStorage.setItem('student_entries', JSON.stringify(entries));
  }, [entries]);

  const handleSaveSettings = (url: string, newStudents: Student[], newTeachers: Teacher[]) => {
    setScriptUrl(url);
    setStudents(newStudents);
    setTeachers(newTeachers);
    
    localStorage.setItem('sheet_script_url', url);
    localStorage.setItem('students_list', JSON.stringify(newStudents));
    localStorage.setItem('teachers_list', JSON.stringify(newTeachers));
  };

  const handleAnalyze = async () => {
    if (!inputNote.trim() || !selectedStudentId || !selectedTeacherName) {
      alert("กรุณาเลือกนักเรียน, ครู และกรอกข้อมูลให้ครบถ้วน");
      return;
    }

    const student = students.find(s => s.id === selectedStudentId);
    if (!student) return;

    setIsAnalyzing(true);
    try {
      // AI now focuses on content analysis, using the context we provide
      const aiResult = await analyzeStudentNote(inputNote, {
        studentName: student.name,
        category: selectedCategory
      });

      const newEntry: StudentEntry = {
        id: crypto.randomUUID(),
        date: new Date().toISOString().split('T')[0],
        studentId: student.id,
        studentName: student.name,
        teacherName: selectedTeacherName,
        category: selectedCategory,
        ...aiResult,
        synced: false
      };
      
      setEntries([newEntry, ...entries]);
      setInputNote(''); // Clear note input only
    } catch (error) {
      alert("เกิดข้อผิดพลาดในการวิเคราะห์: " + (error as Error).message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSync = async (entry: StudentEntry) => {
    if (!scriptUrl) {
      setIsSettingsOpen(true);
      return;
    }

    setSyncingId(entry.id);
    try {
      // Using no-cors mode in sendToGoogleSheet guarantees no CORS errors,
      // but we cannot read the response. We assume success if the request is sent.
      await sendToGoogleSheet(entry, scriptUrl);
      
      setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, synced: true } : e));
    } catch (error) {
      console.error(error);
      alert("ส่งข้อมูลไม่สำเร็จ: กรุณาตรวจสอบ URL หรือการเชื่อมต่ออินเทอร์เน็ต");
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('ต้องการลบรายการนี้ใช่หรือไม่?')) {
      setEntries(prev => prev.filter(e => e.id !== id));
    }
  };

  const getBadgeColor = (level: EvaluationLevel) => {
    switch (level) {
      case EvaluationLevel.EXCELLENT: return 'bg-green-100 text-green-800 border-green-200';
      case EvaluationLevel.GOOD: return 'bg-blue-100 text-blue-800 border-blue-200';
      case EvaluationLevel.FAIR: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case EvaluationLevel.IMPROVE: return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isFormReady = inputNote.trim().length > 0 && selectedStudentId && selectedTeacherName;

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-12">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10 border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2 rounded-lg text-white shadow-md">
              <BrainIcon className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight hidden sm:block">StudentDev <span className="text-blue-600">Tracker</span></h1>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight sm:hidden">SD <span className="text-blue-600">Tracker</span></h1>
          </div>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all font-medium text-sm
              ${scriptUrl 
                ? 'text-gray-600 hover:bg-gray-100' 
                : 'text-red-600 bg-red-50 hover:bg-red-100 border border-red-100'}`}
          >
            <SettingsIcon className="w-5 h-5" />
            <span className="hidden sm:inline">{scriptUrl ? 'ตั้งค่าระบบ' : 'เชื่อมต่อ Sheets'}</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Input Form */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden sticky top-24">
              <div className="p-6 border-b border-gray-100 bg-gray-50">
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <SparklesIcon className="w-5 h-5 text-amber-500" />
                  บันทึกพัฒนาการ
                </h2>
                <p className="text-xs text-gray-500 mt-1">เลือกข้อมูลให้ครบถ้วนเพื่อบันทึกและวิเคราะห์</p>
              </div>

              <div className="p-6 space-y-4">
                
                {/* Select Student */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">1. เลือกนักเรียน (Student ID)</label>
                  <select 
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  >
                    <option value="">-- เลือกนักเรียน --</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>{s.id} - {s.name}</option>
                    ))}
                  </select>
                </div>

                {/* Select Teacher & Category Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">2. ครูผู้บันทึก</label>
                    <select 
                      value={selectedTeacherName}
                      onChange={(e) => setSelectedTeacherName(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="">-- เลือกครู --</option>
                      {teachers.map(t => (
                        <option key={t.id} value={t.name}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">3. ประเภทบันทึก</label>
                    <select 
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value as DevelopmentCategory)}
                      className="w-full px-3 py-2.5 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      {Object.values(DevelopmentCategory).map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Note Area */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">4. รายละเอียด / เหตุการณ์</label>
                  <textarea
                    value={inputNote}
                    onChange={(e) => setInputNote(e.target.value)}
                    placeholder="กรอกข้อความที่ต้องการบันทึก..."
                    className="w-full h-32 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none resize-none transition-all text-gray-700 text-sm"
                  />
                </div>

                {/* Action Button */}
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || !isFormReady}
                  className={`w-full py-3 px-4 rounded-xl font-semibold text-white shadow-md flex items-center justify-center gap-2 transition-all mt-2
                    ${isAnalyzing || !isFormReady
                      ? 'bg-gray-300 cursor-not-allowed' 
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg active:scale-[0.98]'
                    }`}
                >
                  {isAnalyzing ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      กำลังวิเคราะห์...
                    </>
                  ) : (
                    <>
                      <SparklesIcon className="w-5 h-5" />
                      ประมวลผลและบันทึก
                    </>
                  )}
                </button>
                {!isFormReady && (
                   <p className="text-center text-xs text-red-400 mt-2">* กรุณาเลือกข้อมูลให้ครบทุกช่อง</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: List */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800">รายการที่บันทึก ({entries.length})</h2>
              {entries.length > 0 && (
                 <button 
                   onClick={() => setEntries([])} 
                   className="text-xs text-red-500 hover:text-red-700 hover:underline"
                 >
                   ล้างทั้งหมด
                 </button>
              )}
            </div>

            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-gray-300 text-center">
                <div className="bg-gray-50 p-4 rounded-full mb-4">
                    <BrainIcon className="w-12 h-12 text-gray-300" />
                </div>
                <h3 className="text-gray-500 font-medium text-lg">ยังไม่มีข้อมูล</h3>
                <p className="text-gray-400 text-sm mt-2 max-w-xs">เริ่มบันทึกโดยการเลือกนักเรียนและกรอกข้อมูลทางด้านซ้าย</p>
              </div>
            ) : (
              <div className="space-y-4">
                {entries.map((entry) => (
                  <div 
                    key={entry.id} 
                    className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 group relative"
                  >
                    {/* Status Stripe */}
                    <div className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl ${entry.synced ? 'bg-green-500' : 'bg-amber-500'}`} />

                    <div className="pl-3">
                      {/* Header Row */}
                      <div className="flex justify-between items-start">
                         <div>
                            <h3 className="text-lg font-bold text-gray-900">
                              {entry.studentName} <span className="text-gray-400 text-sm font-normal">({entry.studentId})</span>
                            </h3>
                            <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-600">
                                <span className="bg-gray-100 px-2 py-0.5 rounded">ครู: {entry.teacherName}</span>
                                <span className="bg-gray-100 px-2 py-0.5 rounded">ด้าน: {entry.category}</span>
                                <span className="bg-gray-100 px-2 py-0.5 rounded">วันที่: {entry.date}</span>
                            </div>
                         </div>
                         <span className={`text-xs px-2 py-1 rounded-full border font-medium ${getBadgeColor(entry.evaluation)}`}>
                              {entry.evaluation}
                         </span>
                      </div>

                      {/* Content */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                        <div className="bg-amber-50/50 p-3 rounded-lg border border-amber-100">
                          <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider mb-1">Observation</p>
                          <p className="text-sm text-gray-800 leading-relaxed">{entry.observation}</p>
                        </div>
                        <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                          <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider mb-1">Next Steps</p>
                          <p className="text-sm text-gray-800 leading-relaxed">{entry.nextSteps}</p>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="flex justify-end items-center gap-2 mt-4 pt-3 border-t border-gray-50">
                          <button
                            onClick={() => handleDelete(entry.id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="ลบรายการ"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                          
                          <button
                            onClick={() => handleSync(entry)}
                            disabled={entry.synced || syncingId === entry.id}
                            className={`py-1.5 px-4 rounded-lg text-sm font-medium flex items-center gap-2 transition-all
                              ${entry.synced 
                                ? 'bg-green-50 text-green-700 cursor-default border border-green-200' 
                                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow'
                              } ${syncingId === entry.id ? 'opacity-75 cursor-wait' : ''}`}
                          >
                            {syncingId === entry.id ? (
                               <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : entry.synced ? (
                              <>
                                <CheckCircleIcon className="w-4 h-4" />
                                ส่งแล้ว
                              </>
                            ) : (
                              <>
                                <SheetIcon className="w-4 h-4" />
                                ส่ง Google Sheet
                              </>
                            )}
                          </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        currentUrl={scriptUrl}
        students={students}
        teachers={teachers}
        onSave={handleSaveSettings}
      />
    </div>
  );
};

export default App;