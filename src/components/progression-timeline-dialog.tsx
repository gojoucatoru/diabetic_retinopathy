
'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { PatientScreening } from '@/lib/types';

type ProgressionTimelineDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  screenings: PatientScreening[];
  patientName: string;
};

const classificationToNumber = (classification: string): number => {
    const levels = ['No DR', 'Mild', 'Moderate', 'Severe', 'Proliferative'];
    const index = levels.indexOf(classification);
    return index !== -1 ? index : NaN;
}

const numberToClassification = (num: number): string => {
    const levels = ['No DR', 'Mild', 'Moderate', 'Severe', 'Proliferative'];
    return levels[num] || 'Unknown';
}

export function ProgressionTimelineDialog({ isOpen, onOpenChange, screenings, patientName }: ProgressionTimelineDialogProps) {
  const chartData = screenings
    .map(s => ({
        date: new Date(s.date).toISOString(), // Keep as ISO string for sorting and parsing
        severity: classificationToNumber(s.drClassification),
        confidence: s.confidenceScore * 100,
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const chartConfig = {
    severity: {
      label: 'DR Severity',
      color: 'hsl(var(--primary))',
    },
    confidence: {
      label: 'Confidence Score',
      color: 'hsl(var(--accent))',
    },
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Diabetic Retinopathy Progression for {patientName}</DialogTitle>
          <DialogDescription>
            This chart visualizes the change in DR severity and model confidence over time.
          </DialogDescription>
        </DialogHeader>
        <div className="h-[450px] w-full pt-4">
          <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
             <ResponsiveContainer width="100%" height="100%">
                 <LineChart
                    data={chartData}
                    margin={{ top: 20, right: 30, left: 30, bottom: 20 }}
                >
                    <CartesianGrid vertical={false} />
                    <XAxis
                        dataKey="date"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => new Date(value).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', timeZone: 'Asia/Kolkata' })}
                    />
                    <YAxis
                        yAxisId="left"
                        dataKey="severity"
                        domain={[0, 4]}
                        ticks={[0, 1, 2, 3, 4]}
                        tickFormatter={(value) => numberToClassification(value)}
                        orientation="left"
                        stroke={chartConfig.severity.color}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        yAxisId="right"
                        dataKey="confidence"
                        domain={[0, 100]}
                        tickFormatter={(value) => `${value.toFixed(0)}%`}
                        orientation="right"
                         stroke={chartConfig.confidence.color}
                         axisLine={false}
                         tickLine={false}
                    />
                    <Tooltip
                      content={<ChartTooltipContent
                        labelClassName="text-sm"
                        labelFormatter={(value) => new Date(value).toLocaleString('en-IN', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                        formatter={(value, name) => (
                           <div className="flex flex-col">
                                {name === 'severity' && (
                                     <span>{numberToClassification(value as number)}</span>
                                )}
                                {name === 'confidence' && (
                                     <span>{(value as number).toFixed(1)}%</span>
                                )}
                           </div>
                        )}
                      />}
                    />
                    <Legend content={<ChartLegendContent />} />
                    <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="severity"
                        name="DR Severity"
                        stroke={chartConfig.severity.color}
                        strokeWidth={2}
                        dot={{ r: 4, fill: chartConfig.severity.color }}
                        activeDot={{ r: 6 }}
                    />
                    <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="confidence"
                        name="Confidence"
                        stroke={chartConfig.confidence.color}
                        strokeWidth={2}
                        strokeDasharray="3 3"
                        dot={{ r: 4, fill: chartConfig.confidence.color }}
                        activeDot={{ r: 6 }}
                    />
                </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </DialogContent>
    </Dialog>
  );
}
