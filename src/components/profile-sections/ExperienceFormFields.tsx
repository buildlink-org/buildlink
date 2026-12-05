
import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Experience {
  title: string;
  company: string;
  duration: string;
  description?: string;
}

interface ExperienceFormFieldsProps {
  experience: Experience;
  onChange: (exp: Experience) => void;
  idPrefix: string;
  showLabels?: boolean;
  disabled?: boolean;
}

const ExperienceFormFields = ({
  experience,
  onChange,
  idPrefix,
  showLabels = true,
  disabled = false,
}: ExperienceFormFieldsProps) => {
  
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          {showLabels && <Label htmlFor={`${idPrefix}-title`}>Job Title</Label>}
          <Input
            id={`${idPrefix}-title`}
            value={experience.title}
            onChange={(e) => onChange({ ...experience, title: e.target.value })}
            placeholder="e.g., Senior Civil Engineer"
            maxLength={100}
            disabled={disabled}
          />
        </div>
        <div>
          {showLabels && <Label htmlFor={`${idPrefix}-company`}>Company</Label>}
          <Input
            id={`${idPrefix}-company`}
            value={experience.company}
            onChange={(e) => onChange({ ...experience, company: e.target.value })}
            placeholder="e.g., ABC Construction Ltd"
            maxLength={100}
            disabled={disabled}
          />
        </div>
      </div>
      <div>
        {showLabels && <Label htmlFor={`${idPrefix}-duration`}>Duration</Label>}
        <Input
          id={`${idPrefix}-duration`}
          value={experience.duration}
          onChange={(e) => onChange({ ...experience, duration: e.target.value })}
          placeholder="e.g., Jan 2020 - Present"
          maxLength={100}
          disabled={disabled}
        />
      </div>
      <div>
        {showLabels && <Label htmlFor={`${idPrefix}-description`}>Description (200 max.)</Label>}
        <Textarea
          id={`${idPrefix}-description`}
          aria-label={showLabels ? undefined : "Experience description"}
          value={experience.description || ""}
          onChange={(e) => onChange({ ...experience, description: e.target.value })}
          placeholder="Describe your responsibilities and achievements"
          maxLength={200}
          disabled={disabled}
        />
        <p className="mt-1 text-xs text-muted-foreground">{experience.description?.length || 0}/200 characters</p>
      </div>
    </div>
  );
};

export default ExperienceFormFields;
