
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Eye, Shield, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />  

      {/* Hero Section */}
      <main className="flex-1">
        <section className="bg-primary/10">
          <div className="container mx-auto px-4 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6 text-center md:text-left">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-800">
                AI-Powered Retinopathy Detection at Your Fingertips
              </h1>
              <p className="text-lg text-muted-foreground">
                SightRisk provides rapid, accurate, and accessible screening for Diabetic Retinopathy. Upload a fundus image and get an instant analysis powered by cutting-edge AI.
              </p>
              <div className="flex gap-4 justify-center md:justify-start">
                <Button asChild size="lg" className="bg-accent hover:bg-accent/90">
                  <Link href="/upload">Get Started</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                   <Link href="/about">Learn More</Link>
                </Button>
              </div>
            </div>
            <div className="relative w-full h-80 rounded-xl overflow-hidden shadow-2xl">
                <Image src="https://i.pinimg.com/474x/bc/5f/a8/bc5fa8331b637131f9cc904e3f5abeb8.jpg" alt="Doctor examining retina" layout="fill" objectFit="cover" data-ai-hint="retina scan technology"   />
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="container mx-auto px-4 py-16 md:py-24">
            <div className="max-w-4xl mx-auto text-center mb-12">
                <h2 className="text-3xl font-bold tracking-tight">Simple Steps to a Clearer Vision</h2>
                <p className="text-muted-foreground mt-2">Our process is designed for ease of use and speed.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8 text-center">
                <div className="space-y-4">
                    <div className="inline-block p-4 bg-primary/20 rounded-full">
                        <Zap className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">1. Enter Patient ID</h3>
                    <p className="text-muted-foreground">Quickly input the patient's ID to retrieve their information securely.</p>
                </div>
                <div className="space-y-4">
                     <div className="inline-block p-4 bg-primary/20 rounded-full">
                        <Eye className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">2. Upload Image</h3>
                    <p className="text-muted-foreground">Upload a clear fundus image of the patient's retina.</p>
                </div>
                <div className="space-y-4">
                     <div className="inline-block p-4 bg-primary/20 rounded-full">
                        <CheckCircle className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">3. Get Results</h3>
                    <p className="text-muted-foreground">Receive an instant, AI-driven analysis and a downloadable report.</p>
                </div>
            </div>
        </section>

        {/* Features Section */}
        <section className="bg-gray-50/70">
          <div className="container mx-auto px-4 py-16 md:py-24">
            <div className="max-w-4xl mx-auto text-center mb-12">
                <h2 className="text-3xl font-bold tracking-tight">Why Choose SightRisk?</h2>
                <p className="text-muted-foreground mt-2">Empowering healthcare professionals with reliable technology.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
                <Card className="shadow-lg rounded-xl">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3"><Zap className="text-primary" />Instant Analysis</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">Get results in seconds, not days. Our AI model provides rapid classification of Diabetic Retinopathy.</p>
                    </CardContent>
                </Card>
                 <Card className="shadow-lg rounded-xl">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3"><Shield className="text-primary" />High Accuracy</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">Trained on a vast dataset, our model delivers highly accurate and reliable screening results.</p>
                    </CardContent>
                </Card>
                 <Card className="shadow-lg rounded-xl">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-3"><Eye className="text-primary" />Accessible Screening</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">Our web-based platform makes advanced DR screening accessible from any device, anywhere.</p>
                    </CardContent>
                </Card>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
