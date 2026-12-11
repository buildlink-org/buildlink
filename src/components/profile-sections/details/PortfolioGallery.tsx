import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import PortfolioThumbnail from "./PortfolioThumbnail"
import { Button } from "@/components/ui/button"
import { Trash, FileText, Edit, Check, X, Image as ImageIcon, GripVertical, ArrowLeftRight, ExternalLink, ChevronLeft, ChevronRight } from "lucide-react"
import { PortfolioItem } from "@/types"
import MediaPreview from "@/components/ui/media-preview"
import { supabase } from "@/integrations/supabase/client"
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"

// PDF Canvas Page Carousel Viewer
const PdfCanvasViewer = ({ url, title }: { url: string; title: string }) => {
	const [numPages, setNumPages] = useState<number>(0)
	const [currentPage, setCurrentPage] = useState<number>(1)
	const [loading, setLoading] = useState<boolean>(true)
	const [error, setError] = useState<boolean>(false)
	const canvasRef = useRef<HTMLCanvasElement>(null)

	useEffect(() => {
		let isMounted = true
		setLoading(true)
		setError(false)

		const loadPdf = async () => {
			try {
				const pdfjsLib = await import("pdfjs-dist")
				pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
				const pdf = await pdfjsLib.getDocument(url).promise
				if (!isMounted) return
				setNumPages(pdf.numPages)

				const page = await pdf.getPage(currentPage)
				if (!isMounted || !canvasRef.current) return

				const viewport = page.getViewport({ scale: 1.3 })
				const canvas = canvasRef.current
				const context = canvas.getContext("2d")
				if (!context) return

				canvas.height = viewport.height
				canvas.width = viewport.width

				await page.render({ canvasContext: context, viewport }).promise
				if (isMounted) setLoading(false)
			} catch {
				if (isMounted) {
					setError(true)
					setLoading(false)
				}
			}
		}

		loadPdf()
		return () => {
			isMounted = false
		}
	}, [url, currentPage])

	if (error) {
		return (
			<div className="w-full h-full max-h-[72vh] max-w-5xl rounded-lg overflow-hidden border border-white/10 bg-slate-900 shadow-2xl flex flex-col">
				<iframe src={`${url}#toolbar=1&navpanes=0&scrollbar=1`} className="w-full h-full border-0" title={title} />
			</div>
		)
	}

	return (
		<div className="flex h-full min-h-0 w-full min-w-0 flex-col items-center overflow-hidden">
			<div className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-slate-900/90 p-2 shadow-2xl">
				{loading && (
					<div className="absolute inset-0 flex items-center justify-center bg-slate-900/90 text-white z-10 rounded-lg">
						<div className="flex flex-col items-center gap-2">
							<div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
							<span className="text-xs text-gray-300 font-mono">Loading Page {currentPage}...</span>
						</div>
					</div>
				)}
				<canvas ref={canvasRef} className="max-h-full max-w-full rounded object-contain shadow-lg" />
			</div>

			{numPages > 1 && (
				<div className="mt-2 flex shrink-0 items-center space-x-3 rounded-full border border-white/10 bg-black/60 px-4 py-1.5 shadow-lg backdrop-blur-md">
					<Button
						variant="ghost"
						size="sm"
						disabled={currentPage <= 1}
						onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
						className="text-xs text-white hover:bg-white/20 h-7 px-2"
					>
						‹ Prev Page
					</Button>
					<span className="text-xs text-gray-300 font-mono">
						Page {currentPage} of {numPages}
					</span>
					<Button
						variant="ghost"
						size="sm"
						disabled={currentPage >= numPages}
						onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
						className="text-xs text-white hover:bg-white/20 h-7 px-2"
					>
						Next Page ›
					</Button>
				</div>
			)}
		</div>
	)
}


