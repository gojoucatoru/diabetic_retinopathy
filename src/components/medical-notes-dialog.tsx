
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2 } from 'lucide-react';

const noteSchema = z.object({
  content: z.string().min(10, { message: 'Note must be at least 10 characters long.' }),
});

type NoteFormValues = z.infer<typeof noteSchema>;

type MedicalNotesDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (content: string) => Promise<{ error?: boolean, message: string }>;
};

export function MedicalNotesDialog({
  isOpen,
  onOpenChange,
  onSubmit,
}: MedicalNotesDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: { content: '' },
  });

  const handleFormSubmit = async (values: NoteFormValues) => {
    setIsSubmitting(true);
    await onSubmit(values.content);
    setIsSubmitting(false);
    form.reset();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      onOpenChange(open);
      if (!open) {
        form.reset();
      }
    }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a New Medical Note</DialogTitle>
          <DialogDescription>
            Enter your clinical notes for this patient. The note will be timestamped and saved to their record.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel htmlFor="note-content">Note</FormLabel>
                            <FormControl>
                                <Textarea
                                    id="note-content"
                                    placeholder="e.g., Patient complains of floaters. Fundus exam shows..."
                                    rows={6}
                                    {...field}
                                />
                            </FormControl>
                             <FormMessage />
                        </FormItem>
                    )}
                />
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Note
                    </Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
