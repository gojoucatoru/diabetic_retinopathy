
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter, useParams } from 'next/navigation';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, User, Phone, Mail, HeartPulse, ShieldCheck, Calendar, Edit, PlusCircle, FileText, Notebook, LineChart } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getPatientDetails, getScreeningsForPatient, getMedicalNotes, addMedicalNote, updatePatientProfile } from '@/lib/actions/patients';
import type { PatientDetails, PatientScreening, MedicalNote, EditProfileFormValues } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { MedicalNotesDialog } from '@/components/medical-notes-dialog';
import { EditProfileDialog } from '@/components/edit-profile-dialog';
import { ProgressionTimelineDialog } from '@/components/progression-timeline-dialog';
import { useToast } from '@/hooks/use-toast';
import { cn, getBadgeVariant } from '@/lib/utils';


const avatarColors = [
    'bg-red-200 text-red-800',
    'bg-green-200 text-green-800',
    'bg-blue-200 text-blue-800',
    'bg-yellow-200 text-yellow-800',
    'bg-purple-200 text-purple-800',
    'bg-pink-200 text-pink-800',
    'bg-indigo-200 text-indigo-800',
    'bg-teal-200 text-teal-800',
];

const getColorForPatient = (patientId: string) => {
    let hash = 0;
    for (let i = 0; i < patientId.length; i++) {
        hash = patientId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash % avatarColors.length);
    return avatarColors[index];
}


