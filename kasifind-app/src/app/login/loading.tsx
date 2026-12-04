import { KfRouteSegmentLoading } from "@/components/kasifind/kf-route-segment-loading";

export default function LoginLoading() {
  return <KfRouteSegmentLoading message="Loading sign in…" withSkeleton={false} />;
}