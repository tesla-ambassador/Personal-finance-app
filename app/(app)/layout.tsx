// Layout for the logged-in pages: the sidebar plus the page. Login and signup live in the
// (auth) group instead, so they don't get the sidebar. Route groups don't change the URLs.
import Dashboard from "@/components/dashboard/Dashboard";
import { SideBarStoreProvider } from "@/provider/sidebar-provider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SideBarStoreProvider>
      <Dashboard>{children}</Dashboard>
    </SideBarStoreProvider>
  );
}
