
import { z } from 'zod';

export const loginSchema = z.object({
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Please enter a valid phone number with country code.'),
  password: z.string().min(1, 'Password is required.'),
});

export type LoginValues = z.infer<typeof loginSchema>;


export const registrationSchema = z.object({
    userType: z.enum(['patient', 'professional'], {
        required_error: "You need to select a user type."
    }),
    name: z.string().min(2, 'Name must be at least 2 characters.'),
    email: z.string().email('Please enter a valid email address.').regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Please enter a valid email address.'),
    phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Please enter a valid phone number with country code.'),
    address: z.string().min(1, 'Address is required.'),
    gender: z.enum(['Male', 'Female', 'Other'], {
        required_error: "Please select a gender."
    }),
    password: z.string().optional(),
    licenseNumber: z.string().optional(),
    specialization: z.string().optional(),
    dob: z.date().optional(),
}).refine(data => {
    if (data.userType === 'professional') {
        return !!data.password && data.password.length >= 8;
    }
    return true;
}, {
    message: 'Password must be at least 8 characters for professionals.',
    path: ['password'],
}).refine(data => {
    if (data.userType === 'professional') {
        return !!data.licenseNumber && data.licenseNumber.length > 0;
    }
    return true;
}, {
    message: 'Medical License Number is required for professionals.',
    path: ['licenseNumber'],
}).refine(data => {
    if (data.userType === 'professional') {
        return !!data.specialization && data.specialization.length > 0;
    }
    return true;
}, {
    message: 'Specialization is required for professionals.',
    path: ['specialization'],
}).refine(data => {
    if (data.userType === 'patient') {
        return !!data.dob;
    }
    return true;
}, {
    message: 'Date of Birth is required for patients.',
    path: ['dob'],
});

export type RegistrationFormValues = z.infer<typeof registrationSchema>;

export const patientFormSchema = z.object({
  patientId: z.string().min(1, 'Patient ID is required.'),
  photoDataUri: z.string({
    required_error: 'Fundus image is required.',
  }).min(1, 'Fundus image is required.'),
  bloodPressure: z.string().optional(),
  heartRate: z.string().optional(),
  hba1c: z.string().optional(),
});

export type PatientFormValues = z.infer<typeof patientFormSchema>;

export const editProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email address.').regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Please enter a valid email address.'),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Please enter a valid phone number with country code.'),
});

export type EditProfileFormValues = z.infer<typeof editProfileSchema>;


export type PatientDetails = {
  patientId: string;
  patientName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone?: string;
  email?: string;
  specialization?: string;
};

export type DetectDiabeticRetinopathyInput = PatientDetails & {
  photoDataUri: string;
  hba1c?: string;
  bloodPressure?: string;
}

export const DetectDiabeticRetinopathyOutputSchema = z.object({
  drClassification: z
    .enum(['No DR', 'Mild', 'Moderate', 'Severe', 'Proliferative'])
    .describe('The AI classification of the DR severity.'),
  confidenceScore: z
    .number()
    .describe('The confidence score of the classification (0-1).'),
  reportSummary: z
    .string()
    .describe("A short summary of the analysis, including findings and recommendations."),
  camHeatmapDataUri: z
    .string()
    .describe("A data URI of the CAM heatmap overlayed on the original image.")
    .optional(),
});

export type DetectDiabeticRetinopathyOutput = z.infer<
  typeof DetectDiabeticRetinopathyOutputSchema
>;

export type PatientScreening = {
  screeningId: string;
  patient: PatientDetails;
  date: string;
  drClassification: 'No DR' | 'Mild' | 'Moderate' | 'Severe' | 'Proliferative';
  confidenceScore: number;
  bloodPressure?: string;
  heartRate?: string;
  hba1c?: string;
  camHeatmapDataUri?: string;
};

export type MedicalNote = {
  noteId: string;
  patientId: string;
  date: string;
  author: string;
  content: string;
};

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  suggestions: z.array(z.string()).optional(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export type ChatState = {
  role: 'assistant';
  content: string | null;
  suggestions?: string[];
  error?: boolean;
  message?: string;
}
