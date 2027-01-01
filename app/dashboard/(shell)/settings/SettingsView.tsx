"use client";

import { useActionState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { Field } from "../content/Fields";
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
          {pending ? "بيتحفظ…" : submit}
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
    <Box dir="rtl" lang="ar" sx={{ maxWidth: 720, mx: "auto" }}>
      <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
        الإعدادات
      </Typography>

      {needsMigration && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          فيه خطوة ناقصة: شغّل <bdi>supabase/migrations/018_site_settings.sql</bdi> في Supabase. من غيرها مفيش حاجة هنا
          هتتحفظ.
        </Alert>
      )}

      <Box sx={{ display: "grid", gap: 2 }}>
        <Section
          title="بيكسل ميتا وتيك توك"
          description="لحد 5 أرقام لكل واحد، كل رقم في سطر. سيبها فاضية لو مش عايز تتبع."
          action={pixelAction}
          state={pixels}
          pending={savingPixels}
          submit="احفظ البيكسل"
        >
          <Field
            key={`m${meta.join()}`}
            name="meta"
            label="Meta Pixel IDs"
            defaultValue={meta.join("\n")}
            hint="أرقام بس"
            dir="ltr"
            lines={3}
          />
          <Field
            key={`t${tiktok.join()}`}
            name="tiktok"
            label="TikTok Pixel IDs"
            defaultValue={tiktok.join("\n")}
            hint="حروف وأرقام، زي C4ABC123DEF456"
            dir="ltr"
            lines={3}
          />
        </Section>

        <Section
          title="غيّر الباسورد"
          description="الباسورد اللي بتدخل بيه على الداشبورد دي."
          action={passwordAction}
          state={password}
          pending={savingPassword}
          submit="غيّر الباسورد"
        >
          <Field name="current_password" type="password" label="الباسورد الحالي" autoComplete="current-password" required dir="ltr" />
          <Field name="new_password" type="password" label="الباسورد الجديد" hint="8 حروف على الأقل" autoComplete="new-password" required dir="ltr" />
          <Field name="confirm_password" type="password" label="الباسورد الجديد تاني" autoComplete="new-password" required dir="ltr" />
        </Section>
      </Box>
    </Box>
  );
}
