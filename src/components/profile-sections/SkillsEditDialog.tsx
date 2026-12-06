import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { X, Plus, Star } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { profileService } from "@/services/profileService";
import { useToast } from "@/hooks/use-toast";
import {
  BUILT_ENVIRONMENT_SKILLS,
  Skill,
  convertAndSanitizeSkills,
} from "@/lib/skillUtils";

const MAX_SKILLS = 5;

interface SkillsEditDialogProps {
  children: React.ReactNode;
  currentProfile?: any;
  onProfileUpdated?: () => void;
}

const SkillsEditDialog = ({
  children,
  currentProfile,
  onProfileUpdated,
}: SkillsEditDialogProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Convert legacy string skills and sanitize malformed skill objects
  const [skills, setSkills] = useState<Skill[]>(
    convertAndSanitizeSkills(currentProfile?.skills || [])
  );
  const [newSkill, setNewSkill] = useState("");
  const isCompany = currentProfile?.user_type === "company";

  const addSkill = () => {
    if (
      skills.length < MAX_SKILLS &&
      newSkill.trim() &&
      !skills.find(
        (skill) => skill.name.toLowerCase() === newSkill.trim().toLowerCase()
      )
    ) {
      setSkills([...skills, { name: newSkill.trim() }]);
      setNewSkill("");
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setSkills(skills.filter((skill) => skill.name !== skillToRemove));
  };

  // Reordering persists: the first three skills get the featured treatment
  // on the profile section, so moving a skill up/down changes its prominence.
  const moveSkill = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= skills.length) return;
    const reordered = [...skills];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setSkills(reordered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setIsLoading(true);
    try {
      const targetId = currentProfile?.id || user?.id;
      if (!targetId) throw new Error("No user found");

      // Store as simple string array for clean DB model
      const skillNames = skills.map((s) => s.name.trim()).filter(Boolean);

      const { error } = await profileService.updateProfile(targetId, {
        skills: skillNames,
      });

      if (error) throw error;

      toast({ title: "Success", description: "Skills updated successfully!" });

      setOpen(false);
      onProfileUpdated?.();
    } catch (error) {
      console.error("Error updating skills:", error);
      toast({
        title: "Error",
        description: "Failed to update skills. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (isOpen) {
          setSkills(convertAndSanitizeSkills(currentProfile?.skills || []));
        }
        setOpen(isOpen);
      }}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent
        className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto"
        description={isCompany ? "Add or remove expertise areas that describe your company’s specializations" : "Add or remove skills that showcase your expertise and specialization"}>
        <DialogHeader>
          <DialogTitle>{isCompany ? "Edit Expertise & Specialization" : "Edit Skills & Specialization"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <Label className="text-base font-medium">{isCompany ? "Add New Expertise" : "Add New Skill"}</Label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <Input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder={isCompany ? "e.g., Structural Engineering, Project Management" : "e.g., AutoCAD, Project Management"}
                  list="built-environment-skills"
                  onKeyPress={(e) =>
                    e.key === "Enter" && (e.preventDefault(), addSkill())
                  }
                />
                <datalist id="built-environment-skills">
                  {BUILT_ENVIRONMENT_SKILLS.map((skill) => <option key={skill} value={skill} />)}
                </datalist>
              </div>
              <Button type="button" variant="outline" onClick={addSkill} disabled={skills.length >= MAX_SKILLS || !newSkill.trim()}>
                <Plus className="mr-2 h-4 w-4" /> Add
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Choose up to 5 {isCompany ? "expertise areas" : "skills"}. Start typing to see suggestions.</p>
          </div>

          <div className="space-y-4">
            <Label className="text-base font-medium">Your {isCompany ? "Expertise" : "Skills"} ({skills.length}/{MAX_SKILLS})</Label>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {skills.length > 0 ? (
                skills.map((skill, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-muted rounded-lg border animate-fade-in">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-foreground">
                          {skill.name}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 hover:bg-destructive hover:text-destructive-foreground rounded-full"
                          onClick={() => removeSkill(skill.name)}
                          aria-label={`Remove skill ${skill.name}`}>
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    {/* Reorder controls — array order is persisted; the top
                        three skills render as featured on the profile */}
                    <div className="flex flex-col gap-0.5 ml-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={() => moveSkill(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${skill.name} up`}
                        title="Move up (top 3 skills are featured)">
                        ↑
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={() => moveSkill(index, 1)}
                        disabled={index === skills.length - 1}
                        aria-label={`Move ${skill.name} down`}
                        title="Move down">
                        ↓
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Star className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p>
                    No {isCompany ? "expertise areas" : "skills"} added yet. Add some above to showcase your expertise.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || skills.length > MAX_SKILLS}>
              {isLoading ? "Updating..." : isCompany ? "Update Expertise" : "Update Skills"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SkillsEditDialog;