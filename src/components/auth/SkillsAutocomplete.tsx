import { useState } from "react"
import { PopoverAnchor } from "@radix-ui/react-popover"
import { Popover, PopoverContent } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { X } from "lucide-react"

interface SkillsAutocompleteProps {
    options: string[]
    selected: string[]
    onChange: (values: string[]) => void
    max?: number
    placeholder?: string
}

const SkillsAutocomplete = ({ options, selected, onChange, max = 5, placeholder = "Search or type a skill..." }: SkillsAutocompleteProps) => {
    const [input, setInput] = useState("")
    const [open, setOpen] = useState(false)

    const filtered = options.filter(
        (option) =>
        option.toLowerCase().includes(input.toLowerCase()) &&
        !selected.includes(option)
    )

    const addSkill = (skill: string) => {
        const trimmed = skill.trim()
        if (!trimmed || selected.includes(trimmed) || selected.length >= max) return
        
        onChange([...selected, trimmed])
        setInput("")
        setOpen(false)
    }

    const removeSkill = (skill: string) => {
        onChange(selected.filter((s) => s !== skill))
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && input.trim()) {
            e.preventDefault()
            addSkill(input)
        }
        if (e.key === "Backspace" && !input && selected.length > 0) {
            removeSkill(selected[selected.length - 1])
        }
    }

    return (
        <div className="relative min-w-0 space-y-2">
            {/* Selected skill tags */}
            {selected.length > 0 && (
                <div className="flex flex-wrap gap-2">
                {selected.map((skill) => (
                    <span
                    key={skill}
                    className="flex max-w-full items-center gap-1 break-words rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">
                    {skill}
                    <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="ml-1 transition-colors hover:text-destructive">
                        <X size={14} />
                    </button>
                    </span>
                ))}
                </div>
            )}

            {/* Input with dropdown */}
            {selected.length < max && (
                <Popover open={open} onOpenChange={setOpen}>
                    <Command className="relative w-full min-w-0 overflow-visible rounded-md border">
                        <PopoverAnchor asChild>
                            <div>
                                <CommandInput
                                    value={input}
                                    onFocus={() => setOpen(true)}
                                    onBlur={() => setTimeout(() => setOpen(false), 200)}
                                    onValueChange={(val) => {
                                        setInput(val)
                                        setOpen(true)
                                    }}
                                    onClick={() => setOpen(true)}
                                    onKeyDown={handleKeyDown}
                                    placeholder={placeholder}
                                />
                            </div>
                        </PopoverAnchor>

                        <PopoverContent
                            align="start"
                            side="bottom"
                            sideOffset={4}
                            collisionPadding={8}
                            onOpenAutoFocus={(event) => event.preventDefault()}
                            className="w-[var(--radix-popover-trigger-width)] p-0">
                            <CommandList className="max-h-[var(--radix-popover-content-available-height)] overflow-y-auto">
                                {/* Only show "Add custom" if they typed something */}
                                {input.trim() && (
                                    <CommandEmpty
                                        onMouseDown={(e) => { e.preventDefault(); addSkill(input); }}
                                        className="cursor-pointer py-3 text-center text-sm hover:bg-muted hover:text-foreground">
                                        Add &quot;{input}&quot;
                                    </CommandEmpty>
                                )}
                                <CommandGroup>
                                    {filtered.map((option) => (
                                        <CommandItem
                                            key={option}
                                            // This ensures the click "sticks" even when the input is empty
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                addSkill(option);
                                            }}
                                            className="cursor-pointer"
                                        >
                                            {option}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </PopoverContent>
                    </Command>
                </Popover>
            )}

            <p className="text-xs text-muted-foreground">
                {selected.length}/{max} selected
            </p>
        </div>
    )
}

export default SkillsAutocomplete