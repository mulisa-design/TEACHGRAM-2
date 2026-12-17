import { BadgeCheck } from 'lucide-react';

interface VerifiedBadgeProps {
  className?: string;
  label?: string;
}

export function VerifiedBadge({
  className = 'w-3.5 h-3.5',
  label = 'Verified TeachGram Account',
}: VerifiedBadgeProps) {
  return (
    <span
      title={label}
      aria-label={label}
      className="inline-flex items-center shrink-0 text-blue-500"
    >
      <BadgeCheck
        className={`${className} fill-blue-500 text-white`}
        aria-hidden="true"
      />
    </span>
  );
}