export default function PatientProfilePage() {
  const params = useParams();
  const patientId = params.patientId as string;
  const { user, isLoading: authIsLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [patient, setPatient] = useState<PatientDetails | null>(null);
  const [screenings, setScreenings] = useState<PatientScreening[]>([]);
  const [notes, setNotes] = useState<MedicalNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotesDialogOpen, setIsNotesDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isProgressionDialogOpen, setIsProgressionDialogOpen] = useState(false);

  const getInitials = (name: string) => {
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return names[0]?.[0]?.toUpperCase() || '';
  };

  const fetchPatientData = async () => {
    if (user && patientId) {
      setIsLoading(true);
      try {
          const patientResult = await getPatientDetails(patientId);
          const screeningResult = await getScreeningsForPatient(patientId);
          const notesResult = await getMedicalNotes(patientId);

          if (patientResult.data) {
              setPatient(patientResult.data);
          } else {
              console.error(patientResult.message);
          }
          if (screeningResult.data) {
              setScreenings(screeningResult.data);
          } else {
               console.error(screeningResult.message);
          }
          if (notesResult.data) {
              setNotes(notesResult.data);
          } else {
              console.error(notesResult.message);
          }
      } catch (error) {
          console.error("Failed to fetch patient data", error);
      } finally {
          setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!authIsLoading && !user) {
      router.push('/login');
    }
  }, [user, authIsLoading, router]);

  useEffect(() => {
    fetchPatientData();
  }, [user, patientId]);
  
  const handleNewScreening = () => {
      if (!patient) return;
      localStorage.setItem('selectedPatientForUpload', JSON.stringify(patient));
      router.push('/upload');
  }

  const handleAddNote = async (noteContent: string) => {
    if (!patientId || !user) return { error: true, message: 'User not authenticated' };
    const result = await addMedicalNote(patientId, noteContent, user.patientName);
    if (result.error) {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
    } else {
        toast({ title: 'Success', description: 'Medical note added.' });
        setIsNotesDialogOpen(false);
        fetchPatientData(); // Refresh notes
    }
    return result;
  }

  const handleUpdateProfile = async (values: EditProfileFormValues) => {
    if (!patientId) return { error: true, message: 'Patient ID not found.' };
    const result = await updatePatientProfile(patientId, values);
     if (result.error) {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
    } else {
        toast({ title: 'Success', description: 'Profile updated.' });
        setIsEditDialogOpen(false);
        fetchPatientData(); // Refresh patient data
    }
    return result;
  }

  if (authIsLoading || isLoading || !patient) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-50/50">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 md:py-12 flex items-center justify-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }
  
  const avatarColorClass = getColorForPatient(patient.patientId);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto grid gap-8">
          <Card className="shadow-lg rounded-xl">
            <CardHeader className="flex flex-row justify-between items-start">
                <div className='flex items-center gap-4'>
                    <Avatar className="h-24 w-24">
                        <AvatarImage src={''} alt={patient.patientName} />
                        <AvatarFallback className={cn("text-3xl", avatarColorClass)}>
                        {getInitials(patient.patientName)}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <CardTitle className="text-3xl font-bold tracking-tight">{patient.patientName}</CardTitle>
                        <CardDescription>Patient Profile & Medical History</CardDescription>
                    </div>
                </div>
                 <Button variant="outline" size="sm" onClick={() => setIsEditDialogOpen(true)}>
                    <Edit className="mr-2 h-4 w-4" /> Edit Profile
                </Button>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-4 p-3 border rounded-lg">
                        <User className="w-5 h-5 text-primary" />
                        <div>
                            <p className="text-sm text-muted-foreground">Gender</p>
                            <p className="font-medium">{patient.gender}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-4 p-3 border rounded-lg">
                        <HeartPulse className="w-5 h-5 text-primary" />
                        <div>
                            <p className="text-sm text-muted-foreground">Age</p>
                            <p className="font-medium">{patient.age}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-4 p-3 border rounded-lg">
                        <Phone className="w-5 h-5 text-primary" />
                         <div>
                            <p className="text-sm text-muted-foreground">Contact</p>
                            <p className="font-medium">{patient.phone || 'N/A'}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-4 p-3 border rounded-lg">
                        <Mail className="w-5 h-5 text-primary" />
                         <div>
                            <p className="text-sm text-muted-foreground">Email</p>
                            <p className="font-medium">{patient.email || 'N/A'}</p>
                        </div>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="gap-2 border-t pt-6 flex-wrap">
                <Button className="flex-1 min-w-[calc(50%-0.25rem)]" onClick={handleNewScreening}>
                    <PlusCircle className="mr-2" /> New Screening
                </Button>
                <Button className="flex-1 min-w-[calc(50%-0.25rem)]" variant="secondary" onClick={() => setIsNotesDialogOpen(true)}>
                    <FileText className="mr-2" /> Add Medical Note
                </Button>
                 <Button className="w-full mt-2" variant="outline" onClick={() => setIsProgressionDialogOpen(true)} disabled={screenings.length < 2}>
                    <LineChart className="mr-2" /> View Progression Timeline
                </Button>
            </CardFooter>
          </Card>
          
          <Card className="shadow-lg rounded-xl">
             <CardHeader>
                 <CardTitle className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-primary" /> Screening History</CardTitle>
             </CardHeader>
             <CardContent>
                 {screenings.length > 0 ? (
                    <div className="space-y-6">
                        {screenings.map(screening => (
                            <div key={screening.screeningId} className="flex items-start gap-4">
                                <div className="flex flex-col items-center">
                                    <div className="p-2 bg-primary/20 rounded-full">
                                        <Calendar className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="w-px h-full bg-border mt-2"></div>
                                </div>
                                <div className="w-full pb-4 border-b last:border-b-0">
                                    <div className="flex justify-between items-center mb-1">
                                        <p className="font-semibold">{new Date(screening.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                        <Badge variant={getBadgeVariant(screening.drClassification)}>
                                            {screening.drClassification}
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground mb-2">Model Confidence: {(screening.confidenceScore * 100).toFixed(1)}%</p>
                                     <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs mt-3 text-muted-foreground border-t pt-3">
                                        <p><strong>BP:</strong> {screening.bloodPressure || 'N/A'}</p>
                                        <p><strong>Heart Rate:</strong> {screening.heartRate || 'N/A'}</p>
                                        <p><strong>HbA1c:</strong> {screening.hba1c || 'N/A'}</p>
                                    </div>
                                    <Button variant="link" className="p-0 h-auto mt-3" onClick={() => router.push(`/screenings/${screening.screeningId}`)}>View Report</Button>
                                </div>
                            </div>
                        ))}
                    </div>
                 ) : (
                     <p className="text-muted-foreground text-center py-8">No screening history found for this patient.</p>
                 )}
             </CardContent>
          </Card>

          <Card className="shadow-lg rounded-xl">
             <CardHeader>
                 <CardTitle className="flex items-center gap-2"><Notebook className="w-5 h-5 text-primary" /> Medical Notes</CardTitle>
             </CardHeader>
             <CardContent>
                 {notes.length > 0 ? (
                    <div className="space-y-4">
                        {notes.map(note => (
                             <div key={note.noteId} className="p-4 border rounded-lg bg-background">
                                <p className="text-muted-foreground">{note.content}</p>
                                <Separator className="my-2" />
                                <div className="flex justify-between items-center text-xs text-muted-foreground">
                                    <span>By: <strong>{note.author}</strong></span>
                                    <span>{new Date(note.date).toLocaleString()}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                 ) : (
                     <p className="text-muted-foreground text-center py-8">No medical notes found for this patient.</p>
                 )}
             </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
       <MedicalNotesDialog
        isOpen={isNotesDialogOpen}
        onOpenChange={setIsNotesDialogOpen}
        onSubmit={handleAddNote}
      />
       <EditProfileDialog
        isOpen={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        patient={patient}
        onSubmit={handleUpdateProfile}
      />
      <ProgressionTimelineDialog
        isOpen={isProgressionDialogOpen}
        onOpenChange={setIsProgressionDialogOpen}
        screenings={screenings}
        patientName={patient.patientName}
      />
    </div>
  );
}
