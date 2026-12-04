import { KfPageLoader } from "@/components/kasifind/kf-page-loader";

type Props = {
  message: string;
  withSkeleton?: boolean;
};

/** Shared App Router segment fallback (not used on the homepage — see page.tsx). */
export function KfRouteSegmentLoading({ message, withSkeleton = true }: Props) {
  return <KfPageLoader message={message} withSkeleton={withSkeleton} />;
}