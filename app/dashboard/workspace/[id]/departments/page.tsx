import ManagementPage from "../manage/page";

export default function DepartmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  return (
    <ManagementPage
      params={params}
      searchParams={searchParams.then((query) => ({
        ...query,
        tab: "departments",
      }))}
    />
  );
}