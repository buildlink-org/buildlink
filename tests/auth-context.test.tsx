import { useEffect } from "react"
import { act, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Session } from "@supabase/supabase-js"

// Capture the auth listener so tests can fire events the way supabase-js does
let emitAuthEvent: (event: string, session: Session | null) => void = () => {}
let storedSession: Session | null = null

vi.mock("@/integrations/supabase/client", () => ({
	AUTH_STORAGE_KEY: "sb-test-auth-token",
	supabase: {
		auth: {
			onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
				// Like supabase-js, an event's session is also what storage / getSession() now holds
				emitAuthEvent = (event, session) => {
					storedSession = session
					callback(event, session)
				}
				return { data: { subscription: { unsubscribe: vi.fn() } } }
			},
			getSession: () => Promise.resolve({ data: { session: storedSession && clone(storedSession) } }),
		},
	},
}))

import { AuthProvider, useAuth } from "@/contexts/AuthContext"

// supabase-js re-parses the session from storage, so every event carries a new object
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value))

const makeSession = (overrides: Partial<Session> = {}): Session =>
	({
		access_token: "access-1",
		refresh_token: "refresh-1",
		expires_at: Math.floor(Date.now() / 1000) + 3600,
		expires_in: 3600,
		token_type: "bearer",
		user: {
			id: "user-1",
			email: "user@example.com",
			updated_at: "2026-01-01T00:00:00Z",
			app_metadata: {},
			user_metadata: {},
			aud: "authenticated",
			created_at: "2026-01-01T00:00:00Z",
		},
		...overrides,
	}) as Session

const userEffectRuns = vi.fn()
const sessionEffectRuns = vi.fn()

// Mirrors the app's hooks that depend on the whole `user` object (useProfile, notifications, ...)
const Probe = () => {
	const { user, session } = useAuth()
	useEffect(() => {
		userEffectRuns(user?.id ?? null)
	}, [user])
	useEffect(() => {
		sessionEffectRuns(session?.access_token ?? null)
	}, [session])
	return <span data-testid="user">{user?.email ?? "signed-out"}</span>
}

const renderWithAuth = async () => {
	const result = render(
		<AuthProvider>
			<Probe />
		</AuthProvider>,
	)
	// Let the startup getSession() call settle before simulating later events
	await act(async () => {})
	return result
}

describe("AuthContext keeps user identity stable", () => {
	beforeEach(() => {
		userEffectRuns.mockClear()
		sessionEffectRuns.mockClear()
		storedSession = makeSession()
		localStorage.setItem("sb-test-auth-token", JSON.stringify(storedSession))
	})

	it("does not re-run user effects for startup events or tab-focus SIGNED_IN", async () => {
		await renderWithAuth()
		expect(screen.getByTestId("user")).toHaveTextContent("user@example.com")

		await act(async () => {
			emitAuthEvent("INITIAL_SESSION", clone(storedSession))
		})

		// What supabase-js fires each time the tab becomes visible again
		await act(async () => {
			emitAuthEvent("SIGNED_IN", clone(storedSession))
			emitAuthEvent("SIGNED_IN", clone(storedSession))
		})

		expect(userEffectRuns).toHaveBeenCalledTimes(1)
		expect(sessionEffectRuns).toHaveBeenCalledTimes(1)
	})

	it("updates the session on token refresh without changing the user", async () => {
		await renderWithAuth()

		await act(async () => {
			emitAuthEvent("TOKEN_REFRESHED", makeSession({ access_token: "access-2", refresh_token: "refresh-2" }))
		})

		expect(sessionEffectRuns).toHaveBeenLastCalledWith("access-2")
		expect(userEffectRuns).toHaveBeenCalledTimes(1)
	})

	it("propagates real user changes and sign-out", async () => {
		await renderWithAuth()

		const updated = makeSession()
		updated.user = { ...updated.user, email: "new@example.com", updated_at: "2026-02-01T00:00:00Z" }
		await act(async () => {
			emitAuthEvent("USER_UPDATED", updated)
		})
		expect(screen.getByTestId("user")).toHaveTextContent("new@example.com")
		expect(userEffectRuns).toHaveBeenCalledTimes(2)

		await act(async () => {
			emitAuthEvent("SIGNED_OUT", null)
		})
		expect(screen.getByTestId("user")).toHaveTextContent("signed-out")
		expect(userEffectRuns).toHaveBeenLastCalledWith(null)
	})
})
