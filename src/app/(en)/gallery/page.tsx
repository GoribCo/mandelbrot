import { GalleryView, galleryMetadata } from "@/views/GalleryView";

export const metadata = galleryMetadata("en");

export default function Page() {
  return <GalleryView lang="en" />;
}
