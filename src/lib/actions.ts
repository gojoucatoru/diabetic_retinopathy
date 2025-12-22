
'use server';

import {
  type DetectDiabeticRetinopathyOutput,
  patientFormSchema,
  type PatientFormValues,
  type PatientDetails,
  type RegistrationFormValues,
  registrationSchema,
  loginSchema,
  LoginValues,
  PatientScreening,
  ChatMessage,
  ChatState,
  DetectDiabeticRetinopathyOutputSchema,
} from '@/lib/types';
import { addPatient, getPatientDetails, getPatientDetailsByPhoneNumber, findMedicalProfessional, getAllScreenings, getScreeningDetails as getScreeningDetailsService, addScreening as addScreeningService, seedMockData } from '@/services/patient-service';
import { ai } from '@/ai/genkit';
import { config } from 'dotenv';
import { z } from 'zod';
import { hash } from 'bcryptjs';

// This is the combined schema that represents the data sent from the client
// after both patient info is submitted and analysis is complete.
const analyzedPatientDataSchema = patientFormSchema.merge(DetectDiabeticRetinopathyOutputSchema);
type AnalyzedPatientDataValues = z.infer<typeof analyzedPatientDataSchema>;


export type FormState = {
  message: string;
  data?: DetectDiabeticRetinopathyOutput & { patient: PatientDetails & { photoDataUri: string, bloodPressure?: string, heartRate?: string, hba1c?: string } };
  error?: boolean;
};

export type FindPatientState = {
    message: string;
    data?: PatientDetails[];
    error?: boolean;
}

export type RegistrationState = {
    message: string;
    error?: boolean;
}

export type LoginState = {
    message: string;
    error?: boolean;
    user?: PatientDetails;
}

export type ScreeningListState = {
    message: string;
    data?: PatientScreening[];
    error?: boolean;
}

export type ScreeningDetailState = {
    message: string;
    data?: PatientScreening & { reportSummary: string; photoDataUri: string; camHeatmapDataUri?: string };
    error?: boolean;
}

export async function continueChat(
  prevState: any,
  formData: FormData
): Promise<ChatState> {
  const prompt = formData.get('prompt') as string;
  const historyJson = formData.get('history') as string;
  
  if (!prompt) {
    return { role: 'assistant', content: "I'm sorry, I didn't receive a message.", error: true };
  }

  try {
    const history: ChatMessage[] = historyJson ? JSON.parse(historyJson) : [];
    
    const llmHistory = history.map((msg) => ({
      role: msg.role === 'user' ? ('user' as const) : ('model' as const),
      content: [{ text: msg.content }],
    }));

    const response = await ai.generate({
      prompt: prompt,
      history: llmHistory,
      model: 'googleai/gemini-1.5-flash-latest',
    });

    const text = response.text;
    const suggestions = ["What are symptoms of DR?", "Prevention tips", "Treatment options"].sort(() => Math.random() - 0.5).slice(0, 3);

    return {
      role: 'assistant',
      content: text,
      suggestions: suggestions,
    };
  } catch (e) {
    const err = e as Error;
    console.error('Chatbot error:', err);
    return {
      role: 'assistant',
      content: "I'm sorry, something went wrong while contacting the AI. Please try again later.",
      error: true,
      message: err.message,
    }
  }
}

export async function getScreeningDetails(screeningId: string): Promise<ScreeningDetailState> {
    try {
        const screening = await getScreeningDetailsService(screeningId);
        if (!screening) {
            return { message: `Screening with ID ${screeningId} not found.`, error: true };
        }
        return { message: 'Success', data: screening };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { message: errorMessage, error: true };
    }
}


export async function getAllPatientScreenings(): Promise<ScreeningListState> {
    try {
        const screenings = await getAllScreenings();
        return { message: 'Success', data: screenings };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { message: errorMessage, error: true };
    }
}


