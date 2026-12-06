import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/contexts/ThemeContext"
import { cn } from "@/lib/utils"

interface ThemeToggleProps {
	className?: string
}

/** Icon button that switches between light and dark mode. */
const ThemeToggle = ({ className }: ThemeToggleProps) => {
	const { theme, toggleTheme } = useTheme()
	const isDark = theme === "dark"
	const label = isDark ? "Switch to light mode" : "Switch to dark mode"

	return (
		<Button
			type="button"
			variant="ghost"
			size="icon"
			onClick={toggleTheme}
			aria-label={label}
			title={label}
			className={cn(className)}>
			{isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
		</Button>
	)
}

export default ThemeToggle
