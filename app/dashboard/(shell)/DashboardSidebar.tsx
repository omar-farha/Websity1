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
import Typography from "@mui/material/Typography";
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
import { signOut } from "@/app/dashboard/actions";

export const DASHBOARD_DRAWER_WIDTH = 240;

const NAV = [
  {
    title: "الموقع",
    items: [
      { label: "محتوى الموقع", href: "/dashboard/content", icon: Globe },
      { label: "رسايل الموقع", href: "/dashboard/leads", icon: Inbox },
      { label: "الإعدادات والباسورد", href: "/dashboard/settings", icon: Settings },
    ],
  },
  {
    title: "شغل الشركة",
    items: [
      { label: "نظرة عامة", href: "/dashboard", icon: LayoutDashboard },
      { label: "العملاء", href: "/dashboard/clients", icon: Users },
      { label: "شغل العملاء", href: "/dashboard/projects", icon: FolderKanban },
      { label: "المهام", href: "/dashboard/tasks", icon: CheckSquare },
      { label: "الحسابات", href: "/dashboard/finance", icon: Wallet },
      { label: "المتابعات", href: "/dashboard/follow-ups", icon: BellRing },
      { label: "بحث", href: "/dashboard/search", icon: Search },
    ],
  },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <>
      <Box component="nav" dir="rtl" lang="ar" aria-label="القائمة" sx={{ px: 1, flex: 1, overflowY: "auto" }}>
        {NAV.map((group) => (
          <List key={group.title} disablePadding sx={{ mb: 2 }}>
            <Box component="li" sx={{ listStyle: "none", px: 2, pb: 0.5, fontSize: 13, color: "text.secondary" }}>{group.title}</Box>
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
          <ListItemButton type="submit" component="button" dir="rtl" sx={{ borderRadius: 2, width: "100%", textAlign: "start" }}>
            <ListItemIcon sx={{ minWidth: 36 }}>
              <LogOut size={18} />
            </ListItemIcon>
            <ListItemText primary="تسجيل الخروج" />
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
        color="transparent"
        elevation={0}
        sx={{
          display: { xs: "block", md: "none" },
          borderBottom: "1px solid",
          borderColor: "divider",
          backdropFilter: "blur(12px)",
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
          <Typography variant="subtitle1" fontWeight={700} sx={{ color: "primary.main" }}>
            Websity
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Dashboard
          </Typography>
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
            width: DASHBOARD_DRAWER_WIDTH - 16,
            boxSizing: "border-box",
            margin: "16px 0 16px 16px",
            height: "calc(100% - 32px)",
            borderRadius: "18px",
            border: "1px solid rgba(255, 255, 255, 0.09)",
          },
        }}
      >
        <Toolbar>
          <Typography variant="subtitle1" fontWeight={700} sx={{ color: "primary.main" }}>
            Websity
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
            Dashboard
          </Typography>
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
          <Typography variant="subtitle1" fontWeight={700} sx={{ color: "primary.main" }}>
            Websity
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
            Dashboard
          </Typography>
        </Toolbar>
        <NavList onNavigate={() => setMobileOpen(false)} />
      </Drawer>
    </>
  );
}
