import { useState } from "react";
import { Container, Stack, Title } from "@mantine/core";
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "@/context/language";
import { paths } from "@/shared/paths";
import { LeaveConfirmModal } from "../components/LeaveConfirmModal";
import { TextForm } from "../components/TextForm";
import { useLeaveGuard } from "../hooks/useLeaveGuard";
import { emptyTextForm, toTextCreate } from "../lib/textForm";
import { useCreateText } from "../queries";

export function NewTextPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguage();
  const create = useCreateText();
  const [dirty, setDirty] = useState(false);
  const { blocker, allowLeaving } = useLeaveGuard(dirty);
  // The study language when the page opened; changing it in the header later doesn't reset the form.
  const [initialValues] = useState(() => emptyTextForm(language));

  // Back to where the user came from; a page opened directly ("default" key) has no app history to go back to.
  function leave() {
    if (location.key === "default") navigate(paths.texts);
    else navigate(-1);
  }

  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        <Title order={2}>New text</Title>
        <TextForm
          mode="create"
          initialValues={initialValues}
          submitLabel="Save text"
          isPending={create.isPending}
          onSubmit={(values) =>
            create.mutate(toTextCreate(values), {
              onSuccess: (text) => {
                allowLeaving();
                navigate(paths.text(text.id), { replace: true });
              },
            })
          }
          onCancel={leave}
          onDirtyChange={setDirty}
        />
      </Stack>
      <LeaveConfirmModal blocker={blocker} />
    </Container>
  );
}
