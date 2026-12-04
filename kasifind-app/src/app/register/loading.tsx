import { KfRouteSegmentLoading } from "@/components/kasifind/kf-route-segment-loading";

export default function RegisterLoading() {
  return <KfRouteSegmentLoading message="Loading registration…" withSkeleton={false} />;
}