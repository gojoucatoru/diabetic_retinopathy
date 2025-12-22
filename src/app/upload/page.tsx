
'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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
import type { PatientDetails, PatientFormValues, DetectDiabeticRetinopathyOutput } from '@/lib/types';
import { ModelService } from '@/services/ml-model-service';

export default function UploadPage() {
  const { toast } = useToast();
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [patientProfiles, setPatientProfiles] = useState<PatientDetails[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientDetails | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isFindingPatient, startFindingTransition] = useTransition();
  const [analysisResult, setAnalysisResult] = useState<DetectDiabeticRetinopathyOutput | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [submittedData, setSubmittedData] = useState<PatientFormValues | null>(null);
  const [isModelReady, setIsModelReady] = useState(false);

  useEffect(() => {
    // Pre-load the model as soon as the page is mounted
    ModelService.getInstance().then(() => {
      setIsModelReady(true);
      console.log("AI model is pre-loaded and ready.");
    }).catch(error => {
      console.error("Failed to pre-load AI model:", error);
      toast({
        variant: 'destructive',
        title: 'Model Load Error',
        description: 'The AI analysis model could not be loaded. Please try refreshing the page.',
        duration: Infinity
      });
    });
  }, [toast]);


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
    setSubmittedData(null);
  };

  const handleAnalysis = async (values: PatientFormValues) => {
    if (!selectedPatient) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setSubmittedData(null);

    try {
        // Step 1: Run analysis on the client side using the pre-loaded model
        const clientAnalysisOutput = await ModelService.analyzeWithCustomModel({
            ...selectedPatient,
            photoDataUri: values.photoDataUri,
            hba1c: values.hba1c,
            bloodPressure: values.bloodPressure,
        });

        // Step 2: Prepare data for server action
        const serverPayload = {
            ...values,
            drClassification: clientAnalysisOutput.drClassification,
            confidenceScore: clientAnalysisOutput.confidenceScore,
            reportSummary: clientAnalysisOutput.reportSummary,
        };

        // Step 3: Call server action to save data
        const result = await analyzePatientData(serverPayload);

        if (result.error) {
             toast({ variant: 'destructive', title: 'Error', description: result.message });
        } else {
            // Set the result for display
            setAnalysisResult(clientAnalysisOutput);
            setSubmittedData(values); // Store submitted vitals and image URI
            toast({ title: 'Success', description: 'Analysis complete and report generated.' });
        }

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred during analysis.";
        toast({ variant: 'destructive', title: 'Analysis Failed', description: errorMessage });
    } finally {
        setIsAnalyzing(false);
    }
  }

  const handleDownloadReport = () => {
    if (!analysisResult || !selectedPatient || !user || !submittedData) {
        toast({ variant: 'destructive', title: 'Error', description: 'Required data is missing for the report.' });
        return;
    }

    const doc = new jsPDF();
    const { drClassification, confidenceScore, reportSummary } = analysisResult;
    const pageWidth = doc.internal.pageSize.getWidth();
    let finalY = 0;

    // Header
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('SightRisk - AI Eye Screening Report', pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Screening Date: ${new Date().toLocaleDateString()}`, pageWidth / 2, 28, { align: 'center' });
    doc.setDrawColor(34, 197, 94); // Primary color
    doc.line(20, 32, pageWidth - 20, 32);

    // Patient & Provider Info
    autoTable(doc, {
        startY: 40,
        body: [
            [
                { content: 'Patient Information', styles: { fontStyle: 'bold', fillColor: '#f0fdf4' } },
                { content: 'Provider Information', styles: { fontStyle: 'bold', fillColor: '#f0fdf4' } }
            ],
            [ `Name: ${selectedPatient.patientName}\nAge: ${selectedPatient.age}\nGender: ${selectedPatient.gender}`, `Name: ${user.patientName}\nLocation: SightRisk Clinic` ],
        ],
        theme: 'grid', styles: { cellPadding: 3, fontSize: 10 },
    });
    finalY = (doc as any).lastAutoTable.finalY;

    // Image Analysis Result
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Image Analysis Result', 20, finalY + 15);
    autoTable(doc, {
        startY: finalY + 20,
        body: [
            ['AI Classification:', drClassification],
            ['Model Confidence:', `${(confidenceScore * 100).toFixed(2)}%`],
        ],
        theme: 'plain', styles: { fontSize: 11, cellPadding: 2 },
    });
    finalY = (doc as any).lastAutoTable.finalY;

    // Multimodal Insights Section
    const summaryParts = reportSummary.split(' The assessment was adjusted based on additional risk factors, including: ');
    const confidenceMatch = summaryParts[0].match(/with a confidence of ([\d.]+)/);
    const originalConfidence = confidenceMatch ? parseFloat(confidenceMatch[1]) : null;
    const adjustment = originalConfidence ? confidenceScore - originalConfidence : 0;
    
    if (summaryParts.length > 1) {
        const riskFactorsText = summaryParts[1].split('.')[0];
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Multimodal Insights', 20, finalY + 15);
        autoTable(doc, {
            startY: finalY + 20,
            body: [[`The model's confidence was adjusted by ${(adjustment * 100).toFixed(1)}% based on the following clinical risk factors: ${riskFactorsText}`]],
            theme: 'plain', styles: { fontSize: 11, cellPadding: 2 },
        });
        finalY = (doc as any).lastAutoTable.finalY;
    }

    // Vitals Section
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Vitals & Glycemic Control', 20, finalY + 15);
    autoTable(doc, {
        startY: finalY + 20,
        body: [[
            `Blood Pressure: ${submittedData.bloodPressure || 'N/A'}`,
            `Heart Rate: ${submittedData.heartRate || 'N/A'}`,
            `HbA1c: ${submittedData.hba1c ? `${submittedData.hba1c}%` : 'N/A'}`,
        ]],
        theme: 'plain', styles: { fontSize: 11, cellPadding: 2 },
    });
    finalY = (doc as any).lastAutoTable.finalY;

    // Summary & Recommendations
    const baseSummary = summaryParts[0].replace(/ with a confidence of [\d.]+/, '') + '.';
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Summary & Recommendations', 20, finalY + 15);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    const summaryLines = doc.splitTextToSize(baseSummary, pageWidth - 40);
    doc.text(summaryLines, 20, finalY + 22);

    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(9);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, 285, { align: 'center' });
        doc.text('This is an AI-generated report and requires confirmation by a qualified medical professional.', pageWidth / 2, 290, { align: 'center' });
    }

    doc.save(`sightrisk-report-${selectedPatient.patientId}.pdf`);
  };
  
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

  const formDisabled = isAnalyzing || !isModelReady;
  const analysisButtonText = !isModelReady ? 'Model Loading...' : (isAnalyzing ? 'Analyzing...' : 'Analyze Retinopathy');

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
                      isAnalyzing={formDisabled}
                      analysisButtonText={analysisButtonText}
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
                    <AnalysisForm onFindPatient={handleFindPatient} isAnalyzing={formDisabled} onAnalysisSubmit={handleAnalysis} analysisButtonText={analysisButtonText} />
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
            ) : analysisResult && submittedData ? (
              <ResultsCard 
                analysisResult={analysisResult} 
                vitals={{
                    bloodPressure: submittedData.bloodPressure,
                    heartRate: submittedData.heartRate,
                    hba1c: submittedData.hba1c,
                }}
                fundusImageUri={submittedData.photoDataUri}
                onDownload={handleDownloadReport} 
               />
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
