
'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Download, BrainCircuit, ShieldCheck, FileText, Percent, HeartPulse } from 'lucide-react';
import type { FormState } from '@/lib/actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { getBadgeVariant } from '@/lib/utils';
import { Logo } from './icons';
import { useAuth } from '@/hooks/use-auth';


type ResultsCardProps = {
  data: NonNullable<FormState['data']>;
};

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

export function ResultsCard({ data }: ResultsCardProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const handleDownload = () => {
    const input = reportRef.current;
    if (input) {
      html2canvas(input, { scale: 2, backgroundColor: null }).then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const imgProps = pdf.getImageProperties(imgData);
        const ratio = imgProps.width / imgProps.height;
        const pdfHeight = pdfWidth / ratio;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`SightRisk-Report-${data.patient.patientName.replace(/ /g, '_')}-${new Date().toLocaleDateString()}.pdf`);
      });
    }
  };
  
  const ReportItem = ({ label, value }: { label: string, value: string | number | undefined }) => (
    <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-medium text-sm">{value || 'N/A'}</p>
    </div>
  );

  const explanation = resultExplanations[data.drClassification] || resultExplanations.default;
  const formattedSummary = data.reportSummary.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  return (
    <Card className="shadow-lg rounded-xl animate-in fade-in-50 duration-500">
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
                            <ReportItem label="Patient Name" value={data.patient.patientName} />
                            <ReportItem label="Gender" value={data.patient.gender} />
                            <ReportItem label="Age" value={data.patient.age} />
                            <ReportItem label="Submission Date" value={new Date().toLocaleString()} />
                        </div>
                    </div>
                        <div>
                        <h2 className="text-sm font-semibold uppercase text-primary tracking-wider mb-2 border-b-2 border-primary/50 pb-1">General Information</h2>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                            <ReportItem label="Referring Location" value="SightRisk Clinic" />
                            <ReportItem label="Referring Provider" value={user?.patientName} />
                            <ReportItem label="Screening ID" value={'N/A (Unsaved)'} />
                            <ReportItem label="Dilation Status" value="Not Stated" />
                        </div>
                    </div>
                </div>
            </section>

             <section className="border-b pb-6 mb-6">
                <h2 className="text-sm font-semibold uppercase text-primary tracking-wider mb-3 border-b-2 border-primary/50 pb-1">Diabetic Retinopathy Screening Summary</h2>
                <div className="space-y-6">
                    <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden border-2 border-gray-200 mx-auto max-w-md">
                        <Image src={data.patient.photoDataUri} alt="Analyzed fundus" layout="fill" objectFit="cover" data-ai-hint="retina scan" />
                        <p className="absolute bottom-0 w-full text-center text-xs text-white bg-black/50 py-1">Fundus Image</p>
                    </div>

                    <div className='space-y-4 max-w-xl mx-auto'>
                        <div className="flex justify-between items-center">
                            <h3 className="font-semibold text-lg flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-primary" />Classification</h3>
                            <Badge variant={getBadgeVariant(data.drClassification)} className="text-base px-3 py-1">{data.drClassification}</Badge>
                        </div>
                        <div className="flex justify-between items-center">
                            <h3 className="font-semibold text-lg flex items-center gap-2"><Percent className="w-5 h-5 text-primary" />Model Confidence</h3>
                            <span className="font-semibold text-lg">{(data.confidenceScore * 100).toFixed(2)}%</span>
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
                            <p className="font-medium">{data.patient.bloodPressure || 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 border rounded-lg">
                        <HeartPulse className="w-5 h-5 text-primary" />
                        <div>
                            <p className="text-xs text-muted-foreground">Heart Rate</p>
                            <p className="font-medium">{data.patient.heartRate ? `${data.patient.heartRate} bpm` : 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 border rounded-lg">
                        <HeartPulse className="w-5 h-5 text-primary" />
                        <div>
                            <p className="text-xs text-muted-foreground">HbA1c</p>
                            <p className="font-medium">{data.patient.hba1c ? `${data.patient.hba1c} %` : 'N/A'}</p>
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
  );
}
