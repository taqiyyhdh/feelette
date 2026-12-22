import { ArchiveBrowser } from "@/features/archive/components/ArchiveBrowser";
import { FilterChips } from "@/features/archive/components/FilterChips";
import { searchEntries } from "@/features/archive/queries";
import { parseArchiveFilters } from "@/features/archive/schema";
import { getTags } from "@/features/tags/queries";

export const metadata = { title: "arsip · feelette" };

// VIEW-5: arsip per bulan; filter mood/tag lewat query string, pencarian kata lewat action
export default async function ArchivePage({ searchParams }: PageProps<"/arsip">) {
  const filters = parseArchiveFilters(await searchParams);
  const [tags, initial] = await Promise.all([getTags(), searchEntries(filters)]);

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-hand text-[44px] leading-[1.1]">arsip</h1>
      <ArchiveBrowser
        initial={initial}
        filters={filters}
        filterBar={<FilterChips filters={filters} tags={tags} />}
      />
    </div>
  );
}
