import Page from "@/components/practice/coach/OneStudentPage";

export const dynamic = "force-dynamic";

export default function CoachPage({ params }: { params: { id: string } }) {
  return <Page key={params.id} id={params.id} />;
}
