
'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

import { useAuth } from '@/hooks/use-auth';
import { getScreeningDetails } from '@/lib/actions';
import type { PatientScreening } from '@/lib/types';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Card, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Download, BrainCircuit, HeartPulse, Percent, ShieldCheck, FileText } from 'lucide-react';
import { Logo } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { getBadgeVariant } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ZoomableImage } from '@/components/ui/zoomable-image';

type ScreeningReportData = PatientScreening & { reportSummary: string, photoDataUri: string, camHeatmapDataUri?: string };

const resultExplanations: Record<string, { title: string, text: string }> = {
    'No DR': {
        title: 'No Signs of Retinopathy',
        text: 'The screening did not detect any signs of diabetic retinopathy. This is a great result. It is important to continue managing your diabetes and attending regular eye screenings as recommended by your doctor to maintain eye health.'
    },
    'Mild': {
        title: 'Early Stage Retinopathy',
        text: 'The screening found early signs of diabetic retinopathy, such as tiny bulges in the blood vessels (microaneurysms). This stage often has no symptoms but serves as an important warning sign. Careful management of blood sugar, blood pressure, and cholesterol is crucial to prevent progression.'
    },
    'Moderate': {
        title: 'Moderate Stage Retinopathy',
        text: 'The disease has progressed, and there is more significant damage to the blood vessels in your retina. At this stage, your doctor will likely recommend more frequent monitoring and may discuss treatment options to prevent further vision loss.'
    },
    'Severe': {
        title: 'Severe Stage Retinopathy',
        text: 'There is widespread damage to the retinal blood vessels, with many becoming blocked. The risk of vision loss is high. It is critical to follow up with an ophthalmologist for potential treatment to protect your sight.'
    },
    'Proliferative': {
        title: 'Advanced Stage Retinopathy',
        text: 'This is the most advanced stage, where new, fragile blood vessels have started to grow in the retina. These vessels can bleed and cause scar tissue, leading to severe vision loss or blindness. Immediate treatment from a specialist is necessary.'
    },
    'default': {
        title: 'Understanding Your Result',
        text: 'The screening has analyzed the health of your retina. Please discuss these results with your healthcare provider to understand the next steps for managing your eye health.'
    }
};


