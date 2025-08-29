import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Mail, Phone, MapPin } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold tracking-tight text-center mb-4">Contact Us</h1>
          <p className="text-xl text-muted-foreground text-center mb-12">
            We'd love to hear from you. Reach out with any questions or feedback.
          </p>

          <div className="grid md:grid-cols-2 gap-12">
            <div className="space-y-6">
                <Card className="shadow-lg rounded-xl">
                    <CardHeader>
                        <CardTitle>Contact Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center gap-4">
                            <Mail className="w-5 h-5 text-primary" />
                            <span className="text-muted-foreground">contact@sightrisk.com</span>
                        </div>
                         <div className="flex items-center gap-4">
                            <Phone className="w-5 h-5 text-primary" />
                            <span className="text-muted-foreground">+1 (555) 123-4567</span>
                        </div>
                         <div className="flex items-center gap-4">
                            <MapPin className="w-5 h-5 text-primary" />
                            <span className="text-muted-foreground">123 Health Tech Ave, Vision City, VC 45678</span>
                        </div>
                    </CardContent>
                </Card>
            </div>
            
            <div>
              <Card className="shadow-lg rounded-xl">
                <CardHeader>
                  <CardTitle>Send us a Message</CardTitle>
                </CardHeader>
                <CardContent>
                  <form className="space-y-4">
                    <Input placeholder="Your Name" />
                    <Input type="email" placeholder="Your Email" />
                    <Textarea placeholder="Your Message" rows={5} />
                    <Button type="submit" className="w-full bg-accent hover:bg-accent/90">Send Message</Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
