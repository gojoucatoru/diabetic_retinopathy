import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, ShieldCheck, Activity } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold tracking-tight text-center mb-4">About Diabetic Retinopathy (DR)</h1>
          <p className="text-xl text-muted-foreground text-center mb-12">
            Understanding the leading cause of blindness in working-age adults.
          </p>

          <Card className="mb-8 shadow-lg rounded-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-6 h-6 text-primary" /> What is Diabetic Retinopathy?
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                Diabetic Retinopathy is a diabetes complication that affects eyes. It's caused by damage to the blood vessels of the light-sensitive tissue at the back of the eye (retina). At first, DR may cause no symptoms or only mild vision problems. Eventually, it can cause blindness.
              </p>
              <p>
                The condition can develop in anyone who has type 1 or type 2 diabetes. The longer you have diabetes and the less controlled your blood sugar is, the more likely you are to develop this eye complication.
              </p>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-8">
            <Card className="shadow-lg rounded-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-6 h-6 text-primary" /> Stages of DR
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 list-disc list-inside text-muted-foreground">
                  <li><strong>No DR:</strong> No abnormalities are visible.</li>
                  <li><strong>Mild Non-proliferative Retinopathy:</strong> Microaneurysms (small areas of balloon-like swelling in the retina's tiny blood vessels) occur.</li>
                  <li><strong>Moderate Non-proliferative Retinopathy:</strong> As the disease progresses, some blood vessels that nourish the retina are blocked.</li>
                  <li><strong>Severe Non-proliferative Retinopathy:</strong> Many more blood vessels are blocked, depriving several areas of the retina with their blood supply.</li>
                  <li><strong>Proliferative Retinopathy:</strong> The most advanced stage. New, abnormal blood vessels begin to grow in the retina.</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="shadow-lg rounded-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-primary" /> Prevention and Treatment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  You can't always prevent diabetic retinopathy. However, regular eye exams, good control of your blood sugar and blood pressure, and early intervention for vision problems can help prevent severe vision loss.
                </p>
                <p>
                  Treatment, which depends on the stage of the disease, is mainly to slow or stop the progression of the condition.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