interface PortfolioGalleryProps {
	open: boolean
	setOpen: (open: boolean) => void
	portfolio: PortfolioItem[]
	canEdit?: boolean
	onRemove?: (id: string) => void
	onRename?: (id: string, name: string) => Promise<void>
	onReorder?: (reordered: PortfolioItem[]) => Promise<void>
	onSwapThumbnail?: (id: string, url: string) => Promise<void>
	profileId?: string
	updating?: boolean
	activeIndex?: number
	setActiveIndex?: (i: number) => void
	directViewerMode?: boolean
	setDirectViewerMode?: (direct: boolean) => void
}

const PortfolioGallery: React.FC<PortfolioGalleryProps> = ({
	open,
	setOpen,
	portfolio,
	canEdit = false,
	onRemove,
	onRename,
	onReorder,
	onSwapThumbnail,
	profileId,
	updating = false,
	activeIndex = 0,
	setActiveIndex,
	directViewerMode = false,
	setDirectViewerMode,
}) => {
	const scrollRef = useRef<HTMLDivElement>(null)

	// Inline rename
	const [editingId, setEditingId] = useState<string | null>(null)
	const [editDraft, setEditDraft] = useState("")

	// Thumbnail swap
	const [swappingId, setSwappingId] = useState<string | null>(null)
	const thumbInputRef = useRef<HTMLInputElement | null>(null)
	const [thumbUploading, setThumbUploading] = useState(false)

	// Arrange mode (drag-to-reorder inside the gallery)
	const [arrangeMode, setArrangeMode] = useState(false)
	const dragItem = useRef<number | null>(null)
	const dragOverItem = useRef<number | null>(null)
	// Local reorder buffer so we can show the new order immediately
	const [localOrder, setLocalOrder] = useState<PortfolioItem[]>([])

	useEffect(() => {
		setLocalOrder(portfolio)
	}, [portfolio])

	const activeItem = useMemo(() => {
		return localOrder?.[activeIndex]
	}, [localOrder, activeIndex])

	useEffect(() => {
		if (!open) return
		setTimeout(() => {
			if (scrollRef.current) {
				const items = scrollRef.current.querySelectorAll(".portfolio-gallery-item")
				if (items[activeIndex]) {
					;(items[activeIndex] as HTMLElement).scrollIntoView({ behavior: "smooth", block: "center" })
				}
			}
		}, 100)
	}, [open, activeIndex, portfolio.length])

	// Reset local state when gallery closes
	useEffect(() => {
		if (!open) {
			setEditingId(null)
			setArrangeMode(false)
		}
	}, [open])

	const [viewerOpen, setViewerOpen] = useState(false)
	const [viewerIndex, setViewerIndex] = useState(0)
	const [mediaIndex, setMediaIndex] = useState(0)
	const mediaTouchStart = useRef<number | null>(null)

	useEffect(() => {
		setMediaIndex(0)
	}, [viewerIndex, viewerOpen])
	// Auto-launch viewer when opened in directViewerMode
	useEffect(() => {
		if (open && directViewerMode) {
			setViewerIndex(activeIndex)
			setViewerOpen(true)
		}
	}, [open, directViewerMode, activeIndex])

	const openViewer = (index: number) => {
		setViewerIndex(index)
		if (setActiveIndex) setActiveIndex(index)
		setViewerOpen(true)
	}

	const handleCloseViewer = () => {
		setViewerOpen(false)
		if (directViewerMode) {
			setDirectViewerMode?.(false)
			setOpen(false)
		}
	}

	const handleOpenChange = (isOpen: boolean) => {
		setOpen(isOpen)
		if (!isOpen) {
			setDirectViewerMode?.(false)
			setViewerOpen(false)
		}
	}

	const handleViewerPrev = () => {
		const nextIdx = (viewerIndex - 1 + localOrder.length) % localOrder.length
		setViewerIndex(nextIdx)
		if (setActiveIndex) setActiveIndex(nextIdx)
	}

	const handleViewerNext = () => {
		const nextIdx = (viewerIndex + 1) % localOrder.length
		setViewerIndex(nextIdx)
		if (setActiveIndex) setActiveIndex(nextIdx)
	}

	// Keyboard arrow navigation in viewer
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (!viewerOpen) return
			if (e.key === "ArrowLeft") handleViewerPrev()
			if (e.key === "ArrowRight") handleViewerNext()
			if (e.key === "Escape") handleCloseViewer()
		}
		window.addEventListener("keydown", handleKeyDown)
		return () => window.removeEventListener("keydown", handleKeyDown)
	}, [viewerOpen, localOrder.length, viewerIndex])

	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- legacy callback shape
	const handleItemClick = (item: any, index: number) => {
		if (editingId || arrangeMode) return
		openViewer(index)
	}

	// ── Inline rename ────────────────────────────────────────────────────────
	const startEdit = (item: PortfolioItem, e: React.MouseEvent) => {
		e.stopPropagation()
		setEditingId(item.id)
		setEditDraft(item.name)
	}

	const commitEdit = async (e?: React.MouseEvent | React.KeyboardEvent) => {
		e?.stopPropagation()
		if (!editingId || !onRename) return
		const name = editDraft.trim()
		if (name) await onRename(editingId, name)
		setEditingId(null)
	}

	const cancelEdit = (e?: React.MouseEvent) => {
		e?.stopPropagation()
		setEditingId(null)
	}

	// ── Thumbnail swap ───────────────────────────────────────────────────────
	const startThumbSwap = (id: string, e: React.MouseEvent) => {
		e.stopPropagation()
		setSwappingId(id)
		thumbInputRef.current?.click()
	}

	const handleThumbFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0]
		if (!file || !swappingId || !profileId) return

		setThumbUploading(true)
		const ext = file.name.split(".").pop()
		const filename = `${profileId}/thumbnails/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
		const { data, error } = await supabase.storage.from("portfolio").upload(filename, file, { upsert: false })
		setThumbUploading(false)
		if (error || !data) {
			setSwappingId(null)
			return
		}
		const { data: pub } = supabase.storage.from("portfolio").getPublicUrl(filename)
		if (onSwapThumbnail) await onSwapThumbnail(swappingId, pub.publicUrl)
		setSwappingId(null)
		if (thumbInputRef.current) thumbInputRef.current.value = ""
	}

	// ── Drag-to-reorder ──────────────────────────────────────────────────────
	const handleDragStart = (index: number) => {
		dragItem.current = index
	}

	const handleDragEnter = (index: number) => {
		dragOverItem.current = index
	}

	const handleDragEnd = async () => {
		if (dragItem.current === null || dragOverItem.current === null) return
		if (dragItem.current === dragOverItem.current) {
			dragItem.current = null
			dragOverItem.current = null
			return
		}
		const reordered = [...localOrder]
		const [moved] = reordered.splice(dragItem.current, 1)
		reordered.splice(dragOverItem.current, 0, moved)
		dragItem.current = null
		dragOverItem.current = null
		setLocalOrder(reordered)
		if (onReorder) await onReorder(reordered)
	}

	// eslint-disable-next-line @typescript-eslint/no-explicit-any -- legacy render signature
	const renderPortfolioCard = (item: any, index: number) => {
		const isEditing = editingId === item.id
		const metaLine = [item.role, item.location].filter(Boolean).join(" · ")
		const typeLine = [item.year, item.projectType].filter(Boolean).join(" · ")
		const metaBlock =
			metaLine || typeLine ? (
				<div className="mt-0.5 space-y-0.5 text-[11px] text-muted-foreground">
					{metaLine && <p className="truncate">{metaLine}</p>}
					{typeLine && <p className="truncate">{typeLine}</p>}
				</div>
			) : null

		// Title row — shared between card types
		const titleRow = (
			<div className="flex items-center gap-1 group/title">
				{isEditing ? (
					<div className="flex flex-1 items-center gap-1 min-w-0" onClick={(e) => e.stopPropagation()}>
						<input
							autoFocus
							type="text"
							value={editDraft}
							onChange={(e) => setEditDraft(e.target.value)}
							onKeyDown={(e) => {
								// eslint-disable-next-line @typescript-eslint/no-explicit-any -- legacy cast
							if (e.key === "Enter") commitEdit(e as any)
								if (e.key === "Escape") cancelEdit()
							}}
							maxLength={80}
							className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-foreground outline-none border-b border-primary"
						/>
						<button type="button" onClick={commitEdit} className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 p-0.5" aria-label="Save">
							<Check className="h-3.5 w-3.5" />
						</button>
						<button type="button" onClick={cancelEdit} className="text-muted-foreground hover:text-destructive p-0.5" aria-label="Cancel">
							<X className="h-3.5 w-3.5" />
						</button>
					</div>
				) : (
					<>
						<span className="line-clamp-2 flex-1 text-sm font-semibold text-foreground">{item.name}</span>
						{canEdit && onRename && !arrangeMode && (
							<button
								type="button"
								onClick={(e) => startEdit(item, e)}
								className="invisible group-hover/title:visible shrink-0 p-0.5 text-muted-foreground hover:text-foreground"
								aria-label="Edit title">
								<Edit className="h-3.5 w-3.5" />
							</button>
						)}
					</>
				)}
			</div>
		)

		// For PDFs and links, show simple card
		if (item.type === "pdf" || item.type === "link") {
			return (
				<div
					className="cursor-pointer rounded-xl border-2 border-border bg-card p-6 transition-colors hover:bg-muted hover:text-foreground"
					onClick={() => handleItemClick(item, index)}>
					<div className="flex flex-col items-center space-y-4 text-center">
						<div className="flex h-16 w-16 items-center justify-center rounded-lg bg-muted">
							{item.type === "pdf" ? <FileText className="h-8 w-8 text-red-500" /> : <ExternalLink className="h-8 w-8 text-blue-500" />}
						</div>
						<div className="w-full space-y-2">
							{titleRow}
							{metaBlock}
							{item.description && <p className="line-clamp-2 text-xs text-muted-foreground">{item.description.slice(0, 200)}</p>}
							<span className={`inline-block text-xs px-2 py-1 rounded-md font-medium ${item.type === "pdf" ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300" : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"}`}>
								{item.type === "pdf" ? "PDF Document" : "External Link"}
							</span>
						</div>
					</div>
				</div>
			)
		}

		// For images: show thumbnail + swap overlay
		return (
			<div
				className="cursor-pointer transition-transform hover:scale-105"
				onClick={() => handleItemClick(item, index)}>
				<div className="relative group/card">
					<PortfolioThumbnail
						type={item.type}
						url={item.url}
						name={item.name}
						thumbnailUrl={item.thumbnailUrl}
					/>
					{/* Swap thumbnail overlay */}
					{canEdit && onSwapThumbnail && !arrangeMode && (
						<button
							type="button"
							onClick={(e) => startThumbSwap(item.id, e)}
							className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/50 opacity-0 group-hover/card:opacity-100 transition-opacity text-white text-xs font-medium rounded-t-xl"
							aria-label="Swap thumbnail">
							<ImageIcon className="h-5 w-5" />
							{thumbUploading && swappingId === item.id ? "Uploading…" : "Swap thumbnail"}
						</button>
					)}
				</div>
				<div className="min-h-[68px] border-t border-border bg-muted/40 px-3 py-3">
					{titleRow}
					{metaBlock}
					{item.description && <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.description.slice(0, 200)}</div>}
					<span className="mt-2 inline-block rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800 dark:bg-green-950/60 dark:text-green-300">{item.type.toUpperCase()}</span>
				</div>
			</div>
		)
	}

	const currentViewerItem = localOrder[viewerIndex]

	return (
		<>
			<Dialog open={open && !directViewerMode} onOpenChange={handleOpenChange}>
				<DialogContent
					className="w-[calc(100vw-2rem)] max-w-4xl rounded-xl shadow-lg p-4 sm:p-6"
					description="View, rearrange, rename, or remove your portfolio projects">
					<DialogHeader className="flex-row items-center justify-between gap-2 flex-wrap">
						<DialogTitle className="text-lg font-semibold">Portfolio Projects</DialogTitle>
						{canEdit && localOrder.length > 1 && (
							<Button
								variant={arrangeMode ? "default" : "outline"}
								size="sm"
								className="gap-2 text-xs"
								onClick={() => setArrangeMode((v) => !v)}>
								<ArrowLeftRight className="h-3.5 w-3.5" />
								{arrangeMode ? "Done arranging" : "Arrange"}
							</Button>
						)}
					</DialogHeader>

					{arrangeMode && (
						<p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
							Drag cards to reorder. Click <strong>Done arranging</strong> when finished.
						</p>
					)}

					<div
						ref={scrollRef}
						className="my-3 grid max-h-[68vh] grid-cols-1 gap-6 overflow-y-auto sm:grid-cols-2 md:grid-cols-3">
						{localOrder.map((item, i) => (
							<div
								key={item.id}
								className={`portfolio-gallery-item space-y-3 ${arrangeMode ? "cursor-grab active:cursor-grabbing" : ""}`}
								draggable={arrangeMode}
								onDragStart={() => arrangeMode && handleDragStart(i)}
								onDragEnter={() => arrangeMode && handleDragEnter(i)}
								onDragEnd={() => arrangeMode && handleDragEnd()}
								onDragOver={(e) => e.preventDefault()}>
								{arrangeMode && (
									<div className="flex items-center gap-1 text-xs text-muted-foreground px-1">
										<GripVertical className="h-3.5 w-3.5" />
										<span>Drag to reorder</span>
									</div>
								)}
								<div className={`overflow-hidden rounded-xl`}>{renderPortfolioCard(item, i)}</div>

								{/* Delete button below each item */}
								{canEdit && typeof onRemove === "function" && !arrangeMode && (
									<Button
										variant="outline"
										size="sm"
										className="w-full border-red-600 text-red-600 hover:border-red-300 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:border-red-700 dark:hover:bg-red-950/40"
										onClick={(e) => {
											e.stopPropagation()
											onRemove(item.id)
										}}
										disabled={updating}>
										<Trash className="mr-2 h-4 w-4" />
										Remove
									</Button>
								)}
							</div>
						))}
					</div>

					{/* Hidden file input for thumbnail swap */}
					<input
						type="file"
						accept="image/*"
						ref={thumbInputRef}
						onChange={handleThumbFileChange}
						className="sr-only"
						tabIndex={-1}
					/>

					<DialogClose asChild>
						<Button
							variant="outline"
							size="lg"
							className="mt-3 w-full font-semibold">
							Close
						</Button>
					</DialogClose>
				</DialogContent>
			</Dialog>

			{/* Sideways Carousel Project View Screen */}
			{currentViewerItem && (
				<Dialog open={viewerOpen} onOpenChange={(v) => { if (!v) handleCloseViewer() }}>
					<DialogContent
						showCloseButton={false}
						overlayClassName="z-[1000]"
						className="z-[1001] inset-0 left-0 top-0 flex h-[100dvh] max-h-none w-full max-w-none translate-x-0 translate-y-0 flex-col overflow-hidden rounded-none border-none bg-slate-950/95 p-0 text-white shadow-2xl sm:left-[50%] sm:top-[50%] sm:h-[90dvh] sm:max-h-[calc(100dvh-2rem)] sm:w-[95vw] sm:max-w-6xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg">
						{/* Top Header */}
						<div className="z-50 flex shrink-0 items-center justify-between border-b border-white/10 bg-slate-900/80 px-3 pb-3 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-md sm:p-4">
							<div className="flex items-center space-x-3 min-w-0 flex-1">
								<div className="min-w-0">
									<DialogTitle className="text-base sm:text-lg font-bold text-white truncate">{currentViewerItem.name}</DialogTitle>
									{([currentViewerItem.role, currentViewerItem.location, currentViewerItem.year, currentViewerItem.projectType].filter(Boolean).length > 0) && (
										<p className="truncate text-xs text-gray-400">
											{[currentViewerItem.role, currentViewerItem.location, currentViewerItem.year, currentViewerItem.projectType].filter(Boolean).join(" · ")}
										</p>
									)}
								</div>
								<span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-primary/20 text-primary-foreground border border-primary/30 shrink-0 uppercase tracking-wider">
									{currentViewerItem.type}
								</span>
							</div>

							<div className="flex shrink-0 items-center space-x-1 sm:space-x-3">
								{localOrder.length > 1 && (
									<span className="hidden rounded-md bg-white/10 px-2 py-1 font-mono text-xs text-gray-400 min-[380px]:inline">
										Project {viewerIndex + 1} of {localOrder.length}
									</span>
								)}
								{currentViewerItem.type !== "link" && (
									<Button
									variant="ghost"
									size="icon"
									className="h-9 w-9 shrink-0 rounded-full text-white hover:bg-white/20"
									aria-label="Open original media"
									title="Open original media"
									onClick={() => window.open(currentViewerItem.url, "_blank", "noopener,noreferrer")}
								>
									<ExternalLink className="h-4 w-4" />
								</Button>
								)}
								<Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-full text-white hover:bg-white/20" onClick={handleCloseViewer}>
									<X className="h-5 w-5" />
								</Button>
							</div>
						</div>

						{/* Active project viewer */}
						<div className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden px-1 py-2 sm:p-6">
							<div className="flex h-full min-h-0 w-full max-w-5xl items-center justify-center overflow-hidden rounded-xl bg-black/40">
								{currentViewerItem.type === "pdf" ? (
									<PdfCanvasViewer key={currentViewerItem.id} url={currentViewerItem.url} title={currentViewerItem.name} />
								) : currentViewerItem.type === "link" ? (
									<div className="flex h-full w-full flex-col items-center justify-center bg-slate-900/90 p-6 text-center">
										<ExternalLink className="mb-3 h-14 w-14 text-blue-400" />
										<h4 className="mb-1 text-lg font-bold text-white">{currentViewerItem.name}</h4>
										{currentViewerItem.description && <p className="mb-4 line-clamp-3 text-xs text-gray-300">{currentViewerItem.description}</p>}
										<Button onClick={() => window.open(currentViewerItem.url, "_blank", "noopener,noreferrer")} size="sm" className="gap-2 font-semibold">
											<ExternalLink className="h-3.5 w-3.5" /> Open Project Link
										</Button>
									</div>
								) : currentViewerItem.mediaUrls && currentViewerItem.mediaUrls.length > 1 ? (
									<div
										className="relative flex h-full min-h-0 w-full items-center justify-center overflow-hidden"
										onTouchStart={(event) => { mediaTouchStart.current = event.touches[0].clientX }}
										onTouchEnd={(event) => {
											if (mediaTouchStart.current === null) return
											const difference = mediaTouchStart.current - event.changedTouches[0].clientX
											if (Math.abs(difference) > 40) {
												const direction = difference > 0 ? 1 : -1
												setMediaIndex((current) => (current + direction + currentViewerItem.mediaUrls!.length) % currentViewerItem.mediaUrls!.length)
											}
											mediaTouchStart.current = null
										}}
									>
										<img
											key={currentViewerItem.mediaUrls[mediaIndex]}
											src={currentViewerItem.mediaUrls[mediaIndex]}
											alt={`${currentViewerItem.name}, image ${mediaIndex + 1}`}
											className="h-full min-h-0 max-h-full w-full max-w-full rounded-lg object-contain transition-opacity duration-200"
										/>
										{currentViewerItem.mediaUrls.length > 1 && (
											<>
												<Button variant="ghost" size="icon" aria-label="Previous image" onClick={() => setMediaIndex((current) => (current - 1 + currentViewerItem.mediaUrls!.length) % currentViewerItem.mediaUrls!.length)} className="absolute left-3 h-9 w-9 rounded-full border border-white/20 bg-black/70 text-white hover:bg-black/90">
													<ChevronLeft className="h-5 w-5" />
												</Button>
												<Button variant="ghost" size="icon" aria-label="Next image" onClick={() => setMediaIndex((current) => (current + 1) % currentViewerItem.mediaUrls!.length)} className="absolute right-3 h-9 w-9 rounded-full border border-white/20 bg-black/70 text-white hover:bg-black/90">
													<ChevronRight className="h-5 w-5" />
												</Button>
												<div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/60 px-2.5 py-1.5">
													{currentViewerItem.mediaUrls.map((url, index) => (
														<button key={url} type="button" aria-label={`Go to image ${index + 1}`} aria-pressed={mediaIndex === index} onClick={() => setMediaIndex(index)} className={`h-1.5 rounded-full transition-all ${mediaIndex === index ? "w-5 bg-white" : "w-1.5 bg-white/45"}`} />
													))}
												</div>
											</>
										)}
									</div>
								) : (
									<img
										src={currentViewerItem.url}
										alt={currentViewerItem.name}
										className="max-h-full max-w-full rounded-lg object-contain"
									/>
								)}
							</div>

							{/* Left Arrow Navigation */}
							{localOrder.length > 1 && (
								<Button
									variant="ghost"
									size="icon"
									onClick={handleViewerPrev}
									className="absolute left-2 top-1/2 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white shadow-2xl transition-all hover:bg-black/90 active:scale-95 sm:left-4 sm:h-12 sm:w-12"
									aria-label="Previous project"
								>
									<ChevronLeft className="h-6 w-6" />
								</Button>
							)}

							{/* Right Arrow Navigation */}
							{localOrder.length > 1 && (
								<Button
									variant="ghost"
									size="icon"
									onClick={handleViewerNext}
									className="absolute right-2 top-1/2 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white shadow-2xl transition-all hover:bg-black/90 active:scale-95 sm:right-4 sm:h-12 sm:w-12"
									aria-label="Next project"
								>
									<ChevronRight className="h-6 w-6" />
								</Button>
							)}

						</div>

						{/* Bottom Thumbnail Ribbon */}
						{localOrder.length > 1 && (
							<div className="z-50 flex max-h-20 shrink-0 items-center justify-start space-x-2 overflow-x-auto border-t border-white/10 bg-slate-900/80 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:justify-center sm:p-3">
								{localOrder.map((item, idx) => (
									<button
										key={item.id}
										onClick={() => openViewer(idx)}
										className={`relative h-12 w-16 rounded-md overflow-hidden border-2 transition-all shrink-0 ${
											idx === viewerIndex ? "border-primary scale-105 shadow-lg ring-2 ring-primary/50" : "border-transparent opacity-50 hover:opacity-100"
										}`}
									>
										{item.thumbnailUrl ? (
											<img src={item.thumbnailUrl} alt={item.name} className="w-full h-full object-cover" />
										) : item.type === "pdf" ? (
											<div className="w-full h-full bg-red-950/80 flex items-center justify-center text-[10px] font-bold text-red-300">
												PDF
											</div>
										) : item.type === "link" ? (
											<div className="w-full h-full bg-blue-950/80 flex items-center justify-center text-[10px] font-bold text-blue-300">
												LINK
											</div>
										) : (
											<img src={item.url} alt={item.name} className="w-full h-full object-cover" />
										)}
									</button>
								))}
							</div>
						)}
					</DialogContent>
				</Dialog>
			)}
		</>
	)
}

export default PortfolioGallery