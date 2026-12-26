import { Button, Container, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { IconLanguage, IconPlus } from "@tabler/icons-react";
import { Link, useSearchParams } from "react-router-dom";
import { useLanguage } from "@/context/language";
import { paths } from "@/shared/paths";
import { SearchBar } from "../components/SearchBar";
import { SearchLimit } from "../components/SearchLimit";
import { SearchResults } from "../components/SearchResults";
import { parseSearchView, queryToRun, searchViewParams } from "../lib/searchView";
import classes from "./SearchPage.module.css";

export function SearchPage() {
  const { language, SUPPORTED_LANGUAGES } = useLanguage();
  const languageLabel = SUPPORTED_LANGUAGES.find((l) => l.value === language)?.label ?? language;
  const [searchParams, setSearchParams] = useSearchParams();
  const view = parseSearchView(searchParams);
  const query = view.query;
  // After a language switch the query stays in the box but isn't searched until the user submits it.
  const runQuery = queryToRun(view, language);

  function handleSearch(newQuery: string) {
    setSearchParams(searchViewParams(newQuery, language));
  }

  return (
    <Container size="md" py="xl">
      <Stack gap="xl">
        {/* Remount when the URL query changes (suggestion click, back/forward) so the input follows it. */}
        <SearchBar key={query} initialQuery={query} onSearch={handleSearch} />
        <Group justify="space-between" gap="xs">
          <SearchLimit language={language} languageLabel={languageLabel} />
          <Button
            ml="auto"
            component={Link}
            to={paths.newWord}
            variant="subtle"
            mod={{ "hover-fill": "rose" }}
            leftSection={<IconPlus size={16} />}
          >
            <span className={classes.addWordPrefix}>Can't find it?&nbsp;</span>Add your own word
          </Button>
        </Group>

        {query === "" ? (
          <Paper withBorder p="xl" className="app-frame" style={{ borderColor: "var(--app-border)" }}>
            <Stack align="center" gap="xs">
              <IconLanguage size={32} color="var(--app-signal)" />
              <Title order={2} size="h4" ta="center">
                Search the {languageLabel} dictionary
              </Title>
              <Text c="dimmed" ta="center" maw={440}>
                Look up a word to see its definitions, examples and pronunciation, then save it to practise in games.
              </Text>
            </Stack>
          </Paper>
        ) : runQuery === "" ? (
          <Text c="dimmed" ta="center">
            To look up "{query}" in {languageLabel}, use the search button above.
          </Text>
        ) : (
          <SearchResults query={runQuery} language={language} onSearch={handleSearch} />
        )}
      </Stack>
    </Container>
  );
}