export async function loginProfessional(values: LoginValues): Promise<LoginState> {
    const validatedFields = loginSchema.safeParse(values);

    if (!validatedFields.success) {
        return { message: 'Invalid form data.', error: true };
    }

    try {
        const professional = await findMedicalProfessional(validatedFields.data.phone);
        if (!professional) {
             return { message: 'Invalid credentials. Please check phone number.', error: true };
        }

        const isPasswordValid = await hash(validatedFields.data.password, professional.password);

        if (isPasswordValid) {
            const { password, ...user } = professional;
            return { message: 'Login successful!', user: user };
        } else {
            return { message: 'Invalid credentials. Please check your password.', error: true };
        }
    } catch (error) {
        console.error("Login Error:", error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { message: errorMessage, error: true };
    }
}


export async function registerPatient(values: RegistrationFormValues): Promise<RegistrationState> {
    const validatedFields = registrationSchema.safeParse(values);

    if (!validatedFields.success) {
        const errorMessages = Object.values(validatedFields.error.flatten().fieldErrors).flat().join(' ');
        return {
            message: `Invalid form data: ${errorMessages}`,
            error: true,
        };
    }

    try {
        await addPatient(validatedFields.data);
        return {
            message: 'Registration successful!',
            error: false,
        };
    } catch(error) {
        console.error("Registration Error:", error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return {
            message: errorMessage,
            error: true,
        };
    }
}

export async function findPatientProfiles(phoneNumber: string): Promise<FindPatientState> {
    if (!phoneNumber) {
        return {
            message: "Phone number is required.",
            error: true,
        }
    }
    try {
        const patients = await getPatientDetailsByPhoneNumber(phoneNumber);
        
        if (patients.length === 0) {
            return {
                message: `No patient profiles found for phone number ${phoneNumber}.`,
                error: false, // Not a system error, just no results
                data: []
            };
        }
        return {
            message: 'Patients found.',
            data: patients,
            error: false,
        };
    } catch(error) {
        console.error('Find patient failed:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return {
            message: `An error occurred while finding patient: ${errorMessage}`,
            error: true,
        };
    }
}


export async function analyzePatientData(
  values: AnalyzedPatientDataValues
): Promise<FormState> {
  
  const validatedFields = analyzedPatientDataSchema.safeParse(values);
  
  if (!validatedFields.success) {
    const errorMessages = Object.values(validatedFields.error.flatten().fieldErrors).flat().join(' ');
    console.error(validatedFields.error.flatten().fieldErrors);
    return {
      message: `Invalid form data received by server action. ${errorMessages}`,
      error: true,
    };
  }

  const { patientId, photoDataUri, bloodPressure, heartRate, hba1c, drClassification, confidenceScore, reportSummary, camHeatmapDataUri } = validatedFields.data;

  try {
    const patientDetails = await getPatientDetails(patientId);

    if (!patientDetails) {
        return {
            message: `Patient with ID '${patientId}' not found.`,
            error: true,
        };
    }

    // The heatmap data URI is not saved to the database, only the core results.
     await addScreeningService(patientId, {
      drClassification,
      confidenceScore,
      reportSummary,
      photoDataUri,
      bloodPressure,
      heartRate,
      hba1c,
      camHeatmapDataUri
    });

    return {
      message: 'Analysis successful and saved.',
      data: {
        drClassification,
        confidenceScore,
        reportSummary,
        camHeatmapDataUri, // Pass the heatmap data back to the client for display
        patient: {
            ...patientDetails,
            photoDataUri: photoDataUri,
            bloodPressure,
            heartRate,
            hba1c,
        },
      },
      error: false,
    };
  } catch (error) {
    console.error('Failed to save analysis:', error);
    const errorMessage = error instanceof Error ? error.message : 'An error occurred while saving the analysis.';
    return {
      message: `An error occurred while saving the analysis: ${errorMessage}`,
      error: true,
    };
  }
}

export async function seedDatabase(): Promise<{message: string, error?: boolean}> {
    try {
        await seedMockData();
        return { message: 'Database seeded successfully!' };
    } catch(e) {
        const err = e as Error;
        return { message: `Failed to seed database: ${err.message}`, error: true };
    }
}
