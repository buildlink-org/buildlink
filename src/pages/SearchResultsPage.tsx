// src/pages/SearchResultsPage.tsx
import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchService, SearchResult } from "@/services/searchService";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import TopBar from "@/components/TopBar";
import CorePageGrid from "@/components/CorePageGrid";
import ResponsiveNavigation from "@/components/ResponsiveNavigation";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { SearchResultsSkeleton } from "@/components/skeletons/PageSkeletons";

export default function SearchResultsPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const [query, setQuery] = useState(q);
  const [profiles, setProfiles] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      if (q.trim().length < 2) {
        setProfiles([]);
        return;
      }
      setLoading(true);
      const { data } = await searchService.searchProfiles(q, {});
      setProfiles(data || []);
      setLoading(false);
    };
    run();
  }, [q]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setParams({ q: query.trim() });
  };

  return (
		<div className="min-h-screen bg-background">
			<TopBar onLogoClick={() => navigate("/")} />
			<OfflineIndicator />

			<CorePageGrid navigation={<ResponsiveNavigation loading={loading} />}>
				<div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-4">
				<main className="core-vertical-grid min-w-0 lg:col-span-12">
					<form
						onSubmit={submit}
						className="flex gap-2 pt-4">
						<Input
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder="Search people, opportunities, skills…"
						/>
						<Button type="submit">Search</Button>
					</form>

					{loading && <SearchResultsSkeleton />}

					{!loading && profiles.length === 0 && q.trim().length >= 2 && <p className="text-sm text-muted-foreground">No results for “{q}”.</p>}

					<div className="space-y-3">
						{profiles.map((p) => (
							<div
								key={p.id}
								className="group flex cursor-pointer items-center gap-3 rounded-lg border border-accent/20 p-3 hover:bg-accent/80"
								onClick={() => navigate(`/profile/${p.id}`)}>
								<Avatar className="h-12 w-12">
									<AvatarImage src={p.avatar || undefined} />
									<AvatarFallback>{p.full_name?.[0] || "U"}</AvatarFallback>
								</Avatar>
								<div className="min-w-0 flex-1">
									<div className="flex items-center gap-2">
										<p className="truncate font-medium group-hover:text-accent-foreground">{p.full_name || "Unknown"}</p>
										<Badge
											variant="outline"
											className="text-[10px] group-hover:border-accent-foreground group-hover:text-accent-foreground">
											{p.user_type}
										</Badge>
									</div>
									<p className="truncate text-xs text-muted-foreground group-hover:text-accent-foreground">
										{p.profession || p.title || "No profession"}
										{p.organization && ` • ${p.organization}`}
									</p>
									{p.skills && p.skills.length > 0 && (
										<div className="mt-1 flex flex-wrap gap-1">
											{p.skills.map((s, i) => (
												<Badge
													key={i}
													variant="secondary"
													className="text-[10px]">
													{s}
												</Badge>
											))}
										</div>
									)}
								</div>
								<Button
									variant="ghost"
									size="sm">
									View
								</Button>
							</div>
						))}
					</div>
				</main>
				</div>
			</CorePageGrid>
		</div>
  )
}