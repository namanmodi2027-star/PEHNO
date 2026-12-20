import { PageTitle, Card } from "@/components/ui";
import { LoginForm } from "./login-form";

export default async function LoginPage(props: PageProps<"/login">) {
  const { role } = await props.searchParams;
  return (
    <div className="mx-auto max-w-sm">
      <PageTitle title="Log in" subtitle="Dev login for local testing — no password needed yet." />
      <Card>
        <LoginForm defaultRole={role === "brand" ? "brand" : "creator"} />
      </Card>
    </div>
  );
}
