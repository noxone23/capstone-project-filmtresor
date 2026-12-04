export type User = {
  name: string;
  email?: string;
  image?: string;
};

export class NotLoggedInError extends Error {}

// 401 means "not logged in", everything else that is not ok means the backend has a problem
export async function fetchMe(): Promise<User> {
  const res = await fetch("/api/me");
  if (res.status === 401) throw new NotLoggedInError();
  if (!res.ok) throw new Error(`Backend answered with ${res.status}`);
  return res.json();
}
