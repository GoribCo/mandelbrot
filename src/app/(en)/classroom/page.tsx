import { ClassroomView, classroomMetadata } from "@/views/ClassroomView";

export const metadata = classroomMetadata("en");

export default function Page() {
  return <ClassroomView lang="en" />;
}
