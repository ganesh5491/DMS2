import { useAuth } from "@/hooks/useAuth";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { FileText, LayoutDashboard, History, LogOut, FileCheck, FileInput } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { SiDropbox } from "react-icons/si";

export function AppSidebar() {
  const { user } = useAuth();
  const [location] = useLocation();

  const creatorItems = [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
    },
    {
      title: "My Documents",
      url: "/documents",
      icon: FileText,
    },
    {
      title: "Activity Log",
      url: "/activity",
      icon: History,
    },
  ];

  const approverItems = [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
    },
    {
      title: "Pending Reviews",
      url: "/reviews",
      icon: FileCheck,
    },
    {
      title: "Documents",
      url: "/documents",
      icon: FileText,
    },
    {
      title: "Activity Log",
      url: "/activity",
      icon: History,
    },
  ];

  const issuerItems = [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
    },
    {
      title: "Pending Issuance",
      url: "/issuance",
      icon: FileInput,
    },
    {
      title: "All Documents",
      url: "/documents",
      icon: FileText,
    },
    {
      title: "Activity Log",
      url: "/activity",
      icon: History,
    },
  ];

  const menuItems = user?.role === 'creator' 
    ? creatorItems 
    : user?.role === 'approver'
    ? approverItems
    : issuerItems;

  const getRoleLabel = (role: string) => {
    if (role === 'creator') return 'Creator';
    if (role === 'approver') return 'Approver';
    if (role === 'issuer') return 'Issuer (MR)';
    return role;
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <SiDropbox className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-sidebar-foreground">DMS</h2>
            <p className="text-xs text-muted-foreground">Document System</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild
                    data-active={location === item.url}
                    className="data-[active=true]:bg-sidebar-accent"
                    data-testid={`sidebar-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-sidebar-accent/50">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
              {user?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate" data-testid="text-user-name">
                {user?.firstName && user?.lastName 
                  ? `${user.firstName} ${user.lastName}` 
                  : user?.email}
              </p>
              <Badge variant="secondary" className="text-xs mt-1" data-testid="badge-user-role">
                {user?.role ? getRoleLabel(user.role) : 'User'}
              </Badge>
            </div>
          </div>
          <button 
            onClick={async () => {
              await fetch("/api/logout", { method: "POST", credentials: "include" });
              window.location.href = "/";
            }}
            className="flex items-center gap-2 p-2 rounded-lg hover-elevate active-elevate-2 text-sm text-muted-foreground transition-colors w-full text-left"
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
