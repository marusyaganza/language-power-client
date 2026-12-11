import type { ReactNode } from "react";
import { Alert, Button, Center, Loader, Stack, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import type { UseQueryResult } from "@tanstack/react-query";

interface QueryStateProps<TData> {
  query: UseQueryResult<TData>;
  /** Shown on the first load. Defaults to a centered spinner. */
  loading?: ReactNode;
  errorTitle?: string;
  /**
   * When it returns true for the error, a "Try again" button refetches. For requests that aren't retried
   * on their own (one that costs something, like a dictionary search), so the user decides.
   */
  canRetry?: (error: Error) => boolean;
  /** When it returns true, `empty` is rendered instead of `children`. */
  isEmpty?: (data: TData) => boolean;
  empty?: ReactNode;
  children: (data: TData) => ReactNode;
}

/** Renders the loading, error, empty or data state of a query. Disabled queries render nothing. */
export function QueryState<TData>({
  query,
  loading,
  errorTitle = "Something went wrong",
  canRetry,
  isEmpty,
  empty,
  children,
}: QueryStateProps<TData>) {
  if (query.isPending) {
    if (query.fetchStatus === "idle") return null; // disabled, nothing requested yet
    return (
      loading ?? (
        <Center py="xl">
          <Loader />
        </Center>
      )
    );
  }

  if (query.isError) {
    return (
      <Alert color="rose" variant="light" icon={<IconAlertTriangle size={18} />} title={errorTitle}>
        {canRetry?.(query.error) ? (
          <Stack gap="xs" align="flex-start">
            <Text size="sm">{query.error.message}</Text>
            {/* Never cancels a request in flight: one that already reached the server may have cost something. */}
            <Button size="xs" variant="default" onClick={() => query.refetch({ cancelRefetch: false })}>
              Try again
            </Button>
          </Stack>
        ) : (
          query.error.message
        )}
      </Alert>
    );
  }

  if (isEmpty?.(query.data)) return empty ?? null;

  return children(query.data);
}
