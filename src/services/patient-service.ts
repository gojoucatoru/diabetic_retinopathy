
'use server';

import { db } from '@/lib/firebase';
import { collection, doc, addDoc, getDoc, getDocs, query, where, updateDoc, Timestamp, orderBy, limit } from 'firebase/firestore';
import { addDays, subYears } from 'date-fns';
import { hash, compare } from 'bcryptjs';


import type { PatientDetails, RegistrationFormValues, PatientScreening, MedicalNote, EditProfileFormValues } from "@/lib/types";

function calculateAge(dob: Date): number {
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
        age--;
    }
    return age;
}

export async function addPatient(data: RegistrationFormValues): Promise<string> {
    const collectionPath = data.userType === 'patient' ? 'patients' : 'professionals';
    const collectionRef = collection(db, collectionPath);
    
    const commonData = {
        patientName: data.name,
        phone: data.phone,
        email: data.email,
        address: data.address,
        gender: data.gender,
        createdAt: Timestamp.now(),
    };

    let docRef;

    if (data.userType === 'patient' && data.dob) {
         docRef = await addDoc(collectionRef, {
            ...commonData,
            dob: Timestamp.fromDate(data.dob),
            age: calculateAge(data.dob),
        });
    } else if (data.userType === 'professional' && data.password) {
        const hashedPassword = await hash(data.password, 10);
        docRef = await addDoc(collectionRef, {
            ...commonData,
            licenseNumber: data.licenseNumber,
            specialization: data.specialization,
            password: hashedPassword,
        });
    } else {
        throw new Error('Invalid user type or missing required fields.');
    }
    
    await updateDoc(docRef, { patientId: docRef.id });

    console.log(`Added document with ID: ${docRef.id} to ${collectionPath}`);
    return docRef.id;
}


async function docToPatientDetails(docSnap: any): Promise<PatientDetails> {
    const data = docSnap.data();
    if (!data) throw new Error("Document data is undefined.");

    let age;
    if (data.dob && data.dob instanceof Timestamp) {
        age = calculateAge(data.dob.toDate());
    } else {
        age = data.age;
    }

    return {
        patientId: docSnap.id,
        patientName: data.patientName,
        age: age,
        gender: data.gender || 'Other',
        phone: data.phone,
        email: data.email,
        specialization: data.specialization
    };
}


export async function getPatientDetails(patientId: string): Promise<PatientDetails | null> {
    // Check in patients collection
    let docRef = doc(db, 'patients', patientId);
    let docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return docToPatientDetails(docSnap);
    }
    
    // Check in professionals collection
    docRef = doc(db, 'professionals', patientId);
    docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return docToPatientDetails(docSnap);
    }

    return null;
}

export async function getPatientDetailsByPhoneNumber(phoneNumber: string): Promise<PatientDetails[]> {
    const patientsRef = collection(db, 'patients');
    const q = query(patientsRef, where('phone', '==', phoneNumber));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
        return [];
    }

    return Promise.all(querySnapshot.docs.map(doc => docToPatientDetails(doc)));
}

export async function findMedicalProfessional(phoneNumber: string): Promise<(PatientDetails & {password: string}) | null> {
    const professionalsRef = collection(db, 'professionals');
    const q = query(
        professionalsRef, 
        where('phone', '==', phoneNumber),
        limit(1)
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        return null;
    }
    const profDoc = querySnapshot.docs[0];
    const professionalData = await docToPatientDetails(profDoc);
    
    return {
        ...professionalData,
        password: profDoc.data().password
    };
}

export async function addScreening(patientId: string, analysisData: Omit<PatientScreening, 'screeningId' | 'patient' | 'date'> & { photoDataUri: string, reportSummary: string, camHeatmapDataUri?: string }): Promise<string> {
    const screeningRef = collection(db, "screenings");
    
    // Create a clean object to avoid sending undefined fields to Firestore
    const screeningData: { [key: string]: any } = {
        patientId: patientId,
        date: Timestamp.now(),
        drClassification: analysisData.drClassification,
        confidenceScore: analysisData.confidenceScore,
        reportSummary: analysisData.reportSummary,
        photoDataUri: analysisData.photoDataUri,
        bloodPressure: analysisData.bloodPressure,
        heartRate: analysisData.heartRate,
        hba1c: analysisData.hba1c,
    };

    // Only include camHeatmapDataUri if it exists
    if (analysisData.camHeatmapDataUri) {
        screeningData.camHeatmapDataUri = analysisData.camHeatmapDataUri;
    }

    const docRef = await addDoc(screeningRef, screeningData);
    
    await updateDoc(docRef, { screeningId: docRef.id });
    return docRef.id;
}


