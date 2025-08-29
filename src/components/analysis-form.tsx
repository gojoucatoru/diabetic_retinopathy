
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import Image from 'next/image';
import { UploadCloud, X, Search, Loader2, History, UserX } from 'lucide-react';
import { patientFormSchema, type PatientFormValues } from '@/lib/types';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Label } from '@/components/ui/label';


type AnalysisFormProps = {
  onFindPatient: (phoneNumber: string) => void;
  onAnalysisSubmit: (values: PatientFormValues) => void;
  isAnalyzing: boolean;
  patientId?: string | null;
  onResetPatient?: () => void;
  onViewHistory?: () => void;
};


export function AnalysisForm({ onFindPatient, onAnalysisSubmit, isAnalyzing, patientId = null, onResetPatient, onViewHistory }: AnalysisFormProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: {
      patientId: patientId || '',
      photoDataUri: '',
      bloodPressure: '',
      heartRate: '',
      hba1c: '',
    },
  });
  
   // Keep form patientId in sync
  form.setValue('patientId', patientId || '');


  const handleFileChange = (file: File | null) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUri = e.target?.result as string;
        setImagePreview(dataUri);
        form.setValue('photoDataUri', dataUri, { shouldValidate: true });
      };
      reader.readAsDataURL(file);
    }
  };

  const onDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }
  const onDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }
  const onDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
  }
  const onDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  }

  const removeImage = () => {
    setImagePreview(null);
    form.setValue('photoDataUri', '', { shouldValidate: true });
  }

  const handleIdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFindPatient(phoneInput);
  }
  
  if (!patientId) {
     return (
       <form onSubmit={handleIdSubmit} className="flex items-end gap-2">
            <div className="flex-grow space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input 
                    id="phoneNumber"
                    placeholder="e.g., +1234567890" 
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                />
            </div>
            <Button type="submit">
                <Search className="mr-2 h-4 w-4" /> Find Patient
            </Button>
        </form>
     )
  }

  return (
    <Form {...form}>
      <form 
        onSubmit={form.handleSubmit(onAnalysisSubmit)}
        className="space-y-6"
      >
        <input type="hidden" {...form.register('patientId')} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField
            control={form.control}
            name="bloodPressure"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Blood Pressure</FormLabel>
                <FormControl>
                    <Input placeholder="e.g. 120/80" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
             <FormField
            control={form.control}
            name="heartRate"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Heart Rate</FormLabel>
                <FormControl>
                    <Input placeholder="e.g. 72" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
             <FormField
            control={form.control}
            name="hba1c"
            render={({ field }) => (
                <FormItem>
                <FormLabel>HbA1c Level</FormLabel>
                <FormControl>
                    <Input placeholder="e.g. 5.7" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
        </div>

        <FormField
          control={form.control}
          name="photoDataUri"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Fundus Image</FormLabel>
              <FormControl>
                 <div>
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                  />
                  <input type="hidden" {...field} />
                  {imagePreview ? (
                     <div className="relative w-full h-64 rounded-lg overflow-hidden border">
                        <Image src={imagePreview} alt="Fundus preview" layout="fill" objectFit="contain" />
                        <button type="button" onClick={removeImage} className="absolute top-2 right-2 p-1.5 bg-background/70 rounded-full hover:bg-background transition-colors">
                            <X className="w-4 h-4" />
                            <span className="sr-only">Remove image</span>
                        </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="file-upload"
                      onDragEnter={onDragEnter}
                      onDragLeave={onDragLeave}
                      onDragOver={onDragOver}
                      onDrop={onDrop}
                      className={cn(
                        'flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors',
                        isDragging ? 'border-primary' : 'border-gray-300'
                      )}
                    >
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <UploadCloud className="w-10 h-10 mb-3 text-gray-400" />
                        <p className="mb-2 text-sm text-gray-500">
                          <span className="font-semibold">Click to upload</span> or drag and drop
                        </p>
                        <p className="text-xs text-gray-500">PNG, JPG, or WEBP</p>
                      </div>
                    </label>
                  )}
                 </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex flex-col sm:flex-row gap-2">
            <Button type="submit" disabled={isAnalyzing} className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground">
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                'Analyze Retinopathy'
              )}
            </Button>
            <Button type="button" variant="secondary" onClick={onViewHistory} className="flex-1">
                <History className="mr-2 h-4 w-4" /> View History
            </Button>
             <Button type="button" variant="outline" onClick={onResetPatient} className="flex-1">
                <UserX className="mr-2 h-4 w-4" /> Change Patient
            </Button>
        </div>
      </form>
    </Form>
  );
}
