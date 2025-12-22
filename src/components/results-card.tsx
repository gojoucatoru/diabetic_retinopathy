
'use client';

import type { DetectDiabeticRetinopathyOutput } from '@/lib/types';
import {
    ShieldCheck,
    Percent,
    FileText,
    BrainCircuit,
    ClipboardList,
    Download,
    HeartPulse,
    ThumbsUp,
    AlertTriangle as AlertTriangleIcon,
    Eye,
    Layers,
    Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { useState } from 'react';
import { ModelService } from '@/services/ml-model-service';
import { useToast } from '@/hooks/use-toast';


interface ResultsCardProps {
  analysisResult: DetectDiabeticRetinopathyOutput;
  vitals: {
    bloodPressure?: string;
    heartRate?: string;
    hba1c?: string;
  };
  fundusImageUri: string;
  onDownload: () => void;
}

const classificationSeverity: Record<DetectDiabeticRetinopathyOutput['drClassification'], 'destructive' | 'warning' | 'success'> = {
    'Proliferative': 'destructive',
    'Severe': 'destructive',
    'Moderate': 'destructive',
    'Mild': 'warning',
    'No DR': 'success',
};

const classificationDescription: Record<DetectDiabeticRetinopathyOutput['drClassification'], string> = {
    'No DR': 'No signs of diabetic retinopathy were detected.',
    'Mild': 'Early signs of DR, such as microaneurysms, were detected.',
    'Moderate': 'More significant signs of DR are present.',
    'Severe': 'Widespread damage to the retinal blood vessels, with many becoming blocked. The risk of vision loss is high.',
    'Proliferative': 'Advanced stage with new, fragile blood vessels, posing a high risk to vision.',
};

const planAndRecommendations: Record<DetectDiabeticRetinopathyOutput['drClassification'], string> = {
    'No DR': 'Continue with routine annual screenings as per ADA guidelines. Maintain good control of blood sugar, blood pressure, and cholesterol to minimize future risk.',
    'Mild': 'A follow-up with an ophthalmologist is recommended within 6-12 months. Emphasize strict glycemic, blood pressure, and lipid control to slow progression.',
    'Moderate': 'Referral to an ophthalmologist is recommended within 3-6 months for a comprehensive dilated eye exam and potential intervention. Optimizing metabolic control is crucial.',
    'Severe': 'Within 3-6 month referral to ophthalmologist for evaluation of referable diabetic retinopathy. As per ADA recommendations, emphasize the importance of controlling blood sugar, cholesterol, and blood pressure as well the importance of routine follow-up with an ophthalmologist regardless of whether visual symptoms are present or absent.',
    'Proliferative': 'Immediate/urgent referral to a retinal specialist is required for treatment, likely including laser therapy or anti-VEGF injections, to manage neovascularization and preserve sight.',
};

const legendData = [
  { color: 'bg-red-500', label: 'EX' },
  { color: 'bg-green-500', label: 'HE' },
  { color: 'bg-yellow-400', label: 'MA' },
  { color: 'bg-blue-500', label: 'SE' },
];

export function ResultsCard({ analysisResult, vitals, fundusImageUri, onDownload }: ResultsCardProps) {
    const { toast } = useToast();
    const { drClassification, confidenceScore, reportSummary, camHeatmapDataUri } = analysisResult;
    const [view, setView] = useState<'original' | 'heatmap' | 'segmentation'>('heatmap');
    const [segmentedImageUri, setSegmentedImageUri] = useState<string | null>(null);
    const [isSegmenting, setIsSegmenting] = useState(false);


    // Enhanced parsing to separate risk factors, protective factors, and the base summary.
    const baseSummaryMatch = reportSummary.match(/classified it as \*\*.*?\*\* with a confidence of [\d.]+./);
    const baseSummary = baseSummaryMatch ? baseSummaryMatch[0] : 'The model analyzed the fundus image.';

    const riskFactorsMatch = reportSummary.match(/additional risk factors, including: (.*?)\./);
    const riskFactors = riskFactorsMatch ? riskFactorsMatch[1].split(', ') : [];

    const goodFactorsMatch = reportSummary.match(/protective factors are at good levels: (.*?)\./);
    const goodFactors = goodFactorsMatch ? goodFactorsMatch[1].split(', ') : [];
    
    const confidenceMatch = reportSummary.match(/with a confidence of ([\d.]+)/);
    const originalConfidence = confidenceMatch ? parseFloat(confidenceMatch[1]) : null;
    const adjustment = originalConfidence ? confidenceScore - originalConfidence : 0;

    const handleSegmentLesions = async () => {
        setIsSegmenting(true);
        try {
            const resultUri = await ModelService.segmentLesions(fundusImageUri);
            setSegmentedImageUri(resultUri);
            setView('segmentation');
            toast({ title: 'Success', description: 'Lesion segmentation complete.' });
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred during segmentation.";
            toast({ variant: 'destructive', title: 'Segmentation Failed', description: errorMessage });
        } finally {
            setIsSegmenting(false);
        }
    };
    
    const getCurrentImage = () => {
        if (view === 'segmentation' && segmentedImageUri) return segmentedImageUri;
        if (view === 'heatmap' && camHeatmapDataUri) return camHeatmapDataUri;
        return fundusImageUri;
    }

    const getImageLabel = () => {
        if (view === 'segmentation' && segmentedImageUri) return 'Lesion Segmentation Map';
        if (view === 'heatmap' && camHeatmapDataUri) return 'AI Attention Heatmap';
        return 'Original Fundus Image';
    }


  return (
    <Card className="w-full shadow-lg rounded-xl overflow-hidden border">
      <CardHeader className="p-0 relative bg-black">
        <img 
            src={getCurrentImage()} 
            alt="Fundus" 
            className="w-full h-48 object-contain" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-2 left-4">
             {view === 'segmentation' ? (
                <div className="flex flex-wrap gap-x-3 gap-y-1 items-center rounded-lg bg-black/60 p-1.5 backdrop-blur-sm">
                  <span className="text-xs font-semibold text-white mr-2">Legend:</span>
                  {legendData.map(item => (
                    <div key={item.label} className="flex items-center gap-1.5">
                      <div className={`w-3 h-3 rounded-full ${item.color}`} />
                      <span className="text-white text-xs font-mono">{item.label}</span>
                    </div>
                  ))}
                </div>
            ) : (
                 <span className="text-xs font-semibold bg-black/50 text-white py-1 px-2 rounded-md">
                    {getImageLabel()}
                </span>
            )}
        </div>
        <div className="absolute top-2 right-2 flex flex-col gap-1">
             <Button 
                size="sm" 
                variant="ghost"
                className="bg-black/50 text-white hover:bg-black/75 h-auto p-1.5"
                onClick={() => setView('original')}
                disabled={view === 'original'}
            >
                <Eye className="w-4 h-4" />
            </Button>
            {camHeatmapDataUri && (
                <Button 
                    size="sm"
                    variant="ghost" 
                    className="bg-black/50 text-white hover:bg-black/75 h-auto p-1.5"
                    onClick={() => setView('heatmap')}
                    disabled={view === 'heatmap'}
                >
                    <BrainCircuit className="w-4 h-4" />
                </Button>
            )}
             {segmentedImageUri && (
                <Button 
                    size="sm"
                    variant="ghost"
                    className="bg-black/50 text-white hover:bg-black/75 h-auto p-1.5"
                    onClick={() => setView('segmentation')}
                    disabled={view === 'segmentation'}
                >
                    <Layers className="w-4 h-4" />
                </Button>
            )}
        </div>
      </CardHeader>
      <CardContent className="p-5 space-y-5 bg-white">
        
        <div className="space-y-4">
            <InfoRow icon={ShieldCheck} label="Classification">
                <Badge variant={classificationSeverity[drClassification]} className="text-sm">
                    {drClassification}
                </Badge>
            </InfoRow>
            <InfoRow icon={Percent} label="Model Confidence">
                <span className="font-semibold text-lg text-gray-800">{(confidenceScore * 100).toFixed(2)}%</span>
            </InfoRow>
             <div className="pt-1">
                <InfoRow icon={FileText} label="Report Summary" />
                <p className="text-sm text-gray-600 pl-8">{baseSummary}</p>
            </div>
        </div>

        <Separator />
        
        <Section title="Multimodal Insights">
            <div className="space-y-4">
                {riskFactors.length > 0 && (
                    <div className="flex items-start gap-4">
                        <AlertTriangleIcon className="w-6 h-6 text-red-500 flex-shrink-0 mt-1" />
                        <div>
                            <h4 className="font-semibold text-gray-800">Risk Factors Identified</h4>
                            <p className="text-sm text-gray-600">
                                The confidence score was increased by <span className="font-bold text-red-600">{(adjustment * 100).toFixed(1)}%</span> due to factors that may elevate the risk of DR progression:
                            </p>
                            <ul className="list-disc list-inside mt-2 space-y-1 text-xs text-gray-500">
                                {riskFactors.map((factor, index) => (
                                    <li key={index}><span className="capitalize">{factor.trim()}</span></li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}
                 {goodFactors.length > 0 && (
                    <div className="flex items-start gap-4">
                        <ThumbsUp className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                        <div>
                            <h4 className="font-semibold text-gray-800">Well-Managed Factors</h4>
                            <p className="text-sm text-gray-600">
                               The following modalities are well-managed and contribute positively to ocular health:
                            </p>
                            <ul className="list-disc list-inside mt-2 space-y-1 text-xs text-gray-500">
                                {goodFactors.map((factor, index) => (
                                    <li key={index}><span className="capitalize">{factor.trim()}</span></li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}
                 {camHeatmapDataUri && (
                    <div className="flex items-start gap-4 pt-2">
                        <Eye className="w-6 h-6 text-blue-500 flex-shrink-0 mt-1" />
                        <div>
                            <h4 className="font-semibold text-gray-800">AI Attention Heatmap</h4>
                            <p className="text-sm text-gray-600">
                                The heatmap overlay on the fundus image visualizes where the AI model focused its attention to arrive at the classification. Areas in red indicate the most influential regions. Use the toggle button on the image to switch views.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </Section>
        
        <Separator />
        
        <Section title="Vitals & Glycemic Control">
            <div className="grid grid-cols-3 gap-3">
                <VitalCard icon={HeartPulse} label="Blood Pressure" value={vitals.bloodPressure || 'N/A'} />
                <VitalCard icon={HeartPulse} label="Heart Rate" value={vitals.heartRate || 'N/A'} />
                <VitalCard icon={HeartPulse} label="HbA1c" value={vitals.hba1c ? `${vitals.hba1c}%` : 'N/A'} />
            </div>
        </Section>

        <Separator />
        
        <Section title="Understanding Your Results">
             <div className="flex items-start gap-4">
                <BrainCircuit className="w-8 h-8 text-blue-500 flex-shrink-0" />
                <div>
                    <h4 className="font-bold text-gray-800">{`${drClassification} Stage Retinopathy`}</h4>
                    <p className="text-sm text-gray-600">{classificationDescription[drClassification]}</p>
                </div>
            </div>
        </Section>

        <Separator />

        <Section title="Plan and Recommendations">
            <div className="flex items-start gap-4">
                 <ClipboardList className="w-8 h-8 text-blue-500 flex-shrink-0" />
                 <div>
                    <p className="text-sm text-gray-600">{planAndRecommendations[drClassification]}</p>
                 </div>
            </div>
        </Section>
      </CardContent>
       <CardFooter className="p-4 bg-gray-50/70 border-t flex flex-col gap-2">
            <Button onClick={onDownload} className="w-full">
                <Download className="mr-2 h-4 w-4" />
                Download PDF Report
            </Button>
            <Button onClick={handleSegmentLesions} disabled={isSegmenting} className="w-full" variant="outline">
                {isSegmenting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Layers className="mr-2 h-4 w-4" />
                )}
                {isSegmenting ? 'Segmenting...' : 'Segment Lesions'}
            </Button>
        </CardFooter>
    </Card>
  );
}

// Helper Components for consistent styling
const InfoRow = ({ icon: Icon, label, children }: { icon: React.ElementType, label: string, children?: React.ReactNode }) => (
    <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
            <Icon className="w-5 h-5 text-blue-500" />
            <span className="font-medium text-gray-700">{label}</span>
        </div>
        {children}
    </div>
);

const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
    <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase text-blue-500/80 tracking-wider">{title}</h3>
        {children}
    </div>
);

const VitalCard = ({ icon: Icon, label, value }: { icon: React.ElementType, label: string, value: string }) => (
    <div className="p-3 rounded-lg border bg-gray-50 flex items-center gap-3">
        <Icon className="w-5 h-5 text-blue-400" />
        <div>
            <p className="text-xs text-gray-500">{label}</p>
            <p className="font-bold text-sm text-gray-800">{value}</p>
        </div>
    </div>
);

    

    

