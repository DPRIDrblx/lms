"use client";

import { use } from "react";
import { ClinicOnlineRoom } from "@/components/online/ClinicOnlineRoom";

export default function StudentClinicOnlinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <ClinicOnlineRoom clinicId={id} role="student" backUrl="/student/klinik" />;
}
