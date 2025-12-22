
export class DRKnowledgeBase {
  private static instance: DRKnowledgeBase;

  private knowledge: Record<string, string> = {
    symptoms:
      'Early stages of diabetic retinopathy often have **no symptoms**. As it progresses, you might notice:\n- Floaters (spots or dark strings floating in your vision)\n- Blurred vision\n- Fluctuating vision\n- Dark or empty areas in your vision\n- Vision loss',
    prevention:
      'You can reduce your risk of developing diabetic retinopathy by:\n- Managing your diabetes effectively (monitoring blood sugar, taking medications).\n- Controlling your blood pressure and cholesterol levels.\n- Maintaining a healthy diet and regular physical activity.\n- Avoiding tobacco use.\n- Attending regular comprehensive eye exams.',
    treatment:
      'Treatment depends on the stage and severity. Options include:\n- **Early DR:** Monitoring and managing your diabetes.\n- **Advanced DR:** \n  - **Anti-VEGF Injections:** These drugs can reduce swelling and slow vision loss.\n  - **Laser Treatment (Photocoagulation):** This can seal or destroy leaking blood vessels.\n  - **Vitrectomy:** A surgical procedure to remove blood and scar tissue from the eye.',
    stages:
      'Diabetic Retinopathy has several stages:\n1. **Mild Non-proliferative Retinopathy:** Microaneurysms occur.\n2. **Moderate Non-proliferative Retinopathy:** Some blood vessels become blocked.\n3. **Severe Non-proliferative Retinopathy:** More vessels are blocked, reducing blood supply.\n4. **Proliferative Retinopathy (PDR):** The most advanced stage where new, abnormal blood vessels grow.',
  };

  private constructor() {}

  public static getInstance(): DRKnowledgeBase {
    if (!DRKnowledgeBase.instance) {
      DRKnowledgeBase.instance = new DRKnowledgeBase();
    }
    return DRKnowledgeBase.instance;
  }

  searchKnowledgeBase(query: string): string | null {
    const lowerQuery = query.toLowerCase();
    for (const key in this.knowledge) {
      if (lowerQuery.includes(key)) {
        return this.knowledge[key];
      }
    }
    if (lowerQuery.includes('what is dr') || lowerQuery.includes('what is diabetic retinopathy')) {
        return 'Diabetic Retinopathy is a diabetes complication that affects eyes. It\'s caused by damage to the blood vessels of the light-sensitive tissue at the back of the eye (retina).';
    }
    return null;
  }
}
