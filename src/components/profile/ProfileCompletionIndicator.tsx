import React from "react";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle } from "lucide-react";

interface ProfileCompletionIndicatorProps {
  score: number;
  showDetails?: boolean;
}

const ProfileCompletionIndicator: React.FC<ProfileCompletionIndicatorProps> = ({
  score,
  showDetails = false,
}) => {
  const getCompletionStatus = (score: number) => {
    if (score >= 80)
      return {
        label: "Complete",
        variant: "default" as const,
        icon: CheckCircle,
      };
    if (score >= 60)
      return {
        label: "Good",
        variant: "secondary" as const,
        icon: CheckCircle,
      };
    if (score >= 40)
      return { label: "Fair", variant: "outline" as const, icon: AlertCircle };
    return {
      label: "Incomplete",
      variant: "destructive" as const,
      icon: AlertCircle,
    };
  };

  const getColorClass = (score: number) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 60) return "bg-sky-500";
    if (score >= 40) return "bg-amber-500";
    return "bg-primary";
  };

  const status = getCompletionStatus(score);
  const Icon = status.icon;

  // Laid out like the neighbouring stat cards (label, big number) and allowed to
  // wrap, so it stays legible in a narrow one-third-width card
  return (
    <div className="min-w-0 space-y-2">
      <p className="text-xs text-muted-foreground sm:text-sm">Profile Completion</p>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-xl font-bold leading-none text-foreground sm:text-2xl">{score}%</span>
        <Badge variant={status.variant} className="whitespace-nowrap text-xs">
          <Icon className="mr-1 h-3 w-3 shrink-0" aria-hidden="true" />
          {status.label}
        </Badge>
      </div>

      <div
        className="relative h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Profile completion"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}>
        <div
          className={`absolute left-0 top-0 h-full rounded-full transition-all duration-500 ${getColorClass(score)}`}
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>

      {showDetails && score < 100 && (
        <p className="text-xs text-muted-foreground">
          Add more information to improve your profile visibility and connections.
        </p>
      )}
    </div>
  );
};

export default ProfileCompletionIndicator;
