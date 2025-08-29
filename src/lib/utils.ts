import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const getBadgeVariant = (classification?: string) => {
  switch (classification) {
    case 'No DR':
      return 'secondary';
    case 'Mild':
      return 'default';
    case 'Moderate':
      return 'default';
    case 'Severe':
      return 'destructive';
    case 'Proliferative':
      return 'destructive';
    default:
      return 'outline';
  }
};

    