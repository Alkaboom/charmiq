import CreateView from './CreateView';

type Props = {
  searchParams: Promise<{ id?: string }>;
};

export default async function CreateCharacterPage(props: Props) {
  const searchParams = await props.searchParams;
  const characterId = searchParams.id;
  return <CreateView existingCharacterId={characterId} />;
}
