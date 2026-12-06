import { supabase } from "@/integrations/supabase/client"
import { Experiences, UserProfile } from "@/types"

export const profileService = {
	async getProfile(userId: string) {
		const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single()

		return { data, error }
	},

	async updateProfile(userId: string, updates: Record<string, any>) {
		const { data, error } = await supabase
			.from("profiles")
			.update({
				...updates,
				updated_at: new Date().toISOString(),
			})
			.eq("id", userId)
			.select()
			.single()

		return { data, error }
	},

	async uploadAvatar(userId: string, file: File) {
		const fileExt = file.name.split(".").pop()
		const fileName = `${userId}-${Math.random()}.${fileExt}`
		const filePath = `avatars/${fileName}`


		const { data: uploadData, error: uploadError } = await supabase.storage.from("uploads").upload(filePath, file, {upsert: true})

		if (uploadError) {
			return { data: null, error: uploadError }
		}

		const { data: publicUrlData } = supabase.storage.from("uploads").getPublicUrl(filePath)
		const publicUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;

    	//saving to database
		const { error: updateError } = await supabase
			.from("profiles")
			.update({ avatar: publicUrl })
			.eq("id", userId)
			.select()
    		.single();

			if (updateError) {
			return { data: null, error: updateError };
		}

		return {
			data: { avatar: publicUrl },
			error: null,
		};


	},

	async getStats() {
		try {
			// Count-only queries (`head: true` returns no rows), run in parallel.
			// Without `head`, each query downloaded every matching profile row.
			const countByType = (userType: string) =>
				supabase.from("profiles").select("id", { count: "exact", head: true }).eq("user_type", userType)

			const [
				{ count: professionalsCount, error: professionalsError },
				{ count: studentsCount, error: studentError },
				{ count: companiesCount, error: companiesError },
			] = await Promise.all([countByType("professional"), countByType("student"), countByType("company")])

			if (professionalsError) {
				console.error("Error counting professionals:", professionalsError)
				throw professionalsError
			}

			if (studentError) {
				console.error("Error counting professionals:", studentError)
				throw studentError
			}

			if (companiesError) {
				console.error("Error counting companies:", companiesError)
				throw companiesError
			}

			return {
				data: {
					professionalsCount: professionalsCount || 0,
					companiesCount: companiesCount || 0,
					studentsCount: studentsCount || 0,
				},
				error: null,
			}
		} catch (error) {
			console.error("Error in getStats:", error)
			return {
				data: null,
				error: error,
			}
		}
	},
}
