"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
  Wallet,
  BellRing,
  Globe,
  Search,
  Inbox,
  LogOut,
  Settings,
  Menu as MenuIcon,
} from "lucide-react";
import Logo from "@/app/components/site/Logo";
import { INK } from "@/app/dashboard/theme";
import { signOut } from "@/app/dashboard/actions";

export const DASHBOARD_DRAWER_WIDTH = 256;

const NAV = [
  {
    title: "Website",
    items: [
      { label: "Website content", href: "/dashboard/content", icon: Globe },
      { label: "Messages", href: "/dashboard/leads", icon: Inbox },
      { label: "Settings", href: "/dashboard/settings", icon: Settings },
    ],
  },
  {
    title: "Business",
    items: [
      { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { label: "Clients", href: "/dashboard/clients", icon: Users },
      { label: "Client projects", href: "/dashboard/projects", icon: FolderKanban },
      { label: "Tasks", href: "/dashboard/tasks", icon: CheckSquare },
      { label: "Finance", href: "/dashboard/finance", icon: Wallet },
      { label: "Follow-ups", href: "/dashboard/follow-ups", icon: BellRing },
      { label: "Search", href: "/dashboard/search", icon: Search },
    ],
  },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <>
      <Box component="nav" aria-label="Dashboard" sx={{ px: 1, flex: 1, overflowY: "auto" }}>
        {NAV.map((group) => (
          <List key={group.title} disablePadding sx={{ mb: 2 }}>
            <Box component="li" sx={{ listStyle: "none", px: 2, pb: 0.5, fontSize: 14, color: "text.secondary" }}>{group.title}</Box>
            {group.items.map(({ label, href, icon: Icon }) => (
              <ListItemButton
                key={href}
                component={Link}
                href={href}
                selected={pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`))}
                onClick={onNavigate}
                sx={{ borderRadius: 2, mb: 0.25, textAlign: "start" }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <Icon size={18} />
                </ListItemIcon>
                <ListItemText primary={label} />
              </ListItemButton>
            ))}
          </List>
        ))}
      </Box>

      <Box sx={{ p: 1 }}>
        <form action={signOut}>
          <ListItemButton type="submit" component="button" sx={{ borderRadius: 2, width: "100%", textAlign: "start" }}>
            <ListItemIcon sx={{ minWidth: 36 }}>
              <LogOut size={18} />
            </ListItemIcon>
            <ListItemText primary="Log out" />
          </ListItemButton>
        </form>
      </Box>
    </>
  );
}

export default function DashboardSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar — replaces the permanent sidebar below the md breakpoint */}
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          display: { xs: "block", md: "none" },
          borderBottom: `2px solid ${INK}`,
          bgcolor: "background.default",
        }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <IconButton
            edge="start"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <MenuIcon size={22} />
          </IconButton>
          <Logo />
        </Toolbar>
      </AppBar>

      {/* Desktop permanent sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: DASHBOARD_DRAWER_WIDTH,
          flexShrink: 0,
          position: "relative",
          zIndex: 1,
          [`& .MuiDrawer-paper`]: {
            width: DASHBOARD_DRAWER_WIDTH - 20,
            boxSizing: "border-box",
            margin: "16px 0 16px 16px",
            height: "calc(100% - 32px)",
            borderRadius: "18px",
            border: `2px solid ${INK}`,
            boxShadow: `4px 4px 0 ${INK}`,
          },
        }}
      >
        <Toolbar>
          <Logo />
        </Toolbar>
        <NavList />
      </Drawer>

      {/* Mobile temporary sidebar */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          [`& .MuiDrawer-paper`]: {
            width: DASHBOARD_DRAWER_WIDTH,
            boxSizing: "border-box",
          },
        }}
      >
        <Toolbar>
          <Logo />
        </Toolbar>
        <NavList onNavigate={() => setMobileOpen(false)} />
      </Drawer>
    </>
  );
}
