import { GoogleGenAI, Type } from "@google/genai";
import { DevelopmentCategory, EvaluationLevel, StudentEntry } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

interface AnalysisContext {
  studentName: string;
  category: DevelopmentCategory;
}

export const analyzeStudentNote = async (note: string, context: AnalysisContext): Promise<Pick<StudentEntry, 'evaluation' | 'observation' | 'nextSteps'>> => {
  try {
    const model = 'gemini-2.5-flash';
    
    const prompt = `
      บริบท: ครูบันทึกข้อมูลของนักเรียนชื่อ "${context.studentName}" ในหมวดหมู่ "${context.category}"
      ข้อความบันทึก: "${note}"
      
      คำสั่ง: จงวิเคราะห์ข้อความด้านบนแล้วแยกแยะข้อมูลออกมาเป็น JSON เพื่อประเมินระดับพัฒนาการ สรุปพฤติกรรม และข้อเสนอแนะ
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: "คุณเป็นผู้ช่วยครูผู้เชี่ยวชาญ หน้าที่คือการแปลงบันทึกสั้นๆ ของครูให้เป็นข้อมูลโครงสร้างเพื่อนำไปทำรายงานพัฒนาการนักเรียน",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            evaluation: {
              type: Type.STRING,
              enum: [
                EvaluationLevel.EXCELLENT,
                EvaluationLevel.GOOD,
                EvaluationLevel.FAIR,
                EvaluationLevel.IMPROVE
              ],
              description: "ประเมินระดับพัฒนาการจากเนื้อหา"
            },
            observation: { type: Type.STRING, description: "สรุปพฤติกรรมที่สังเกตเห็นอย่างกระชับ เป็นทางการ" },
            nextSteps: { type: Type.STRING, description: "ข้อแนะนำในการพัฒนาต่อ (ถ้ามี) ถ้าไม่มีให้ใส่ -" }
          },
          required: ["evaluation", "observation"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No response from AI");
    }

    const data = JSON.parse(response.text);
    
    return {
        evaluation: data.evaluation as EvaluationLevel || EvaluationLevel.FAIR,
        observation: data.observation || "-",
        nextSteps: data.nextSteps || "-"
    };

  } catch (error) {
    console.error("AI Processing Error:", error);
    throw error;
  }
};