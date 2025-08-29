import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BrainCircuit, Layers, Percent, Zap } from "lucide-react";
import Image from 'next/image';

export default function ModelInfoPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold tracking-tight text-center mb-4">AI Model Information</h1>
          <p className="text-xl text-muted-foreground text-center mb-12">
            Learn about the technology powering SightRisk's analysis.
          </p>

          <Card className="mb-8 shadow-lg rounded-xl overflow-hidden">
            <div className="grid md:grid-cols-2">
                <div className="p-6">
                    <CardTitle className="flex items-center gap-2 mb-4">
                        <BrainCircuit className="w-6 h-6 text-primary" /> Model Architecture
                    </CardTitle>
                    <CardContent className="space-y-4 text-muted-foreground p-0">
                    <p>
                        Our DR detection model is a state-of-the-art multimodal AI powered by Google's Gemini. It's designed to analyze fundus images with high accuracy.
                    </p>
                    <p>
                        The model has been trained on a diverse and extensive dataset of retinal images, which has been annotated by ophthalmology experts. This allows it to recognize subtle signs of Diabetic Retinopathy across all its stages.
                    </p>
                    </CardContent>
                </div>
                <div className="relative h-64 md:h-full">
                    <Image src="https://placehold.co/600x400.png" alt="AI Model" layout="fill" objectFit="cover" data-ai-hint="artificial intelligence technology" />
                </div>
            </div>
          </Card>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="shadow-lg rounded-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-6 h-6 text-primary" /> Training Data
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>The model was trained on thousands of anonymized fundus images from various demographic groups to ensure fairness and robustness.</p>
              </CardContent>
            </Card>
            <Card className="shadow-lg rounded-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Percent className="w-6 h-6 text-primary" /> Performance
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>Our model achieves high sensitivity and specificity, making it a reliable tool for screening. The confidence score reflects the model's certainty in its classification.</p>
              </CardContent>
            </Card>
            <Card className="shadow-lg rounded-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-6 h-6 text-primary" /> Disclaimer
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                <p>SightRisk is an assistive tool and not a substitute for professional medical diagnosis. Consult a qualified ophthalmologist for any health concerns.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
