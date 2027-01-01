"use client";

import { useActionState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { changePassword, savePixels, type SettingsState } from "./actions";

function Section({
  title,
  description,
  action,
  state,
  pending,
  submit,
  children,
}: {
  title: string;
  description: string;
  action: (formData: FormData) => void;
  state: SettingsState;
  pending: boolean;
  submit: string;
  children: React.ReactNode;
}) {
  return (
    <Card variant="outlined" sx={{ borderColor: "divider" }}>
      <CardContent component="form" action={action} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Box>
          <Typography variant="h6" component="h2" fontWeight={600}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
        </Box>
        {children}
        {state?.error && <Alert severity="error">{state.error}</Alert>}
        {state?.success && <Alert severity="success">{state.success}</Alert>}
        <Button type="submit" variant="contained" disabled={pending} sx={{ alignSelf: "flex-start" }}>
          {pending ? "Saving…" : submit}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function SettingsView({
  meta,
  tiktok,
  needsMigration,
}: {
  meta: string[];
  tiktok: string[];
  needsMigration: boolean;
}) {
  const [pixels, pixelAction, savingPixels] = useActionState(savePixels, undefined);
  const [password, passwordAction, savingPassword] = useActionState(changePassword, undefined);

  return (
    <Box sx={{ maxWidth: 720, mx: "auto" }}>
      <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
        Settings
      </Typography>

      {needsMigration && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          One setup step left: run supabase/migrations/018_site_settings.sql in the Supabase SQL editor. Until then
          nothing here can be saved.
        </Alert>
      )}

      <Box sx={{ display: "grid", gap: 2 }}>
        <Section
          title="Tracking pixels"
          description="Up to 5 IDs each, one per line. Leave empty for no tracking."
          action={pixelAction}
          state={pixels}
          pending={savingPixels}
          submit="Save pixels"
        >
          <TextField
            key={`m${meta.join()}`}
            name="meta"
            label="Meta Pixel IDs"
            defaultValue={meta.join("\n")}
            helperText="Digits only"
            multiline
            minRows={2}
            fullWidth
          />
          <TextField
            key={`t${tiktok.join()}`}
            name="tiktok"
            label="TikTok Pixel IDs"
            defaultValue={tiktok.join("\n")}
            helperText="Letters and digits, for example C4ABC123DEF456"
            multiline
            minRows={2}
            fullWidth
          />
        </Section>

        <Section
          title="Change password"
          description="This is the password for signing in to this dashboard."
          action={passwordAction}
          state={password}
          pending={savingPassword}
          submit="Change password"
        >
          <TextField name="current_password" type="password" label="Current password" autoComplete="current-password" required size="small" />
          <TextField name="new_password" type="password" label="New password" helperText="At least 8 characters" autoComplete="new-password" required size="small" />
          <TextField name="confirm_password" type="password" label="New password again" autoComplete="new-password" required size="small" />
        </Section>
      </Box>
    </Box>
  );
}
