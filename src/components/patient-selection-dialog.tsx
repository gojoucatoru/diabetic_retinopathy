
'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { PatientDetails } from '@/lib/types';
import { User, ShieldCheck, Phone } from 'lucide-react';

type PatientSelectionDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  patients: PatientDetails[];
  onSelectPatient: (patient: PatientDetails) => void;
};

export function PatientSelectionDialog({
  isOpen,
  onOpenChange,
  patients,
  onSelectPatient,
}: PatientSelectionDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Multiple Profiles Found</DialogTitle>
          <DialogDescription>
            Please select the correct profile to proceed with the analysis.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-4 max-h-[60vh] overflow-y-auto">
          {patients.map((patient) => (
            <div
              key={patient.patientId}
              className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 cursor-pointer"
              onClick={() => onSelectPatient(patient)}
            >
              <div className="flex items-center gap-3">
                 {patient.patientId.startsWith('P-') ? <User className="w-5 h-5 text-primary"/> : <ShieldCheck className="w-5 h-5 text-green-600" /> }
                <div>
                  <p className="font-semibold">{patient.patientName}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1.5"><Phone className="w-3 h-3" />{patient.phone}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm">Select</Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
