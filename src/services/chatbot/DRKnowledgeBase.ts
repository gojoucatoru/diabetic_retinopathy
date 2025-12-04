export class DRKnowledgeBase {
    drDatabase: any;

    constructor() {
        this.drDatabase = {
            symptoms: {
                // Removed generic 'see' or 'sight' to prevent false flags on normal sentences
                keywords: ['symptom', 'signs of', 'vision loss', 'blurred vision', 'floaters', 'spots in eyes', 'blindness'],
                response: `**Common Symptoms of Diabetic Retinopathy:**\n\n🔍 **Early Stage (Often no symptoms):**\n• No noticeable changes in vision\n• Importance of regular screening even without symptoms\n\n👁️ **Moderate Stage:**\n• Blurred or fluctuating vision\n• Difficulty reading or seeing fine details\n• Colors appearing washed out or less vibrant\n\n⚠️ **Advanced Stage:**\n• Severe vision loss\n• Dark or empty areas in vision\n• Sudden vision changes or complete blindness\n\n🚨 **Emergency Signs - Seek immediate medical care:**\n• Sudden severe vision loss or flashing lights\n• Curtain-like shadow across vision\n\n**Important:** Many people with DR have no symptoms until damage is severe. Regular eye exams are crucial.`,
                suggestions: ["Prevention strategies", "Risk factors", "Treatment options"]
            },
            prevention: {
                keywords: ['prevent', 'avoid', 'how to stop', 'control', 'manage diabetes', 'lifestyle', 'diet', 'exercise'],
                response: `**Comprehensive Prevention Strategy:**\n\n🎯 **Blood Sugar Management (Most Critical)**\n• Keep HbA1c below 7% (or as recommended by your doctor)\n• Monitor glucose levels regularly\n\n🩺 **Essential Eye Care**\n• Annual comprehensive dilated eye exams\n\n💊 **Control Related Health Conditions**\n• Manage blood pressure and cholesterol\n\n🏃‍♂️ **Healthy Lifestyle Choices**\n• Regular physical exercise and a balanced diet\n• Maintain a healthy weight and do not smoke`,
                suggestions: ["Risk factors", "Symptoms to watch for", "Diet tips"]
            },
            treatment: {
                keywords: ['treatment', 'therapy', 'cure', 'surgery', 'injection', 'laser', 'medicine', 'ophthalmologist'],
                response: `**Treatment Options by Stage:**\n\n🟢 **Mild Non-Proliferative DR**\n• Strict blood sugar, blood pressure, and cholesterol control\n• Regular monitoring every 6-12 months\n\n🟡 **Moderate/Severe Non-Proliferative DR**\n• More frequent monitoring (every 3-6 months)\n• Potential for Anti-VEGF injections if macular edema is present\n\n🔴 **Proliferative DR (Advanced)**\n• **Laser Treatments (Photocoagulation)**\n• **Anti-VEGF & Steroid Injections**\n• **Vitrectomy Surgery** in severe cases\n\n**Goal of Treatment:** To stop or slow the progression of the disease and prevent vision loss.`,
                suggestions: ["Find an eye specialist", "Recovery expectations", "What is Laser Treatment?"]
            },
            risk: {
                keywords: ['risk', 'factors', 'chances', 'likelihood', 'probability', 'assessment'],
                response: `**General Diabetic Retinopathy Risk Factors:**\n\n🔴 **High Risk Factors:**\n• Duration of diabetes (the longer you have it, the higher the risk)\n• Poor blood sugar control (high HbA1c levels)\n• High blood pressure\n• High cholesterol\n• Kidney disease\n\n🟡 **Other Contributing Factors:**\n• Pregnancy\n• Tobacco use\n• Family history of diabetic retinopathy\n\n**Protective Measures:**\n• Excellent blood sugar control\n• Regular comprehensive eye exams\n• Healthy lifestyle (diet and exercise)\n\n⚠️ **Disclaimer:** This is general educational information. Consult your healthcare provider for a professional medical evaluation.`,
                suggestions: ["How to lower my risk", "Screening recommendations", "Lifestyle changes"]
            },
            stages: {
                // Changed 'stage' to 'stages' to avoid triggering on "at this stage"
                keywords: ['stages', 'severity', 'progression', 'grade', 'classification', 'types of'],
                response: `**Stages of Diabetic Retinopathy:**\n\n**1. Mild Non-Proliferative DR:** Small areas of swelling in retinal blood vessels.\n\n**2. Moderate Non-Proliferative DR:** Some blood vessels that nourish the retina are blocked.\n\n**3. Severe Non-Proliferative DR:** More vessels are blocked, depriving areas of the retina of blood supply.\n\n**4. Proliferative DR (PDR):** The most advanced stage, where new, fragile blood vessels grow and can leak, causing severe vision loss.`,
                suggestions: ["Prevention at each stage", "Treatment by stage", "What is PDR?"]
            }
        };
    }

    getResponse(message: string) {
        const lowerMessage = message.toLowerCase();

        if (this.isEmergency(lowerMessage)) {
            return this.getEmergencyResponse();
        }

        for (const [category, data] of Object.entries(this.drDatabase)) {
            // @ts-ignore
            if (data.keywords.some(keyword => lowerMessage.includes(keyword))) {
                return {
                    // @ts-ignore
                    text: data.response,
                    // @ts-ignore
                    suggestions: data.suggestions,
                    confidence: 0.95,
                    category: category
                };
            }
        }

        return {
            text: `I can provide information about diabetic retinopathy symptoms, prevention, treatments, and risk factors. How can I help?`,
            suggestions: ["What are symptoms?", "Prevention tips", "Treatment options"],
            confidence: 0.90,
            category: 'default'
        };
    }

    isEmergency(message: string) {
        const emergencyKeywords = [
            'sudden vision loss', 'sudden blindness', "can't see",
            'severe eye pain', 'flashing lights', 'urgent', 'emergency',
            'curtain across vision', 'shadow in vision'
        ];
        return emergencyKeywords.some(keyword => message.includes(keyword));
    }

    getEmergencyResponse() {
        return {
            text: `🚨 **SEEK IMMEDIATE MEDICAL ATTENTION**\n\nIf you are experiencing sudden vision loss, flashing lights, or a curtain-like shadow across your vision, go to the nearest emergency room or call your eye doctor immediately.\n\n**Do not delay seeking professional medical care!**`,
            suggestions: ["Find emergency eye care", "Call eye doctor"],
            confidence: 1.0,
            priority: 'emergency'
        };
    }
}