export default function ScreeningReportPage() {
  const params = useParams();
  const screeningId = params.screeningId as string;
  const { user, isLoading: authIsLoading } = useAuth();
  const router = useRouter();
  const reportRef = useRef<HTMLDivElement>(null);
  const [screening, setScreening] = useState<ScreeningReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    if (!authIsLoading && !user) {
      router.push('/login');
    }
  }, [user, authIsLoading, router]);

  useEffect(() => {
    if (user && screeningId) {
      setIsLoading(true);
      getScreeningDetails(screeningId)
        .then(result => {
          if (result.data) {
            setScreening(result.data);
          } else {
            console.error(result.message);
          }
        })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [user, screeningId]);

  const handleDownload = () => {
    const input = reportRef.current;
    if (input && screening) {
      html2canvas(input, { scale: 2, backgroundColor: null }).then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const imgProps = pdf.getImageProperties(imgData);
        const ratio = imgProps.width / imgProps.height;
        const pdfHeight = pdfWidth / ratio;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`SightRisk-Report-${screening.patient.patientName.replace(/ /g, '_')}-${new Date(screening.date).toLocaleDateString()}.pdf`);
      });
    }
  };

  if (isLoading || authIsLoading || !user) {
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

  if (!screening) {
     return (
      <div className="flex flex-col min-h-screen bg-gray-50/50">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 md:py-12 text-center">
            <h1 className="text-2xl font-bold">Report Not Found</h1>
            <p className="text-muted-foreground">The requested screening report could not be found.</p>
            <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
        </main>
        <Footer />
      </div>
    );
  }

  const ReportItem = ({ label, value }: { label: string, value: string | number | undefined }) => (
    <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-medium text-sm">{value || 'N/A'}</p>
    </div>
  );

  const explanation = resultExplanations[screening.drClassification] || resultExplanations.default;
  const formattedSummary = screening.reportSummary.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
            <Card className="shadow-2xl rounded-xl">
                 <div ref={reportRef} className="p-8 bg-background rounded-t-xl">
                    <header className="flex justify-between items-center border-b pb-4 mb-6">
                        <div className="flex items-center gap-2">
                           <Logo className="h-8 w-8 text-primary" />
                           <span className="text-2xl font-bold text-gray-800">SightRisk</span>
                        </div>
                        <div className="text-right">
                           <h1 className="font-semibold text-gray-700">Diabetic Retinopathy Screening Report</h1>
                           <p className="text-sm text-muted-foreground">Generated on {new Date().toLocaleDateString()}</p>
                        </div>
                    </header>
                    
                    <section className="border-b pb-4 mb-6">
                        <div className="grid grid-cols-2 gap-8">
                            <div>
                                <h2 className="text-sm font-semibold uppercase text-primary tracking-wider mb-2 border-b-2 border-primary/50 pb-1">Patient Information</h2>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                    <ReportItem label="Patient Name" value={screening.patient.patientName} />
                                    <ReportItem label="Gender" value={screening.patient.gender} />
                                    <ReportItem label="Age" value={screening.patient.age} />
                                    <ReportItem label="Submission Date" value={new Date(screening.date).toLocaleString()} />
                                </div>
                            </div>
                             <div>
                                <h2 className="text-sm font-semibold uppercase text-primary tracking-wider mb-2 border-b-2 border-primary/50 pb-1">General Information</h2>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                   <ReportItem label="Referring Location" value="SightRisk Clinic" />
                                   <ReportItem label="Referring Provider" value={user.patientName} />
                                   <ReportItem label="Screening ID" value={screening.screeningId.substring(0, 8)} />
                                   <ReportItem label="Dilation Status" value="Not Stated" />
                                </div>
                            </div>
                        </div>
                    </section>
                    
                    <section className="border-b pb-6 mb-6">
                        <h2 className="text-sm font-semibold uppercase text-primary tracking-wider mb-3 border-b-2 border-primary/50 pb-1">Diabetic Retinopathy Screening Summary</h2>
                        <div className="space-y-6">
                            <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mx-auto max-w-2xl">
                                    <DialogTrigger asChild>
                                        <div className="cursor-pointer">
                                            <h3 className="text-center font-semibold mb-2">Original Image</h3>
                                            <div className="relative aspect-[4/3] rounded-lg overflow-hidden border-2 border-gray-200">
                                                <Image src={screening.photoDataUri} alt="Original fundus" layout="fill" objectFit="contain" />
                                            </div>
                                        </div>
                                    </DialogTrigger>
                                    {screening.camHeatmapDataUri && (
                                        <DialogTrigger asChild>
                                            <div className="cursor-pointer">
                                                <h3 className="text-center font-semibold mb-2">AI Heatmap</h3>
                                                <div className="relative aspect-[4/3] rounded-lg overflow-hidden border-2 border-gray-200">
                                                    <Image src={screening.camHeatmapDataUri} alt="AI heatmap" layout="fill" objectFit="contain" />
                                                </div>
                                            </div>
                                        </DialogTrigger>
                                    )}
                                </div>
                                <DialogContent className="max-w-5xl h-[80vh]">
                                    <DialogHeader>
                                    <DialogTitle>Image Comparison</DialogTitle>
                                    <DialogDescription>
                                        Side-by-side view of the original retinal scan and the AI-generated heatmap. You can zoom and pan each image.
                                    </DialogDescription>
                                    </DialogHeader>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[calc(100%-4rem)]">
                                        <div className="flex flex-col h-full">
                                            <h3 className="text-center font-semibold mb-2">Original Image</h3>
                                            <div className="relative flex-1">
                                                <ZoomableImage src={screening.photoDataUri} alt="Original fundus" />
                                            </div>
                                        </div>
                                        <div className="flex flex-col h-full">
                                            <h3 className="text-center font-semibold mb-2">AI Heatmap</h3>
                                            <div className="relative flex-1">
                                                {screening.camHeatmapDataUri ? (
                                                    <ZoomableImage src={screening.camHeatmapDataUri} alt="AI heatmap" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-lg">
                                                        <p className="text-muted-foreground">Heatmap not available</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </DialogContent>
                            </Dialog>

                            <div className='space-y-4 max-w-xl mx-auto'>
                                <div className="flex justify-between items-center">
                                    <h3 className="font-semibold text-lg flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-primary" />Classification</h3>
                                    <Badge variant={getBadgeVariant(screening.drClassification)} className="text-base px-3 py-1">{screening.drClassification}</Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <h3 className="font-semibold text-lg flex items-center gap-2"><Percent className="w-5 h-5 text-primary" />Model Confidence</h3>
                                    <span className="font-semibold text-lg">{(screening.confidenceScore * 100).toFixed(2)}%</span>
                                </div>

                                <Separator className="my-4" />

                                <div>
                                    <h3 className="font-semibold text-lg flex items-center gap-2 mb-2"><FileText className="w-5 h-5 text-primary" />Report Summary</h3>
                                    <p className="text-sm text-muted-foreground" dangerouslySetInnerHTML={{ __html: formattedSummary }}></p>
                                </div>
                            </div>
                        </div>
                    </section>

                     <section className="border-b pb-4 mb-6">
                        <h2 className="text-sm font-semibold uppercase text-primary tracking-wider mb-2 border-b-2 border-primary/50 pb-1">Vitals & Glycemic Control</h2>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                            <div className="flex items-center gap-2 p-2 border rounded-lg">
                                <HeartPulse className="w-5 h-5 text-primary" />
                                <div>
                                    <p className="text-xs text-muted-foreground">Blood Pressure</p>
                                    <p className="font-medium">{screening.bloodPressure || 'N/A'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 p-2 border rounded-lg">
                                <HeartPulse className="w-5 h-5 text-primary" />
                                <div>
                                    <p className="text-xs text-muted-foreground">Heart Rate</p>
                                    <p className="font-medium">{screening.heartRate || 'N/A'} bpm</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 p-2 border rounded-lg">
                                <HeartPulse className="w-5 h-5 text-primary" />
                                <div>
                                    <p className="text-xs text-muted-foreground">HbA1c</p>
                                    <p className="font-medium">{screening.hba1c || 'N/A'} %</p>
                                </div>
                            </div>
                        </div>
                     </section>

                    <section className="border-b pb-6 mb-6">
                        <h2 className="text-sm font-semibold uppercase text-primary tracking-wider mb-2 border-b-2 border-primary/50 pb-1">Understanding Your Results</h2>
                        <div className="flex items-start gap-4">
                            <div className="p-2 bg-primary/10 rounded-full mt-1">
                                <BrainCircuit className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-800">{explanation.title}</h3>
                                <p className="text-sm text-muted-foreground">{explanation.text}</p>
                            </div>
                        </div>
                    </section>

                     <section>
                        <h2 className="text-sm font-semibold uppercase text-primary tracking-wider mb-2 border-b-2 border-primary/50 pb-1">Plan and Recommendations</h2>
                        <p className="text-sm text-muted-foreground">
                            Within 3-6 month referral to ophthalmologist for evaluation of referable diabetic retinopathy. As per ADA recommendations, emphasize the importance of controlling blood sugar, cholesterol, and blood pressure as well the importance of routine follow-up with an ophthalmologist regardless of whether visual symptoms are present or absent.
                        </p>
                    </section>
                </div>

                <CardFooter className="p-6 bg-gray-50/70 rounded-b-xl border-t">
                    <Button onClick={handleDownload} className="w-full bg-accent hover:bg-accent/90">
                        <Download className="mr-2 h-4 w-4" />
                        Download PDF Report
                    </Button>
                </CardFooter>
            </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
