import type { Profile } from '~/types/app';

export const useProfile = () => {
  return useState<Profile | null>('userProfile', () => null);
};

/** User id from JWT claims or user object (supabase module v2+ uses `sub`, fallback to `id`). */
export const useAuthUserId = () => {
  const user = useSupabaseUser();
  return computed(() => user.value?.sub ?? (user.value as any)?.id ?? null);
};

export function isProfileComplete(
  profile: Pick<Profile, 'gender' | 'birth_date'> | null | undefined,
): boolean {
  return Boolean(profile?.gender && profile?.birth_date);
}
