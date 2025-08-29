
'use server';

import { getPatientDetails as getPatientDetailsService, getScreeningsForPatient as getScreeningsForPatientService, getMedicalNotes as getMedicalNotesService, addMedicalNote as addMedicalNoteService, updatePatientDetails as updatePatientDetailsService } from '@/services/patient-service';
import type { PatientDetails, PatientScreening, MedicalNote, EditProfileFormValues } from '@/lib/types';
import { z } from 'zod';
import { editProfileSchema } from '@/lib/types';
import { revalidatePath } from 'next/cache';

type PatientDetailsState = {
    message: string;
    data?: PatientDetails;
    error?: boolean;
}

type ScreeningState = {
    message: string;
    data?: PatientScreening[];
    error?: boolean;
}

type NotesState = {
    message: string;
    data?: MedicalNote[];
    error?: boolean;
}

type AddNoteState = {
    message: string;
    error?: boolean;
}

type EditProfileState = {
    message: string;
    error?: boolean;
}

export async function getPatientDetails(patientId: string): Promise<PatientDetailsState> {
    try {
        const patient = await getPatientDetailsService(patientId);
        if (!patient) {
            return { message: `Patient with ID ${patientId} not found.`, error: true };
        }
        return { message: 'Success', data: patient };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { message: errorMessage, error: true };
    }
}

export async function getScreeningsForPatient(patientId: string): Promise<ScreeningState> {
    try {
        const screenings = await getScreeningsForPatientService(patientId);
        return { message: 'Success', data: screenings };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { message: errorMessage, error: true };
    }
}

export async function getMedicalNotes(patientId: string): Promise<NotesState> {
    try {
        const notes = await getMedicalNotesService(patientId);
        return { message: 'Success', data: notes };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { message: errorMessage, error: true };
    }
}

export async function addMedicalNote(patientId: string, content: string, author: string): Promise<AddNoteState> {
    const schema = z.object({
        patientId: z.string().min(1),
        content: z.string().min(1, { message: "Note content cannot be empty." }),
        author: z.string().min(1)
    });

    const validation = schema.safeParse({ patientId, content, author });
    if (!validation.success) {
        return { message: validation.error.errors.map(e => e.message).join(', '), error: true };
    }

    try {
        await addMedicalNoteService(patientId, content, author);
        revalidatePath(`/patients/${patientId}`);
        return { message: 'Note added successfully' };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { message: errorMessage, error: true };
    }
}

export async function updatePatientProfile(patientId: string, values: EditProfileFormValues): Promise<EditProfileState> {
     const validation = editProfileSchema.safeParse(values);
    if (!validation.success) {
        return { message: validation.error.errors.map(e => e.message).join(', '), error: true };
    }

    try {
        await updatePatientDetailsService(patientId, validation.data);
        revalidatePath(`/patients/${patientId}`);
        return { message: 'Profile updated successfully' };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { message: errorMessage, error: true };
    }
}
