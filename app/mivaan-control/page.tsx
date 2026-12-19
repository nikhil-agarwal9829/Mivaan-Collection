import type { Metadata } from "next";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import { AdminLoginView } from "@/components/admin/AdminLoginView";
import { getAuthConfigStatus, getServerAdminSession } from "@/lib/auth";
import { getFreshCatalogue } from "@/lib/catalogue";
import { isGitHubConfigured } from "@/lib/github";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Control",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminControlPage() {
  const session = await getServerAdminSession();
  const authStatus = getAuthConfigStatus();

  if (!session) {
    return (
      <AdminLoginView
        authConfigured={authStatus.configured}
        missingVars={authStatus.missing}
      />
    );
  }

  const { products, categories, settings } = await getFreshCatalogue();

  return (
    <AdminDashboardShell
      username={session.username}
      initialProducts={products}
      initialCategories={categories}
      initialSettings={settings}
      githubConfigured={isGitHubConfigured()}
      whatsappConfigured={Boolean(process.env.WHATSAPP_NUMBER?.trim())}
    />
  );
}
