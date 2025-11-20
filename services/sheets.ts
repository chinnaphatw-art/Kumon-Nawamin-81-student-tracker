import { StudentEntry } from "../types";

export const sendToGoogleSheet = async (entry: StudentEntry, scriptUrl: string): Promise<boolean> => {
  try {
    // Prepare payload ensuring all fields are strings or simple types
    const payload = {
        date: entry.date,
        teacherName: entry.teacherName,
        studentId: entry.studentId,
        studentName: entry.studentName,
        category: entry.category,
        evaluation: entry.evaluation,
        observation: entry.observation,
        nextSteps: entry.nextSteps,
        action: 'add_row'
    };

    // Google Apps Script Web App Integration Fix:
    // 1. Use 'mode: no-cors' to bypass browser CORS restrictions on redirects.
    // 2. Use 'Content-Type: text/plain' to avoid Preflight (OPTIONS) request.
    await fetch(scriptUrl, {
      method: 'POST',
      mode: 'no-cors', 
      headers: {
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify(payload), 
    });

    // With no-cors, we get an opaque response (status 0), so we can't check ok/status.
    // We assume success if the network call didn't throw.
    return true;
  } catch (error) {
    console.error("Sync Error:", error);
    throw error;
  }
};

export const GAS_SCRIPT_TEMPLATE = `
/* 
  Code สำหรับ Google Apps Script (อัปเดตล่าสุด)
  ---------------------------------------------------
  วิธีติดตั้ง:
  1. ไปที่ Google Sheet > Extensions > Apps Script
  2. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดนี้ลงไป
  3. กดปุ่ม Deploy (สีน้ำเงินมุมขวาบน) > New deployment
  4. คลิกที่รูปเฟือง (Select type) > เลือก Web app
  5. Description: ใส่ชื่ออะไรก็ได้ (เช่น version 2)
  6. Execute as: เลือก "Me" (อีเมลของคุณ)
  7. Who has access: เลือก "Anyone" (สำคัญมาก! ต้องเลือก Anyone / ทุกคน)
  8. กด Deploy แล้ว Copy URL (ที่ลงท้ายด้วย /exec) มาใส่ในแอป
*/

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    var doc = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = doc.getActiveSheet();
    
    // ตัวแปรสำหรับเก็บข้อมูลที่รับมา
    var data;
    var rawContent = "";

    try {
      // พยายามอ่านข้อมูลจาก postData
      if (e && e.postData && e.postData.contents) {
        rawContent = e.postData.contents;
        data = JSON.parse(rawContent);
      } else if (e && e.parameter) {
        // กรณี Fallback บางครั้ง Browser ส่งมาเป็น Key
        var keys = Object.keys(e.parameter);
        if (keys.length > 0) {
           rawContent = keys[0];
           data = JSON.parse(rawContent);
        }
      }
    } catch (parseError) {
      // ถ้าแกะ JSON ไม่ได้ ให้บันทึก Error ลง Sheet เพื่อตรวจสอบ
      sheet.appendRow([new Date(), "JSON Parse Error", parseError.toString(), rawContent]);
      return ContentService.createTextOutput("Error Parsing JSON");
    }

    if (!data) {
      sheet.appendRow([new Date(), "No Data Error", "Data object is null/undefined", rawContent]);
      return ContentService.createTextOutput("No Data Received");
    }

    // สร้าง Header ถ้ายังไม่มี (เช็คจากบรรทัดแรก)
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Timestamp", 
        "Teacher Name", 
        "Student ID", 
        "Student Name", 
        "Category", 
        "Evaluation", 
        "Observation", 
        "Next Steps"
      ]);
    }
    
    // บันทึกข้อมูลลงแถวใหม่
    sheet.appendRow([
      new Date(),               // 1. เวลาปัจจุบัน
      data.teacherName || "-",  // 2. ชื่อครู
      data.studentId || "-",    // 3. รหัสนักเรียน
      data.studentName || "-",  // 4. ชื่อนักเรียน
      data.category || "-",     // 5. ประเภท
      data.evaluation || "-",   // 6. ผลประเมิน
      data.observation || "-",  // 7. ข้อสังเกต
      data.nextSteps || "-"     // 8. แนวทางแก้ไข
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({status: 'success'}))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    // กรณีเกิด Error อื่นๆ ของระบบ
    try {
       var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
       sheet.appendRow([new Date(), "System Error", error.toString(), ""]);
    } catch(e) {}
    
    return ContentService.createTextOutput(JSON.stringify({status: 'error', message: error.toString()}))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
`;