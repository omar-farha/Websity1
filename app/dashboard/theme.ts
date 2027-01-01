import { createTheme } from "@mui/material/styles";

// The website's own look: pale paper, ink outlines, hard shadows, turquoise.
export const INK = "#07191e";
export const TEAL = "#0fc6c5";
const OUTLINE = `2px solid ${INK}`;
const EXPANDED = { fontVariationSettings: '"wdth" 118', fontWeight: 800, letterSpacing: "-0.025em" };

const theme = createTheme({
  palette: {
    mode: "light",
    // Turquoise itself is too pale to read as text, so it is used for fills only.
    primary: { main: "#04696b", contrastText: "#ffffff" },
    secondary: { main: INK, contrastText: "#ffffff" },
    error: { main: "#b3261e" },
    warning: { main: "#9a5b00" },
    success: { main: "#1d7044" },
    info: { main: "#04696b" },
    text: { primary: INK, secondary: "#485c62" },
    background: { default: "#f3f9f8", paper: "#ffffff" },
    divider: "#bed3d4",
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: 'var(--font-dashboard), "Segoe UI", Tahoma, system-ui, sans-serif',
    h4: EXPANDED,
    h5: { ...EXPANDED, fontSize: "1.85rem" },
    h6: EXPANDED,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: "#f3f9f8" },
        ":focus-visible": { outline: `3px solid ${TEAL}`, outlineOffset: 2 },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: "none" } },
    },
    MuiCard: { styleOverrides: { root: { "&&": { border: OUTLINE, boxShadow: `4px 4px 0 ${INK}` } } } },
    MuiDialog: { styleOverrides: { paper: { border: OUTLINE, borderRadius: 22, boxShadow: `6px 6px 0 ${TEAL}` } } },
    MuiDialogTitle: { styleOverrides: { root: { ...EXPANDED, fontSize: "1.4rem" } } },
    MuiDialogContent: { styleOverrides: { root: { ".MuiDialogTitle-root + &": { paddingTop: 8 } } } },
    MuiDialogActions: { styleOverrides: { root: { padding: "12px 24px 20px", gap: 8 } } },
    MuiMenu: { styleOverrides: { paper: { border: OUTLINE, boxShadow: `4px 4px 0 ${INK}` } } },
    MuiBackdrop: { styleOverrides: { root: { "&:not(.MuiBackdrop-invisible)": { backgroundColor: "rgba(7, 25, 30, 0.55)" } } } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { textTransform: "none", fontWeight: 700, borderRadius: 999, minHeight: 40 },
        contained: {
          border: OUTLINE,
          boxShadow: `3px 3px 0 ${INK}`,
          transition: "transform .15s, box-shadow .15s",
          "&:hover": { transform: "translate(2px, 2px)", boxShadow: `1px 1px 0 ${INK}` },
          "&.Mui-disabled": { border: "2px solid #bed3d4", boxShadow: "none" },
        },
        containedPrimary: { backgroundColor: TEAL, color: INK, "&:hover": { backgroundColor: TEAL } },
        outlined: { border: OUTLINE, backgroundColor: "#ffffff", color: INK, "&:hover": { border: OUTLINE, backgroundColor: "#dcf5f4" } },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 }, outlined: { borderColor: INK, backgroundColor: "#ffffff" } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: "#ffffff", borderRadius: 12 },
        notchedOutline: { borderColor: "#7d9196" },
      },
    },
    MuiTableCell: { styleOverrides: { root: { borderColor: "#d3e0e1" }, head: { fontWeight: 700 } } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          "&.Mui-selected, &.Mui-selected:hover": { backgroundColor: TEAL, color: INK, fontWeight: 700 },
        },
      },
    },
  },
});

export default theme;
