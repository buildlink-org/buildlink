// Opportunity posts keep their structured fields inside `posts.content`:
//
//   ### Title
//   🏢 Company
//   📍 Location
//   💼 Type: Full Time • 🎯 Experience: Competent
//
//   Description…
//
// These helpers are the single place that writes and reads that format.

export interface OpportunityDetails {
	title: string
	company: string
	location: string
	type: string
	experience: string
	description: string
}

export function buildOpportunityContent(details: OpportunityDetails): string {
	const title = details.title.trim() || "Untitled Opportunity"
	const company = details.company.trim() || "Undisclosed"
	const location = details.location.trim() || "Undisclosed"
	return `### ${title}\n🏢 ${company}\n📍 ${location}\n💼 Type: ${details.type} • 🎯 Experience: ${details.experience}\n\n${details.description.trim()}`
}

const stripPrefix = (line: string, prefix: string) => (line.startsWith(prefix) ? line.slice(prefix.length).trim() : null)

/**
 * Parse an opportunity post. Returns null when the content isn't in the
 * structured format (e.g. older free-text opportunity posts), so callers can
 * fall back to plain text.
 */
export function parseOpportunityContent(content: string | null | undefined): OpportunityDetails | null {
	if (!content) return null
	const lines = content.replace(/\r\n/g, "\n").split("\n")
	const titleLine = lines[0]?.trim() ?? ""
	if (!titleLine.startsWith("#")) return null

	const details: OpportunityDetails = {
		title: titleLine.replace(/^#+\s*/, "").trim(),
		company: "",
		location: "",
		type: "",
		experience: "",
		description: "",
	}

	let index = 1
	for (; index < lines.length; index++) {
		const line = lines[index].trim()
		if (line === "") {
			index++
			break
		}

		const company = stripPrefix(line, "🏢")
		const location = stripPrefix(line, "📍")
		if (company !== null) {
			details.company = company
		} else if (location !== null) {
			details.location = location
		} else if (line.startsWith("💼")) {
			const type = line.match(/Type:\s*([^•]+)/)
			const experience = line.match(/Experience:\s*(.+)$/)
			details.type = type?.[1].trim() ?? ""
			details.experience = experience?.[1].trim() ?? ""
		} else {
			// Not a metadata line: the description started without a blank line
			break
		}
	}

	details.description = lines.slice(index).join("\n").trim()
	if (!details.title) return null
	return details
}

/** First line of an opportunity post without the heading marker, for inbox / notification labels */
export function getOpportunityTitle(content: string | null | undefined): string {
	return parseOpportunityContent(content)?.title || content?.split("\n")[0]?.replace(/^#+\s*/, "").trim() || "Opportunity"
}

const isPresent = (value: string) => value && value.toLowerCase() !== "undisclosed"

/** "Nairobi | Full Time | Entry-Level"-style summary line, skipping empty / undisclosed parts */
export function getOpportunityMeta(details: OpportunityDetails): string[] {
	return [details.location, details.type, details.experience].filter(isPresent)
}

export function hasCompany(details: OpportunityDetails): boolean {
	return Boolean(isPresent(details.company))
}
