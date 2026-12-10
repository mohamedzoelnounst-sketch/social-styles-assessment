import AuthForm from '@/components/AuthForm';

export default function Page({ searchParams }: { searchParams: { error?: string } }) {
  return <AuthForm mode="login" linkError={searchParams.error === 'link'} />;
}
