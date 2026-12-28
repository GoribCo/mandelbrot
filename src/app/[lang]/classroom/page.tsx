import type { Lang } from "@/i18n/languages";
import { ClassroomView, classroomMetadata } from "@/views/ClassroomView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return classroomMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <ClassroomView lang={(await params).lang as Lang} />;
}
