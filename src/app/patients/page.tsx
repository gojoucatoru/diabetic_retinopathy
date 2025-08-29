
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, User, Phone, Search } from 'lucide-react';
import type { PatientScreening } from '@/lib/types';
import { getAllPatientScreenings } from '@/lib/actions';
import { getBadgeVariant } from '@/lib/utils';


export default function AllPatientsPage() {
  const { user, isLoading: authIsLoading } = useAuth();
  const router = useRouter();
  const [screenings, setScreenings] = useState<PatientScreening[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');

  useEffect(() => {
    if (!authIsLoading && !user) {
      router.push('/login');
    }
  }, [user, authIsLoading, router]);

  useEffect(() => {
    if (user) {
      const fetchScreenings = async () => {
        setIsLoading(true);
        const result = await getAllPatientScreenings();
        if (result.data) {
          setScreenings(result.data);
        } else if (result.error) {
            console.error(result.message);
        }
        setIsLoading(false);
      };
      fetchScreenings();
    }
  }, [user]);

  const filteredScreenings = useMemo(() => {
    return screenings
      .filter(screening => {
        if (severityFilter === 'all') return true;
        // Handle cases where drClassification might be undefined
        return (screening.drClassification || '').toLowerCase() === severityFilter.toLowerCase();
      })
      .filter(screening => {
        if (!searchTerm) return true;
        const term = searchTerm.toLowerCase();
        return (
          screening.patient?.patientName.toLowerCase().includes(term) ||
          screening.patient?.phone?.toLowerCase().includes(term)
        );
      });
  }, [screenings, searchTerm, severityFilter]);

  if (authIsLoading || !user) {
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
        <Card className="shadow-lg rounded-xl">
          <CardHeader>
            <CardTitle className="text-3xl font-bold tracking-tight">All Patient Screenings</CardTitle>
            <div className="mt-4 flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Search by name or phone..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="w-full md:w-[200px]">
                  <SelectValue placeholder="Filter by severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="No DR">No DR</SelectItem>
                  <SelectItem value="Mild">Mild</SelectItem>
                  <SelectItem value="Moderate">Moderate</SelectItem>
                  <SelectItem value="Severe">Severe</SelectItem>
                  <SelectItem value="Proliferative">Proliferative</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredScreenings.length > 0 ? (
                  filteredScreenings.map((screening) => (
                    <Card 
                      key={screening.screeningId} 
                      className="hover:shadow-xl transition-shadow cursor-pointer"
                      onClick={() => router.push(`/patients/${screening.patient.patientId}`)}
                    >
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-xl">{screening.patient.patientName}</CardTitle>
                          <Badge variant={getBadgeVariant(screening.drClassification)}>
                            {screening.drClassification}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Phone className="w-4 h-4" />
                            <span>{screening.patient.phone || 'N/A'}</span>
                        </div>
                         <p className="text-sm text-muted-foreground mt-2">
                           Screened on: {new Date(screening.date).toLocaleDateString()}
                        </p>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-full text-center py-12 text-muted-foreground">
                    <p>No screenings found that match your criteria.</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

    