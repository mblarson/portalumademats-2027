import type { GetServerSideProps } from 'next';

export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: '/lideraumademats', permanent: false },
});

export default function PreviaLidera() {
  return null;
}
