import SiteLayout from "./(site)/layout";
import Missing from "./components/site/Missing";

export default function NotFound() {
  return (
    <SiteLayout>
      <Missing lang="en" />
    </SiteLayout>
  );
}
