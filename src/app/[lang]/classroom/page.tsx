import type { Lang } from "@/lib/i18n/languages";
import { ClassroomView, classroomMetadata } from "@/components/views/ClassroomView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return classroomMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <ClassroomView lang={(await params).lang as Lang} />;
}
