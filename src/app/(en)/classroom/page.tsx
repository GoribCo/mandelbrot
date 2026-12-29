import { ClassroomView, classroomMetadata } from "@/components/views/ClassroomView";

export const metadata = classroomMetadata("en");

export default function Page() {
  return <ClassroomView lang="en" />;
}
