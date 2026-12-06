import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { postsService } from "@/services/postsService"
import { useToast } from "@/hooks/use-toast"
import { uploadPostImages, uploadPostDocument } from "@/lib/uploadUtils"
import {
	MediaItem,
	MediaUploader,
	MediaLayoutEditor,
	getPostImageFiles,
} from "@/components/media"
import { POST_STATUS_PLACEHOLDERS, PostStatus } from "@/components/postStatusPlaceholders"
import { EXPERIENCE_LEVELS, OPPORTUNITY_TYPES, type ExperienceLevel, type OpportunityType } from "@/types/posts"
import { buildOpportunityContent } from "@/lib/opportunity"

const CONTENT_LIMIT = 600

const EMPTY_OPPORTUNITY = {
	title: "",
	company: "",
	location: "",
	type: "Full Time" as OpportunityType,
	experience: "Competent" as ExperienceLevel,
}

interface CreatePostDialogProps {
	onPostCreated?: () => void
}

interface FormData {
	content: string
	status: PostStatus
}

export const CreatePostDialog = ({ onPostCreated }: CreatePostDialogProps) => {
	const { user } = useAuth()
	const { toast } = useToast()
	const [open, setOpen] = useState(false)
	const [isLoading, setIsLoading] = useState(false)
	const [formData, setFormData] = useState<FormData>({
		content: "",
		status: "industry",
	})
	const [opportunity, setOpportunity] = useState(EMPTY_OPPORTUNITY)
	const [mediaItems, setMediaItems] = useState<MediaItem[]>([])
	const [layoutEditorOpen, setLayoutEditorOpen] = useState(false)

	const mediaItemsRef = useRef(mediaItems)
	mediaItemsRef.current = mediaItems

	// Clean up object URLs on component unmount only to prevent premature cache eviction across browsers
	useEffect(() => {
		return () => {
			mediaItemsRef.current.forEach((item) => {
				if (item.previewUrl?.startsWith("blob:")) {
					URL.revokeObjectURL(item.previewUrl)
				}
			})
		}
	}, [])

	const handleStatusChange = (value: PostStatus) => {
		// When switching to opportunity, remove any PDF attachments since opportunity does not permit PDFs
		if (value === "opportunity") {
			const withoutPdf = mediaItems.filter((item) => {
				if (item.type === "pdf") {
					if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
					return false
				}
				return true
			})
			setMediaItems(withoutPdf)
		}
		setFormData((prev) => ({ ...prev, status: value }))
	}

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!user || !canSubmit || isLoading) return

		setIsLoading(true)
		try {
			let image_url: string | undefined
			let document_url: string | undefined
			let document_name: string | undefined

			const imageFiles = getPostImageFiles(mediaItems)

			const pdfItem = mediaItems.find((m) => m.type === "pdf" && m.file)

			// ── Multi-Image Upload ──────────────────────────────────────
			if (imageFiles.length > 0) {
				const { urls, errors } = await uploadPostImages(imageFiles, user.id)

				if (errors.length > 0 && urls.length === 0) {
					toast({
						title: "Image Upload Failed",
						description: errors[0] ?? "Could not upload image(s).",
						variant: "destructive",
					})
					return
				}

				if (urls.length === 1) {
					image_url = urls[0]
				} else if (urls.length > 1) {
					image_url = JSON.stringify(urls)
				}
			}

			// ── Document Upload (only allowed for industry & project) ─────
			if (pdfItem?.file && formData.status !== "opportunity") {
				const { url, error: uploadError } = await uploadPostDocument(pdfItem.file, user.id)
				if (uploadError || !url) {
					toast({
						title: "Document Upload Failed",
						description: uploadError ?? "Could not upload document.",
						variant: "destructive",
					})
					return
				}
				document_url = url
				document_name = pdfItem.name || pdfItem.file.name
			}

			const content = isOpportunity
				? buildOpportunityContent({ ...opportunity, description: formData.content })
				: formData.content.trim()

			const { error } = await postsService.createPost({
				content,
				category: formData.status,
				user_id: user.id,
				image_url,
				document_url,
				document_name,
			})

			if (error) throw error

			toast({
				title: "Success",
				description: "Your post has been created successfully!",
			})

			// Reset form
			mediaItems.forEach((item) => {
				if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
			})
			setFormData({ content: "", status: "industry" })
			setOpportunity(EMPTY_OPPORTUNITY)
			setMediaItems([])
			setOpen(false)
			onPostCreated?.()
		} catch (error) {
			console.error("[CreatePostDialog] Unexpected error creating post:", error)
			toast({
				title: "Error",
				description: "Failed to create post. Please try again.",
				variant: "destructive",
			})
		} finally {
			setIsLoading(false)
		}
	}

	const isProject = formData.status === "project"
	const isOpportunity = formData.status === "opportunity"
	const canSubmit =
		!!formData.content.trim() && (!isOpportunity || (!!opportunity.title.trim() && !!opportunity.location.trim()))
	const setOpportunityField = <K extends keyof typeof EMPTY_OPPORTUNITY>(key: K, value: (typeof EMPTY_OPPORTUNITY)[K]) =>
		setOpportunity((prev) => ({ ...prev, [key]: value }))
	const allowPdf = formData.status !== "opportunity"

	return (
		<>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogTrigger asChild>
					<Button className="w-full">
						<Plus className="mr-2 h-4 w-4" />
						Create Post
					</Button>
				</DialogTrigger>

				<DialogContent
					className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto"
					description="Create a new post with status, content, and media attachments"
				>
					<DialogHeader>
						<DialogTitle>Create New Post</DialogTitle>
					</DialogHeader>

					<form onSubmit={handleSubmit} className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="post-status">Status</Label>
							<Select value={formData.status} onValueChange={handleStatusChange}>
								<SelectTrigger id="post-status">
									<SelectValue placeholder="Select status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="industry">Industry</SelectItem>
									<SelectItem value="project">Project</SelectItem>
									<SelectItem value="opportunity">Opportunity</SelectItem>
								</SelectContent>
							</Select>
						</div>

						{isOpportunity && (
							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-2 sm:col-span-2">
									<Label htmlFor="opportunity-title">Title</Label>
									<Input
										id="opportunity-title"
										value={opportunity.title}
										maxLength={120}
										onChange={(e) => setOpportunityField("title", e.target.value)}
										placeholder="e.g. Site Engineer"
										required
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="opportunity-company">Company (optional)</Label>
									<Input
										id="opportunity-company"
										value={opportunity.company}
										maxLength={120}
										onChange={(e) => setOpportunityField("company", e.target.value)}
										placeholder="e.g. Acme Builders"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="opportunity-location">Location</Label>
									<Input
										id="opportunity-location"
										value={opportunity.location}
										maxLength={120}
										onChange={(e) => setOpportunityField("location", e.target.value)}
										placeholder="e.g. Nairobi"
										required
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="opportunity-type">Type</Label>
									<Select value={opportunity.type} onValueChange={(v) => setOpportunityField("type", v as OpportunityType)}>
										<SelectTrigger id="opportunity-type">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{OPPORTUNITY_TYPES.map((type) => (
												<SelectItem key={type} value={type}>
													{type}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-2">
									<Label htmlFor="opportunity-experience">Experience</Label>
									<Select
										value={opportunity.experience}
										onValueChange={(v) => setOpportunityField("experience", v as ExperienceLevel)}>
										<SelectTrigger id="opportunity-experience">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{EXPERIENCE_LEVELS.map((level) => (
												<SelectItem key={level} value={level}>
													{level}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
							</div>
						)}

						<div className="space-y-2">
							<div className="flex items-center justify-between">
								<Label htmlFor="content">{isOpportunity ? "Description" : "Content"}</Label>
								<span className="text-xs text-muted-foreground font-mono">
									{formData.content.length} / {CONTENT_LIMIT} characters
								</span>
							</div>
							<Textarea
								id="content"
								value={formData.content}
								maxLength={CONTENT_LIMIT}
								onChange={(e) =>
									setFormData((prev) => ({
										...prev,
										content: e.target.value.slice(0, CONTENT_LIMIT),
									}))
								}
								placeholder={POST_STATUS_PLACEHOLDERS[formData.status]}
								rows={4}
								required
							/>
						</div>

						<MediaUploader
							mediaItems={mediaItems}
							onChange={setMediaItems}
							allowPdf={allowPdf}
							isProject={isProject}
							onOpenLayoutEditor={() => setLayoutEditorOpen(true)}
							disabled={isLoading}
						/>

						<div className="flex justify-end space-x-2 pt-4 border-t">
							<Button
								type="button"
								variant="outline"
								onClick={() => setOpen(false)}
								disabled={isLoading}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={isLoading || !canSubmit}>
								{isLoading ? "Creating..." : "Create Post"}
							</Button>
						</div>
					</form>
				</DialogContent>
			</Dialog>

			{isProject && (
				<MediaLayoutEditor
					open={layoutEditorOpen}
					onOpenChange={setLayoutEditorOpen}
					items={mediaItems}
					onSave={(updated) => setMediaItems(updated)}
				/>
			)}
		</>
	)
}

export default CreatePostDialog
