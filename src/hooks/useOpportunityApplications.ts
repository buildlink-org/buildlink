import { useMemo } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/contexts/AuthContext"
import {
	opportunityApplicationsService,
	opportunityQueryKeys,
	type ApplicantStatus,
	type ApplicationInput,
	type MyApplication,
	type PosterStatus,
	type Submission,
} from "@/services/opportunityApplicationsService"

const STALE_MS = 60_000

/**
 * Applications the signed-in user has sent. One query is shared by every
 * opportunity card in the feed, so each card can show "Applied" without its
 * own request.
 */
interface QueryOptions {
	enabled?: boolean
	/** Inbox panels always show fresh data when opened */
	fresh?: boolean
}

export function useMyApplications({ enabled = true, fresh = false }: QueryOptions = {}) {
	const { user } = useAuth()
	const query = useQuery({
		queryKey: opportunityQueryKeys.myApplications(user?.id),
		enabled: !!user && enabled,
		staleTime: STALE_MS,
		refetchOnMount: fresh ? "always" : true,
		// The table may not exist until the migration is applied; don't hammer it
		retry: 1,
		queryFn: async () => {
			const { data, error } = await opportunityApplicationsService.getMyApplications()
			if (error) throw error
			return data
		},
	})

	const byPostId = useMemo(() => {
		const map = new Map<string, MyApplication>()
		for (const application of query.data ?? []) map.set(application.post_id, application)
		return map
	}, [query.data])

	return { ...query, applications: query.data ?? [], byPostId }
}

/** Applications to opportunities the signed-in user posted */
export function useMySubmissions({ enabled = true, fresh = false }: QueryOptions = {}) {
	const { user } = useAuth()
	const query = useQuery({
		queryKey: opportunityQueryKeys.mySubmissions(user?.id),
		enabled: !!user && enabled,
		staleTime: STALE_MS,
		refetchOnMount: fresh ? "always" : true,
		retry: 1,
		queryFn: async () => {
			const { data, error } = await opportunityApplicationsService.getMySubmissions()
			if (error) throw error
			return data
		},
	})

	const countByPostId = useMemo(() => {
		const map = new Map<string, number>()
		for (const submission of query.data ?? []) map.set(submission.post_id, (map.get(submission.post_id) ?? 0) + 1)
		return map
	}, [query.data])

	return { ...query, submissions: query.data ?? [], countByPostId }
}

export function useApplyToOpportunity() {
	const queryClient = useQueryClient()
	const { user } = useAuth()
	return useMutation({
		mutationFn: async (input: Omit<ApplicationInput, "applicantId">) => {
			if (!user) throw new Error("Not signed in")
			const { data, error } = await opportunityApplicationsService.apply({ ...input, applicantId: user.id })
			if (error) throw error
			return data
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: opportunityQueryKeys.myApplications(user?.id) }),
	})
}

export function useUpdateSubmissionStatus() {
	const queryClient = useQueryClient()
	const { user } = useAuth()
	const key = opportunityQueryKeys.mySubmissions(user?.id)
	return useMutation({
		mutationFn: async ({ id, status, note }: { id: string; status: PosterStatus; note?: string }) => {
			const { error } = await opportunityApplicationsService.updateStatusAsPoster(id, status, note)
			if (error) throw error
		},
		// Move the card immediately; roll back if the database refuses
		onMutate: async ({ id, status, note }) => {
			await queryClient.cancelQueries({ queryKey: key })
			const previous = queryClient.getQueryData<Submission[]>(key)
			queryClient.setQueryData<Submission[]>(key, (current) =>
				current?.map((s) => (s.id === id ? { ...s, status, poster_note: note !== undefined ? note || null : s.poster_note } : s)),
			)
			return { previous }
		},
		onError: (_error, _vars, context) => {
			if (context?.previous) queryClient.setQueryData(key, context.previous)
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
	})
}

export function useRespondToApplication() {
	const queryClient = useQueryClient()
	const { user } = useAuth()
	const key = opportunityQueryKeys.myApplications(user?.id)
	return useMutation({
		mutationFn: async ({ id, status }: { id: string; status: ApplicantStatus }) => {
			const { error } = await opportunityApplicationsService.respondAsApplicant(id, status)
			if (error) throw error
		},
		onMutate: async ({ id, status }) => {
			await queryClient.cancelQueries({ queryKey: key })
			const previous = queryClient.getQueryData<MyApplication[]>(key)
			queryClient.setQueryData<MyApplication[]>(key, (current) => current?.map((a) => (a.id === id ? { ...a, status } : a)))
			return { previous }
		},
		onError: (_error, _vars, context) => {
			if (context?.previous) queryClient.setQueryData(key, context.previous)
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
	})
}
