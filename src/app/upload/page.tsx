
'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { analyzePatientData, findPatientProfiles } from '@/lib/actions';
import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { AnalysisForm } from '@/components/analysis-form';
import { ResultsCard } from '@/components/results-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Lightbulb, User, Loader2 } from 'lucide-react';
import { PatientSelectionDialog } from '@/components/patient-selection-dialog';
import type { PatientDetails, PatientFormValues } from '@/lib/types';
import { analyzeWithCustomModel } from '@/services/ml-model-service';
import type { FormState } from '@/lib/actions';


export default function UploadPage() {
  const { toast } = useToast();
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [patientProfiles, setPatientProfiles] = useState<PatientDetails[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientDetails | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isFindingPatient, startFindingTransition] = useTransition();
  const [analysisResult, setAnalysisResult] = useState<FormState | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);


  useEffect(() => {
    // Check for a pre-selected patient from localStorage on component mount
    const preselectedPatientJSON = localStorage.getItem('selectedPatientForUpload');
    if (preselectedPatientJSON) {
      try {
        const preselectedPatient = JSON.parse(preselectedPatientJSON);
        setSelectedPatient(preselectedPatient);
      } catch (e) {
        console.error("Failed to parse pre-selected patient", e);
      } finally {
        // Clean up the item from localStorage
        localStorage.removeItem('selectedPatientForUpload');
      }
    }
  }, []);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);


  const handleFindPatient = async (phoneNumber: string) => {
    if (!phoneNumber) {
        toast({ variant: 'destructive', title: 'Error', description: 'Please enter a Phone Number.' });
        return;
    }
    startFindingTransition(async () => {
        const result = await findPatientProfiles(phoneNumber);
        if (result.error) {
          toast({ variant: 'destructive', title: 'Error', description: result.message });
          return;
        }

        if (result.data?.length === 1) {
          setSelectedPatient(result.data[0]);
        } else if (result.data && result.data.length > 1) {
          setPatientProfiles(result.data);
          setIsDialogOpen(true);
        } else {
            toast({ variant: 'default', title: 'Not Found', description: 'No patient profiles found for that phone number.' });
        }
    });
  };

  const handleSelectPatient = (patient: PatientDetails) => {
    setSelectedPatient(patient);
    setIsDialogOpen(false);
  };

  const handleReset = () => {
    setSelectedPatient(null);
    setPatientProfiles([]);
    setAnalysisResult(null);
  };

  const handleAnalysis = async (values: PatientFormValues) => {
    if (!selectedPatient) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
        // Step 1: Run analysis on the client side
        const analysisOutput = await analyzeWithCustomModel({
            ...selectedPatient,
            photoDataUri: values.photoDataUri,
        });

        // Step 2: Prepare data for server action
        const serverPayload = {
            ...values,
            drClassification: analysisOutput.drClassification,
            confidenceScore: analysisOutput.confidenceScore,
            reportSummary: analysisOutput.reportSummary,
        };

        // Step 3: Call server action to save data
        const result = await analyzePatientData(serverPayload);

        if (result.error) {
             toast({ variant: 'destructive', title: 'Error', description: result.message });
        } else {
            // Set the result for display
            setAnalysisResult(result);
            toast({ title: 'Success', description: 'Analysis complete and report generated.' });
        }

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred during analysis.";
        toast({ variant: 'destructive', title: 'Analysis Failed', description: errorMessage });
    } finally {
        setIsAnalyzing(false);
    }
  }
  
  if (isLoading || !user) {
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

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start">
          <Card className="shadow-lg rounded-xl">
            <CardHeader>
              <CardTitle className="text-2xl font-bold tracking-tight text-gray-800 sm:text-3xl">Upload & Analyze</CardTitle>
            </CardHeader>
            <CardContent>
              {selectedPatient ? (
                 <div className="space-y-4">
                    <div className="p-4 border rounded-lg bg-primary/10">
                        <h3 className="font-semibold flex items-center gap-2 mb-2"><User className="w-5 h-5 text-primary" />Selected Patient</h3>
                        <p><strong>Name:</strong> {selectedPatient.patientName}</p>
                        <p><strong>Age:</strong> {selectedPatient.age}</p>
                        <p><strong>Gender:</strong> {selectedPatient.gender}</p>
                    </div>
                    <p className="text-muted-foreground">Now, please enter the patient's vitals and upload their fundus image.</p>
                    <AnalysisForm 
                      onFindPatient={handleFindPatient} 
                      onAnalysisSubmit={handleAnalysis}
                      isAnalyzing={isAnalyzing}
                      patientId={selectedPatient.patientId} 
                      onResetPatient={handleReset}
                      onViewHistory={() => router.push(`/patients/${selectedPatient.patientId}`)}
                    />
                </div>
              ) : (
                <>
                <p className="text-muted-foreground mb-6">
                    Enter the patient's phone number to find their profile, then upload their fundus image.
                </p>
                {isFindingPatient ? (
                    <div className="flex items-center justify-center h-24">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        <span className="ml-2">Finding patient...</span>
                    </div>
                ) : (
                    <AnalysisForm onFindPatient={handleFindPatient} isAnalyzing={isAnalyzing} onAnalysisSubmit={handleAnalysis} />
                )}
                </>
              )}
            </CardContent>
          </Card>

          <div className="sticky top-24">
            {isAnalyzing ? (
                 <Card className="shadow-lg rounded-xl bg-primary/10 border-primary/20 flex flex-col items-center justify-center min-h-[400px]">
                    <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
                    <CardTitle className="text-2xl font-bold text-gray-800">Analyzing Image...</CardTitle>
                    <CardContent className="text-center mt-2">
                        <p className="text-muted-foreground">
                            The AI model is processing the fundus image. This may take a moment.
                        </p>
                    </CardContent>
                </Card>
            ) : analysisResult?.data ? (
              <ResultsCard data={analysisResult.data} />
            ) : (
              <Card className="shadow-lg rounded-xl bg-primary/10 border-primary/20">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="p-3 rounded-full bg-primary/20">
                    <Lightbulb className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-gray-800">Awaiting Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Your analysis results will appear here once you submit the patient&apos;s data and fundus image. The AI model will classify the image and provide a detailed report.
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-muted-foreground list-disc list-inside">
                    <li>Classification (No DR, Mild, Moderate, Severe, Proliferative)</li>
                    <li>Confidence Score</li>
                    <li>Detailed Report Summary</li>
                    <li>Downloadable PDF Report</li>
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
      <PatientSelectionDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        patients={patientProfiles}
        onSelectPatient={handleSelectPatient}
      />
      <Footer />
    </div>
  );
}