export async function getAllScreenings(): Promise<PatientScreening[]> {
    const screeningsRef = collection(db, 'screenings');
    const q = query(screeningsRef, orderBy('date', 'desc'));
    const screeningsSnapshot = await getDocs(q);
    
    const screenings: (PatientScreening | null)[] = await Promise.all(screeningsSnapshot.docs.map(async (doc) => {
        const data = doc.data();
        const patientDetails = await getPatientDetails(data.patientId);
        if (!patientDetails) {
            console.warn(`Patient not found for screening ${doc.id}`);
            return null;
        }
        return {
            screeningId: doc.id,
            patient: patientDetails,
            date: (data.date as Timestamp).toDate().toISOString(),
            drClassification: data.drClassification,
            confidenceScore: data.confidenceScore,
            bloodPressure: data.bloodPressure,
            heartRate: data.heartRate,
            hba1c: data.hba1c,
        };
    }));

    return screenings.filter((s): s is PatientScreening => s !== null);
}

export async function getScreeningDetails(screeningId: string): Promise<(PatientScreening & { reportSummary: string; photoDataUri: string; camHeatmapDataUri?: string }) | null> {
    const docRef = doc(db, 'screenings', screeningId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
        return null;
    }
    const data = docSnap.data();
    if (!data) return null;

    const patientDetails = await getPatientDetails(data.patientId);
    if (!patientDetails) {
        return null;
    }
    return {
        screeningId: docSnap.id,
        patient: patientDetails,
        date: (data.date as Timestamp).toDate().toISOString(),
        drClassification: data.drClassification,
        confidenceScore: data.confidenceScore,
        reportSummary: data.reportSummary,
        photoDataUri: data.photoDataUri,
        bloodPressure: data.bloodPressure,
        heartRate: data.heartRate,
        hba1c: data.hba1c,
        camHeatmapDataUri: data.camHeatmapDataUri,
    };
}


export async function getScreeningsForPatient(patientId: string): Promise<PatientScreening[]> {
    // Query without ordering to avoid needing a composite index
    const q = query(collection(db, 'screenings'), where('patientId', '==', patientId));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return [];
    }
    
    const patientDetails = await getPatientDetails(patientId);
    if (!patientDetails) return [];
    
    const screenings = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            screeningId: doc.id,
            patient: patientDetails,
            date: (data.date as Timestamp).toDate().toISOString(),
            drClassification: data.drClassification,
            confidenceScore: data.confidenceScore,
            bloodPressure: data.bloodPressure,
            heartRate: data.heartRate,
            hba1c: data.hba1c,
        };
    });

    // Sort the results in-memory instead of in the query
    return screenings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export async function getMedicalNotes(patientId: string): Promise<MedicalNote[]> {
    const q = query(collection(db, 'notes'), where('patientId', '==', patientId));
    const snapshot = await getDocs(q);
        
    if (snapshot.empty) return [];
    
    const notes = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            noteId: doc.id,
            patientId: data.patientId,
            content: data.content,
            author: data.author,
            date: (data.date as Timestamp).toDate().toISOString(),
        };
    });

    // Sort the results in-memory instead of in the query
    return notes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export async function addMedicalNote(patientId: string, content: string, author: string): Promise<string> {
    if (!patientId || !content || !author) {
        throw new Error("Patient ID, content, and author are required to add a note.");
    }
    const notesCollection = collection(db, 'notes');
    const noteRef = await addDoc(notesCollection, {
        patientId,
        content,
        author,
        date: Timestamp.now(),
    });
    
    await updateDoc(noteRef, { noteId: noteRef.id });
    return noteRef.id;
}

export async function updatePatientDetails(patientId: string, data: EditProfileFormValues): Promise<void> {
    // Determine if we're updating a patient or professional
    let docRef = doc(db, 'patients', patientId);
    let docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
        docRef = doc(db, 'professionals', patientId);
        docSnap = await getDoc(docRef);
        if(!docSnap.exists()) {
            throw new Error("User not found in patients or professionals collection.");
        }
    }

    await updateDoc(docRef, {
        patientName: data.name,
        phone: data.phone,
        email: data.email,
    });
}

