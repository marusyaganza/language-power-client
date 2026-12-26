import { Center, Loader } from "@mantine/core";
import { Outlet } from "react-router-dom";
import { useAuthConfig } from "@/features/auth";
import { NotFoundPage } from "./NotFoundPage";

/** The texts pages exist only where the server has them on (private deployments): elsewhere, a 404. */
export function TextsOnly() {
  const { data: config, isPending } = useAuthConfig();
  if (isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  // If the config failed to load, the pages show the API's own errors.
  if (config?.texts === false) return <NotFoundPage />;
  return <Outlet />;
}
