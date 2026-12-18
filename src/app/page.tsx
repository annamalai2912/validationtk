import { Suspense } from "react";
import { AdminLogin } from "@/components/AdminLogin";
import { CredentialQrStudio } from "@/components/CredentialQrStudio";
import { isAdminAuthenticated } from "@/lib/auth";

async function HomeGate() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return <AdminLogin />;
  }
  return <CredentialQrStudio />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-neutral-50 flex items-center justify-center text-xs text-neutral-500">
          Loading...
        </div>
      }
    >
      <HomeGate />
    </Suspense>
  );
}