// Helper to get all documents from a collection
export async function getAllFromCollection(collectionName: 'patients' | 'professionals'): Promise<PatientDetails[]> {
    const collRef = collection(db, collectionName);
    const snapshot = await getDocs(collRef);
    return Promise.all(snapshot.docs.map(doc => docToPatientDetails(doc)));
}

const mockPatients = [
  { userType: 'patient' as const, name: 'Eleanor Vance', email: 'eleanor.v@example.com', phone: '+1234567890', dob: subYears(new Date(), 45), address: '123 Maple St, Springfield', gender: 'Female' as const },
  { userType: 'patient' as const, name: 'Marcus Rivera', email: 'm.rivera@example.com', phone: '+1987654321', dob: subYears(new Date(), 62), address: '456 Oak Ave, Shelbyville', gender: 'Male' as const },
  { userType: 'patient' as const, name: 'Chloe Chen', email: 'chloe.chen@example.com', phone: '+1555123456', dob: subYears(new Date(), 53), address: '789 Pine Ln, Capital City', gender: 'Female' as const },
];

const mockProfessionals = [
  { userType: 'professional' as const, name: 'Dr. Nitin Arora', email: 'dr.nitin@clinic.com', phone: '+1800111222', specialization: 'Ophthalmologist', licenseNumber: 'OP54321', address: '101 Vision Ct, Meditown', gender: 'Male' as const, password: 'password123'},
  { userType: 'professional' as const, name: 'Dr. Amrita Dahiya', email: 'dr.amrita@clinic.com', phone: '+1800333444', specialization: 'Retina Specialist', licenseNumber: 'OP65432', address: '202 Lens Ave, Healthburg', gender: 'Female' as const, password: 'password123'},
];

const mockScreeningLevels: PatientScreening['drClassification'][] = ['No DR', 'Mild', 'Moderate', 'Severe', 'Proliferative'];

export async function seedMockData() {
    console.log("Checking if seeding is needed...");

    // Seed Professionals if empty
    const profsRef = collection(db, "professionals");
    const profSnapshot = await getDocs(query(profsRef, limit(1)));
    if (profSnapshot.empty) {
        console.log("Seeding mock professionals...");
        for (const prof of mockProfessionals) {
            await addPatient(prof);
        }
    } else {
        // If professionals exist, let's just ensure they have hashed passwords
        const allProfsSnapshot = await getDocs(profsRef);
        for(const profDoc of allProfsSnapshot.docs) {
            const data = profDoc.data();
            if (data.password && !data.password.startsWith('$2a$')) {
                console.log(`Updating password for ${data.patientName}`);
                const hashedPassword = await hash(data.password, 10);
                await updateDoc(profDoc.ref, { password: hashedPassword });
            }
        }
    }

    // Seed Patients if empty
    const patientsRef = collection(db, "patients");
    const patientSnapshot = await getDocs(query(patientsRef, limit(1)));
    if (patientSnapshot.empty) {
        console.log("Seeding mock patients...");
        const patientIds: string[] = [];
        for (const patient of mockPatients) {
            const patientId = await addPatient(patient);
            patientIds.push(patientId);
        }

        // Seed Screenings for the new mock patients
        console.log("Seeding mock screenings...");
        let currentDate = new Date();
        for (const patientId of patientIds) {
            const numScreenings = Math.floor(Math.random() * 3) + 1; // 1 to 3 screenings per patient
            for (let i = 0; i < numScreenings; i++) {
                const screeningDate = addDays(currentDate, -(i * 90 + Math.random() * 30)); // Screenings every ~3-4 months
                await addScreening(patientId, {
                    drClassification: mockScreeningLevels[Math.floor(Math.random() * mockScreeningLevels.length)],
                    confidenceScore: Math.random() * (0.99 - 0.8) + 0.8,
                    photoDataUri: 'https://placehold.co/400x400.png',
                    reportSummary: 'This is an automatically generated mock screening report for demonstration purposes.',
                    bloodPressure: `${Math.floor(Math.random() * 20) + 110}/${Math.floor(Math.random() * 20) + 70}`,
                    heartRate: `${Math.floor(Math.random() * 30) + 60}`,
                    hba1c: `${(Math.random() * (9 - 5.5) + 5.5).toFixed(1)}`,
                });
            }
        }
    }

    console.log("Seeding check complete.");
}
