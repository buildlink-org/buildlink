import { useEffect, useState } from "react"
import { Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import EditIconButton from "@/components/profile/EditIconButton"
import { useToast } from "@/hooks/use-toast"
import { profileService } from "@/services/profileService"
import { CompanyProfile, Products } from "@/types"
import { sortByMostRecent } from "@/components/profile-sections/details/profileEntryOrdering"

type Milestone = { title: string; description?: string; year?: string; timeline?: string }
const MAX_COMPANY_ENTRIES = 5
const ENTRY_TEXT_LIMIT = 200
const locationTones = [
	"bg-company-100 text-company-900 dark:bg-company-900/50 dark:text-company-100",
	"bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100",
	"bg-teal-100 text-teal-900 dark:bg-teal-900/50 dark:text-teal-100",
	"bg-lime-100 text-lime-900 dark:bg-lime-900/50 dark:text-lime-100",
	"bg-cyan-100 text-cyan-900 dark:bg-cyan-900/50 dark:text-cyan-100",
]

interface CompanyProfileSectionsProps {
	profile: CompanyProfile
	canEdit?: boolean
	onProfileUpdated?: () => void
}

const CompanyProfileSections = ({ profile, canEdit = false, onProfileUpdated }: CompanyProfileSectionsProps) => {
	const { toast } = useToast()
	const [locations, setLocations] = useState<string[]>((profile.locations || []).slice(0, MAX_COMPANY_ENTRIES))
	const [milestones, setMilestones] = useState<Milestone[]>((profile.milestones || []).slice(0, MAX_COMPANY_ENTRIES))
	const [products, setProducts] = useState<Products[]>((profile.products || []).slice(0, MAX_COMPANY_ENTRIES))
	const [newLocation, setNewLocation] = useState("")
	const [newMilestone, setNewMilestone] = useState<Milestone>({ title: "", description: "", year: "" })
	const [newProduct, setNewProduct] = useState<Products>({ name: "", description: "", type: "" })
	const [selectedProduct, setSelectedProduct] = useState(0)
	const [selectedMilestone, setSelectedMilestone] = useState(0)
	const [saving, setSaving] = useState(false)
	const [locationsOpen, setLocationsOpen] = useState(false)
	const [milestonesOpen, setMilestonesOpen] = useState(false)
	const [productsOpen, setProductsOpen] = useState(false)

	useEffect(() => {
		setLocations((profile.locations || []).slice(0, MAX_COMPANY_ENTRIES))
		setMilestones((profile.milestones || []).slice(0, MAX_COMPANY_ENTRIES))
		setProducts((profile.products || []).slice(0, MAX_COMPANY_ENTRIES))
		setSelectedProduct(0)
		setSelectedMilestone(0)
	}, [profile.locations, profile.milestones, profile.products])

	const milestoneTimeline = (item: Milestone) => item.timeline || item.year || ""
	const orderedMilestones = sortByMostRecent(milestones, (item) => [milestoneTimeline(item)])

	const save = async (field: "locations" | "milestones" | "products", value: string[] | Milestone[] | Products[]) => {
		setSaving(true)
		try {
			const { error } = await profileService.updateProfile(profile.id, { [field]: value })
			if (error) throw error
			onProfileUpdated?.()
			toast({ title: "Company profile updated" })
			setLocationsOpen(false)
			setMilestonesOpen(false)
			setProductsOpen(false)
		} catch (error) {
			console.error(`Unable to update company ${field}:`, error)
			toast({ title: "Update failed", description: `We couldn't save ${field}. Please try again.`, variant: "destructive" })
		} finally {
			setSaving(false)
		}
	}

	const addLocation = () => {
		const location = newLocation.trim()
		if (!location || locations.length >= MAX_COMPANY_ENTRIES || locations.some((item) => item.toLowerCase() === location.toLowerCase())) return
		setLocations((current) => [...current, location])
		setNewLocation("")
	}

	const addMilestone = () => {
		const title = newMilestone.title.trim()
		if (!title || milestones.length >= MAX_COMPANY_ENTRIES) return
		setMilestones((current) => [...current, {
			title: title.slice(0, ENTRY_TEXT_LIMIT),
			description: newMilestone.description?.trim().slice(0, ENTRY_TEXT_LIMIT) || undefined,
			year: newMilestone.year?.trim() || undefined,
		}])
		setNewMilestone({ title: "", description: "", year: "" })
	}

	const addProduct = () => {
		const name = newProduct.name?.trim()
		if (!name || products.length >= MAX_COMPANY_ENTRIES) return
		setProducts((current) => [...current, {
			...newProduct,
			name: name.slice(0, ENTRY_TEXT_LIMIT),
			description: newProduct.description?.trim().slice(0, ENTRY_TEXT_LIMIT) || undefined,
			type: newProduct.type?.trim().slice(0, ENTRY_TEXT_LIMIT) || undefined,
		}])
		setNewProduct({ name: "", description: "", type: "" })
	}

	const productName = (product: Products) => product.name || product.title || ""
	const productType = (product: Products) => product.type || ""
	const productScope = (product: Products) => product.scope || product.description || ""

	const renderProductCard = (product: Products) => (
		<div key={`${productName(product)}-${productType(product)}`} className="rounded-lg border border-company-200 bg-company-50 p-3 dark:border-company-800 dark:bg-company-950/40">
			<div className="mb-1 flex flex-wrap items-center justify-between gap-2">
				<h3 className="font-semibold text-foreground">{productName(product)}</h3>
				{productType(product) && <span className="rounded-full bg-company-100 px-2.5 py-0.5 text-xs font-medium text-company-900 dark:bg-company-900/70 dark:text-company-100">{productType(product)}</span>}
			</div>
			{productScope(product) && <p className="text-sm text-muted-foreground"><span className="font-medium">Sizes / scope:</span> {productScope(product)}</p>}
			{product.link && <a className="mt-1 inline-block text-sm text-primary underline" href={product.link} target="_blank" rel="noreferrer">View details</a>}
		</div>
	)

	return (
		<>
			{(canEdit || products.length > 0) && (
				<Card className="border border-company-200 bg-company-50 shadow-sm dark:border-company-800 dark:bg-company-900/50">
					<CardContent className="p-4">
						<div className="mb-3 flex items-center justify-between">
							<div className="flex items-center gap-2">
								<h2 className="text-lg font-semibold">Products &amp; Services{canEdit ? " (optional)" : ""}</h2>
								<span className="rounded-full bg-muted px-2 py-0.5 text-xs">{products.length}/{MAX_COMPANY_ENTRIES}</span>
							</div>
							{canEdit && (
								<Dialog open={productsOpen} onOpenChange={setProductsOpen}>
									<DialogTrigger asChild><EditIconButton label="Edit products and services" /></DialogTrigger>
									<DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
										<DialogHeader><DialogTitle>Edit Products &amp; Services</DialogTitle></DialogHeader>
										<div className="space-y-3">
											{products.map((product, index) => (
												<div key={`${productName(product)}-${index}`} className="grid gap-2 rounded-md border p-3">
													<div className="grid gap-2 sm:grid-cols-2">
														<Input aria-label="Product or service name" maxLength={ENTRY_TEXT_LIMIT} value={productName(product)} placeholder="Product / service" onChange={(event) => setProducts((items) => items.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} />
														<Input aria-label="Type or field" maxLength={ENTRY_TEXT_LIMIT} value={product.type || ""} placeholder="Type / field" onChange={(event) => setProducts((items) => items.map((item, i) => i === index ? { ...item, type: event.target.value } : item))} />
													</div>
													<Input aria-label="Sizes or scope" maxLength={ENTRY_TEXT_LIMIT} value={product.scope || product.description || ""} placeholder="Sizes / scope" onChange={(event) => setProducts((items) => items.map((item, i) => i === index ? { ...item, scope: event.target.value, description: event.target.value } : item))} />
													<div className="flex gap-2">
														<Input aria-label="Link" value={product.link || ""} placeholder="Link (optional)" onChange={(event) => setProducts((items) => items.map((item, i) => i === index ? { ...item, link: event.target.value } : item))} />
														<Button type="button" variant="ghost" size="icon" aria-label={`Remove ${productName(product) || "item"}`} onClick={() => setProducts((items) => items.filter((_, i) => i !== index))}><X className="h-4 w-4" /></Button>
													</div>
												</div>
											))}
											{products.length < MAX_COMPANY_ENTRIES && (
												<div className="space-y-2 rounded-md border p-3">
													<Input aria-label="New product or service" maxLength={ENTRY_TEXT_LIMIT} value={newProduct.name || ""} placeholder="Product / service" onChange={(event) => setNewProduct((item) => ({ ...item, name: event.target.value }))} />
													<Input aria-label="New type or field" maxLength={ENTRY_TEXT_LIMIT} value={newProduct.type || ""} placeholder="Type / field" onChange={(event) => setNewProduct((item) => ({ ...item, type: event.target.value }))} />
													<Input aria-label="New sizes or scope" maxLength={ENTRY_TEXT_LIMIT} value={newProduct.scope || newProduct.description || ""} placeholder="Sizes / scope" onChange={(event) => setNewProduct((item) => ({ ...item, scope: event.target.value, description: event.target.value }))} />
													<Button type="button" variant="outline" onClick={addProduct} disabled={!newProduct.name?.trim()}><Plus className="mr-2 h-4 w-4" />Add item</Button>
												</div>
											)}
										</div>
										<div className="flex justify-end"><Button onClick={() => void save("products", products.slice(0, MAX_COMPANY_ENTRIES).map((product) => {
											const scope = productScope(product).trim().slice(0, ENTRY_TEXT_LIMIT)
											return { ...product, name: productName(product).trim().slice(0, ENTRY_TEXT_LIMIT), scope: scope || undefined, description: scope || undefined, type: product.type?.trim().slice(0, ENTRY_TEXT_LIMIT) || undefined }
										}))} disabled={saving}>{saving ? "Saving…" : "Save"}</Button></div>
									</DialogContent>
								</Dialog>
							)}
						</div>
						{products.length ? canEdit ? (
							<div className="space-y-3">
								{products[selectedProduct] && renderProductCard(products[selectedProduct])}
								{products.length > 1 && <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Select product or service">{products.map((product, index) => <button key={`${productName(product)}-${index}`} type="button" aria-pressed={selectedProduct === index} onClick={() => setSelectedProduct(index)} className={`shrink-0 rounded-full border px-3 py-1 text-xs ${selectedProduct === index ? "border-company-300 bg-company-100 font-medium text-company-900 dark:border-green-800 dark:bg-green-950 dark:text-green-100" : "border-border bg-background text-muted-foreground hover:bg-accent"}`}>{productType(product) || productName(product)}</button>)}</div>}
							</div>
						) : <div className="grid gap-3 sm:grid-cols-2">{products.slice(0, MAX_COMPANY_ENTRIES).map(renderProductCard)}</div> : canEdit ? <p className="text-sm text-muted-foreground">Add products or services to feature them on your profile.</p> : null}
					</CardContent>
				</Card>
			)}

			{(canEdit || milestones.length > 0) && (
				<Card className="border border-company-200 bg-company-50 shadow-sm dark:border-company-800 dark:bg-company-900/50">
					<CardContent className="p-4">
						<div className="mb-3 flex items-center justify-between">
							<div className="flex items-center gap-2">
								<h2 className="text-lg font-semibold">Milestones &amp; Achievements{canEdit ? " (optional)" : ""}</h2>
								<span className="rounded-full bg-muted px-2 py-0.5 text-xs">{milestones.length}/{MAX_COMPANY_ENTRIES}</span>
							</div>
							{canEdit && (
								<Dialog open={milestonesOpen} onOpenChange={setMilestonesOpen}>
									<DialogTrigger asChild><EditIconButton label="Edit milestones and achievements" /></DialogTrigger>
									<DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
										<DialogHeader><DialogTitle>Edit Milestones &amp; Achievements</DialogTitle></DialogHeader>
										<div className="space-y-2">
											{milestones.map((milestone, index) => (
												<div key={`${milestone.title}-${index}`} className="space-y-2 rounded-md border p-3">
													<div className="flex gap-2">
														<Input aria-label="Milestone subject" maxLength={ENTRY_TEXT_LIMIT} value={milestone.title} placeholder="Subject matter" onChange={(event) => setMilestones((items) => items.map((item, i) => i === index ? { ...item, title: event.target.value } : item))} />
														<Input aria-label="Milestone timeline" maxLength={40} className="w-28" value={milestoneTimeline(milestone)} placeholder="Timeline" onChange={(event) => setMilestones((items) => items.map((item, i) => i === index ? { ...item, year: event.target.value, timeline: event.target.value } : item))} />
														<Button type="button" variant="ghost" size="icon" aria-label={`Remove ${milestone.title}`} onClick={() => setMilestones((items) => items.filter((_, i) => i !== index))}><X className="h-4 w-4" /></Button>
													</div>
													<Textarea aria-label={`Milestone description ${milestone.title}`} maxLength={ENTRY_TEXT_LIMIT} value={milestone.description || ""} placeholder="Describe this milestone" onChange={(event) => setMilestones((items) => items.map((item, i) => i === index ? { ...item, description: event.target.value } : item))} />
													<p className="text-xs text-muted-foreground">{milestone.description?.length || 0}/200 characters</p>
												</div>
											))}
											{milestones.length < MAX_COMPANY_ENTRIES && <div className="flex gap-2">
												<Input aria-label="New milestone subject" maxLength={ENTRY_TEXT_LIMIT} value={newMilestone.title} placeholder="Subject matter" onChange={(event) => setNewMilestone((item) => ({ ...item, title: event.target.value }))} />
												<Input aria-label="New milestone timeline" maxLength={40} className="w-28" value={milestoneTimeline(newMilestone)} placeholder="Timeline" onChange={(event) => setNewMilestone((item) => ({ ...item, year: event.target.value, timeline: event.target.value }))} />
											</div>}
											{milestones.length < MAX_COMPANY_ENTRIES && <div className="space-y-1">
												<Textarea aria-label="New milestone description" maxLength={ENTRY_TEXT_LIMIT} value={newMilestone.description || ""} placeholder="Describe this milestone" onChange={(event) => setNewMilestone((item) => ({ ...item, description: event.target.value }))} />
												<p className="text-xs text-muted-foreground">{newMilestone.description?.length || 0}/200 characters</p>
											</div>}
											{milestones.length < MAX_COMPANY_ENTRIES && <Button type="button" variant="outline" onClick={addMilestone} disabled={!newMilestone.title.trim()}><Plus className="mr-2 h-4 w-4" />Add milestone</Button>}
										</div>
										<div className="flex justify-end"><Button onClick={() => void save("milestones", sortByMostRecent(milestones.slice(0, MAX_COMPANY_ENTRIES), (item) => [milestoneTimeline(item)]).map((item) => ({ ...item, title: item.title.trim().slice(0, ENTRY_TEXT_LIMIT), description: item.description?.trim().slice(0, ENTRY_TEXT_LIMIT) || undefined })))} disabled={saving}>{saving ? "Saving…" : "Save"}</Button></div>
									</DialogContent>
								</Dialog>
							)}
						</div>
						{orderedMilestones.length ? canEdit ? (
							<div className="space-y-3">
								{orderedMilestones[selectedMilestone] && <div className="flex items-start justify-between gap-3 rounded-lg border border-company-200 bg-company-50 p-3 dark:border-company-800 dark:bg-company-950/40"><div><p className="font-medium">{orderedMilestones[selectedMilestone].title}</p>{orderedMilestones[selectedMilestone].description && <p className="mt-1 text-sm text-muted-foreground">{orderedMilestones[selectedMilestone].description}</p>}</div>{milestoneTimeline(orderedMilestones[selectedMilestone]) && <span className="shrink-0 text-sm text-muted-foreground">{milestoneTimeline(orderedMilestones[selectedMilestone])}</span>}</div>}
								{orderedMilestones.length > 1 && <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Select milestone"><span className="sr-only">Milestone timelines</span>{orderedMilestones.map((item, index) => <button key={`${item.title}-${index}`} type="button" aria-pressed={selectedMilestone === index} onClick={() => setSelectedMilestone(index)} className={`shrink-0 rounded-full border px-3 py-1 text-xs ${selectedMilestone === index ? "border-company-300 bg-company-100 font-medium text-company-900 dark:border-green-800 dark:bg-green-950 dark:text-green-100" : "border-border bg-background text-muted-foreground hover:bg-accent"}`}>{item.year || item.title}</button>)}</div>}
							</div>
						) : <ul className="grid gap-2 sm:grid-cols-2">{orderedMilestones.map((item, index) => <li key={`${item.title}-${index}`} className="flex justify-between gap-3 rounded-lg border border-company-200 bg-company-50 p-3 dark:border-company-800 dark:bg-company-950/40"><div><span className="font-medium">{item.title}</span>{item.description && <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>}</div>{milestoneTimeline(item) && <span className="shrink-0 text-sm text-muted-foreground">{milestoneTimeline(item)}</span>}</li>)}</ul> : canEdit ? <p className="text-sm text-muted-foreground">Add company milestones and achievements.</p> : null}
					</CardContent>
				</Card>
			)}

			<Card className="border border-company-200 bg-company-50 shadow-sm dark:border-company-800 dark:bg-company-900/50">
				<CardContent className="p-4">
					<div className="mb-3 flex items-center justify-between">
						<div className="flex items-center gap-2"><h2 className="text-lg font-semibold">Locations</h2>{canEdit && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{locations.length}/{MAX_COMPANY_ENTRIES}</span>}</div>
						{canEdit && (
							<Dialog open={locationsOpen} onOpenChange={setLocationsOpen}>
								<DialogTrigger asChild><EditIconButton label="Edit company locations" /></DialogTrigger>
								<DialogContent className="sm:max-w-lg">
									<DialogHeader><DialogTitle>Edit Locations</DialogTitle></DialogHeader>
									<div className="space-y-3">
										<div className="flex gap-2"><Input value={newLocation} maxLength={100} placeholder="Add a location" aria-label="New location" onChange={(event) => setNewLocation(event.target.value)} onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), addLocation())} /><Button type="button" variant="outline" onClick={addLocation} disabled={locations.length >= MAX_COMPANY_ENTRIES || !newLocation.trim()}><Plus className="mr-2 h-4 w-4" />Add</Button></div>
										<p className="text-xs text-muted-foreground">Add up to 5 locations.</p>
										<div className="flex flex-wrap gap-2">{locations.map((location, index) => <span key={location} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm ${locationTones[index % locationTones.length]}`}>{location}<button type="button" aria-label={`Remove ${location}`} onClick={() => setLocations((items) => items.filter((item) => item !== location))}><X className="h-3 w-3" /></button></span>)}</div>
									</div>
									<div className="flex justify-end"><Button onClick={() => void save("locations", locations.slice(0, MAX_COMPANY_ENTRIES))} disabled={saving}>{saving ? "Saving…" : "Save"}</Button></div>
								</DialogContent>
							</Dialog>
						)}
					</div>
					{locations.length ? <div className="flex flex-wrap gap-2">{locations.slice(0, MAX_COMPANY_ENTRIES).map((location, index) => <span key={location} className={`rounded-full px-3 py-1 text-sm font-medium ${locationTones[index % locationTones.length]}`}>{location}</span>)}</div> : canEdit ? <p className="text-sm text-muted-foreground">Add company locations.</p> : null}
				</CardContent>
			</Card>
		</>
	)
}

export default CompanyProfileSections
