export function handleTestDrivePost(
  request: Request,
  deps: {
    env: Record<string, string | undefined>;
    allowedSlots: string[];
    createClient: (
      url: string,
      key: string,
      options?: { auth: { autoRefreshToken: boolean; persistSession: boolean } },
    ) => unknown;
    fetchImpl?: typeof fetch;
  },
): Promise<{ status: number; body: Record<string, unknown> }>;

export function handleTestDrivePatch(
  request: Request,
  deps: {
    env: Record<string, string | undefined>;
    createClient: (
      url: string,
      key: string,
      options?: { auth: { autoRefreshToken: boolean; persistSession: boolean } },
    ) => unknown;
  },
): Promise<{ status: number; body: Record<string, unknown> }>;
