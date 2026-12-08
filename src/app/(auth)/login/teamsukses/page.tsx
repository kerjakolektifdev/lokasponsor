import { redirect } from 'next/navigation';

export default function TeamSuccessLogin() {
  redirect('/login?next=%2Fadmin');
}
